"""Restore a privately supplied OMEGA chunk bundle without executing/extracting it."""
import argparse
import hashlib
import json
import os
import re
import stat
import tempfile
import unicodedata
import zipfile
from pathlib import Path
from scripts.security_scan import read_regular
from scripts.safetensors_layout import inspect as inspect_safetensors

HEX=re.compile(r'[0-9a-f]{64}\Z')
NAME=re.compile(r'[A-Za-z0-9][A-Za-z0-9._-]{0,127}\Z')
MAX_TOTAL=20*1024**3
MAX_PART=64*1024**2

WINDOWS_RESERVED = re.compile(r'(?:con|prn|aux|nul|com[1-9¹²³]|lpt[1-9¹²³])\Z')


def check_zip(path):
    with zipfile.ZipFile(path) as z:
        entries=z.infolist(); nodes={}; explicit=set(); total=0
        if not entries or len(entries)>20000: raise ValueError('ZIP entry limit')
        for e in entries:
            directory=e.is_dir()
            name=e.filename[:-1] if directory else e.filename
            parts=name.split('/')
            if e.orig_filename!=e.filename or len(parts)>64 or len(name.encode('utf-8'))>4096 or re.search(r'[\\:\x00-\x1f\x7f<>"|?*]',name):
                raise ValueError('unsafe ZIP path')
            keys=[]
            for part in parts:
                key=unicodedata.normalize('NFC',part).casefold()
                if not part or part in ('.','..') or part.endswith(('.', ' ')) or len(part.encode('utf-8'))>255 or key=='.git' or WINDOWS_RESERVED.fullmatch(key.split('.')[0]):
                    raise ValueError('unsafe ZIP component')
                keys.append(key)
            for i in range(1,len(parts)+1):
                key=tuple(keys[:i]); node=(tuple(parts[:i]),directory or i<len(parts))
                if key in nodes and nodes[key]!=node: raise ValueError('ZIP path alias or file-directory collision')
                nodes[key]=node
                if len(nodes)>100000: raise ValueError('ZIP hierarchy limit')
            if key in explicit: raise ValueError('duplicate ZIP path')
            explicit.add(key); total+=e.file_size
            kind=stat.S_IFMT(e.external_attr>>16)
            if kind not in (0,stat.S_IFDIR if directory else stat.S_IFREG) or (directory and e.file_size!=0) or e.flag_bits&1 or e.compress_type not in (zipfile.ZIP_STORED,zipfile.ZIP_DEFLATED) or e.file_size>256*1024**2 or total>2*1024**3: raise ValueError('unsupported ZIP entry or expansion limit')
            with z.open(e) as f:
                n=0
                while chunk:=f.read(1024**2):
                    n+=len(chunk)
                    if n>e.file_size: raise ValueError('ZIP expansion exceeded')
                if n!=e.file_size: raise ValueError('ZIP size mismatch')
        return len(entries)


def _unique_object(pairs):
    result={}
    for key,value in pairs:
        if key in result: raise ValueError('duplicate manifest key')
        result[key]=value
    return result


def _reject_constant(_):
    raise ValueError('nonfinite manifest value')


def _manifest(raw):
    try:
        result=json.loads(raw,object_pairs_hook=_unique_object,parse_constant=_reject_constant,parse_float=_reject_constant)
    except (RecursionError,UnicodeDecodeError) as e:
        raise ValueError('invalid manifest encoding or nesting') from e
    if not isinstance(result,dict): raise ValueError('invalid manifest root')
    return result

def restore(directory,trusted_manifest_sha256,output):
    directory=Path(os.path.abspath(directory)); output=Path(output)
    if directory.is_symlink() or not directory.is_dir() or not HEX.fullmatch(trusted_manifest_sha256): raise ValueError('invalid bundle or trusted manifest SHA')
    raw=read_regular(directory/'manifest.json',1024**2)
    return _restore_from_reader(raw,trusted_manifest_sha256,output,lambda part: read_regular(directory/part['name'],part['bytes']))

def _restore_from_reader(raw,trusted_manifest_sha256,output,read_part,*,max_bytes=MAX_TOTAL):
    output=Path(output)
    if type(max_bytes) is not int or not 0<max_bytes<=MAX_TOTAL or not isinstance(trusted_manifest_sha256,str) or not HEX.fullmatch(trusted_manifest_sha256): raise ValueError('invalid restore limits or anchor')
    if not isinstance(raw,bytes) or len(raw)>1024**2 or hashlib.sha256(raw).hexdigest()!=trusted_manifest_sha256: raise ValueError('manifest digest mismatch')
    m=_manifest(raw); size=m.get('size_bytes'); parts=m.get('parts'); name=m.get('file_name')
    if m.get('schema')!='omega-chunks-v1' or not isinstance(name,str) or not NAME.fullmatch(name) or type(size) is not int or not 0<size<=max_bytes or not isinstance(parts,list) or not 0<len(parts)<=4096 or not isinstance(m.get('sha256'),str) or not HEX.fullmatch(m['sha256']): raise ValueError('invalid manifest')
    seen=set(); total=0
    for p in parts:
        if not isinstance(p,dict) or not isinstance(p.get('name'),str) or not NAME.fullmatch(p['name']) or p['name'].casefold() in seen or type(p.get('bytes')) is not int or not 0<p['bytes']<=MAX_PART or not isinstance(p.get('sha256'),str) or not HEX.fullmatch(p['sha256']): raise ValueError('invalid part')
        seen.add(p['name'].casefold()); total+=p['bytes']
    if total!=size: raise ValueError('manifest size mismatch')
    if output.exists() or output.is_symlink(): raise FileExistsError(output)
    if output.parent.is_symlink() or not output.parent.is_dir(): raise ValueError('unsafe output directory')
    fd,tmp=tempfile.mkstemp(prefix='.omega-',dir=output.parent); temp=Path(tmp)
    try:
        h=hashlib.sha256()
        with os.fdopen(fd,'wb') as f:
            for p in parts:
                data=read_part(p)
                if len(data)!=p['bytes'] or hashlib.sha256(data).hexdigest()!=p['sha256']: raise ValueError('part digest mismatch: '+p['name'])
                h.update(data); f.write(data)
            f.flush(); os.fsync(f.fileno())
        if h.hexdigest()!=m['sha256']: raise ValueError('archive digest mismatch')
        entries=check_zip(temp) if name.lower().endswith('.zip') else None
        layout=inspect_safetensors(temp,expected_sha256=m['sha256']) if name.lower().endswith('.safetensors') else None
        os.link(temp,output,follow_symlinks=False)
        result={'sha256':h.hexdigest(),'bytes':size,'parts':len(parts),'zip_entries':entries,'scope':'private local restore; no extraction, execution or publication approval'}
        if layout is not None: result['tensor_layout']=layout
        return result
    finally: temp.unlink(missing_ok=True)

def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('directory'); p.add_argument('manifest_sha256'); p.add_argument('output'); a=p.parse_args()
    try: print(json.dumps(restore(a.directory,a.manifest_sha256,a.output),indent=2)); return 0
    except (ValueError,OSError,zipfile.BadZipFile,RuntimeError) as e: p.exit(1,str(e)+'\n')
if __name__=='__main__': raise SystemExit(main())
