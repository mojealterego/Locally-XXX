"""Restore an anchored private chunk bundle directly from a local Git object database."""
import argparse
import hashlib
import json
import os
import re
import subprocess
import zipfile
from pathlib import Path
from scripts.omega_import import HEX, NAME, MAX_TOTAL, MAX_PART, _restore_from_reader

OID=re.compile(r'[0-9a-f]{40}\Z')
DEFAULT_MAX_BYTES=1024**3


def _git(repo,*args):
    env={'PATH':os.environ.get('PATH',os.defpath),'LANG':'C','GIT_CONFIG_NOSYSTEM':'1',
         'GIT_CONFIG_GLOBAL':os.devnull,'GIT_TERMINAL_PROMPT':'0','GIT_NO_LAZY_FETCH':'1',
         'GIT_OPTIONAL_LOCKS':'0','GIT_ALLOW_PROTOCOL':'','GIT_NO_REPLACE_OBJECTS':'1'}
    try:
        return subprocess.run(['git','--no-replace-objects','--literal-pathspecs','-C',str(repo),*args],
                              check=True,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,
                              stdin=subprocess.DEVNULL,timeout=15,env=env).stdout
    except (subprocess.CalledProcessError,subprocess.TimeoutExpired) as e:
        raise ValueError('local Git object unavailable') from e


def _blob(repo,commit,path,limit,expected_oid=None,expected_size=None):
    row=_git(repo,'ls-tree','-z',commit,'--',path)
    match=re.fullmatch(rb'100644 blob ([0-9a-f]{40})\t'+re.escape(path.encode('ascii'))+rb'\x00',row)
    if not match: raise ValueError('missing or nonregular pinned blob')
    oid=match[1].decode('ascii')
    if expected_oid is not None and oid!=expected_oid: raise ValueError('Git blob identity mismatch')
    size_raw=_git(repo,'cat-file','-s',oid)
    if not re.fullmatch(rb'[0-9]{1,12}\n',size_raw): raise ValueError('invalid blob size')
    size=int(size_raw)
    if size>limit or (expected_size is not None and size!=expected_size): raise ValueError('blob size mismatch')
    data=_git(repo,'cat-file','blob',oid)
    h=hashlib.sha1(f'blob {size}\0'.encode('ascii')); h.update(data)
    if len(data)!=size or h.hexdigest()!=oid:
        raise ValueError('Git object integrity mismatch')
    return data


def restore_git(repository,commit,group,trusted_manifest_sha256,output,*,max_bytes=DEFAULT_MAX_BYTES):
    if not isinstance(commit,str) or not OID.fullmatch(commit) or not isinstance(group,str) or not NAME.fullmatch(group):
        raise ValueError('invalid pinned commit or group')
    if not isinstance(trusted_manifest_sha256,str) or not HEX.fullmatch(trusted_manifest_sha256): raise ValueError('invalid manifest anchor')
    if type(max_bytes) is not int or not 0<max_bytes<=MAX_TOTAL: raise ValueError('invalid byte budget')
    repo=Path(os.path.abspath(repository))
    if repo.resolve(strict=True)!=repo or not repo.is_dir(): raise ValueError('unsafe repository directory')
    if _git(repo,'cat-file','-t',commit)!=b'commit\n': raise ValueError('expected a commit object')
    prefix='archive/chunks/'+group+'/'
    raw=_blob(repo,commit,prefix+'manifest.json',1024**2)
    def read_part(part):
        oid=part.get('git_sha')
        if not isinstance(oid,str) or not OID.fullmatch(oid): raise ValueError('missing trusted Git part identity')
        return _blob(repo,commit,prefix+part['name'],MAX_PART,oid,part['bytes'])
    result=_restore_from_reader(raw,trusted_manifest_sha256,output,read_part,max_bytes=max_bytes)
    return {**result,'source_commit':commit,'source_group':group,'transport':'local_git_objects'}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('repository'); p.add_argument('commit'); p.add_argument('group'); p.add_argument('manifest_sha256'); p.add_argument('output')
    p.add_argument('--max-bytes',type=int,default=DEFAULT_MAX_BYTES)
    a=p.parse_args()
    try:
        print(json.dumps(restore_git(a.repository,a.commit,a.group,a.manifest_sha256,a.output,max_bytes=a.max_bytes),indent=2)); return 0
    except (ValueError,OSError,zipfile.BadZipFile,RuntimeError) as e:
        p.exit(1,str(e)+'\n')


if __name__=='__main__': raise SystemExit(main())
