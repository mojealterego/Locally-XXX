"""Bounded, local SafeTensors structural admission; never loads tensor values."""
import argparse
import hashlib
import hmac
import json
import math
import os
import re
import stat
import struct

MAX_HEADER=16*1024**2
MAX_FILE=20*1024**3
MAX_TENSORS=100000
MAX_DIM=(1<<48)-1
WIDTH={'BOOL':1,'U8':1,'I8':1,'F8_E4M3':1,'F8_E5M2':1,'F8_E8M0':1,
       'I16':2,'U16':2,'F16':2,'BF16':2,'I32':4,'U32':4,'F32':4,
       'I64':8,'U64':8,'F64':8}
HEX=re.compile(r'[0-9a-f]{64}\Z')


def _unique(pairs):
    obj={}
    for key,value in pairs:
        if key in obj: raise ValueError('duplicate header key')
        obj[key]=value
    return obj


def _reject(_):
    raise ValueError('invalid numeric header value')


def _text(value):
    if not isinstance(value,str): raise ValueError('expected string')
    try: value.encode('utf-8','strict')
    except UnicodeError as e: raise ValueError('invalid Unicode string') from e
    return value


def validate_header(raw,payload_bytes):
    if not isinstance(raw,bytes) or not 2<=len(raw)<=MAX_HEADER or raw[:1]!=b'{' or type(payload_bytes) is not int or not 0<=payload_bytes<=MAX_FILE:
        raise ValueError('invalid header or payload size')
    try:
        decoded=raw.decode('utf-8','strict')
        obj,end=json.JSONDecoder(object_pairs_hook=_unique,parse_constant=_reject,parse_float=_reject).raw_decode(decoded)
    except (UnicodeError,RecursionError) as e: raise ValueError('invalid header encoding or depth') from e
    if not isinstance(obj,dict) or decoded[end:].strip(' '): raise ValueError('invalid header or padding')
    if '__metadata__' in obj:
        metadata=obj.pop('__metadata__')
        if not isinstance(metadata,dict): raise ValueError('invalid metadata')
        for k,v in metadata.items(): _text(k); _text(v)
    if not 1<=len(obj)<=MAX_TENSORS: raise ValueError('tensor count outside supported profile')
    spans=[]; types={}; parameters=0
    for name,t in obj.items():
        _text(name)
        if not name or len(name.encode('utf-8'))>4096 or any(ord(c)<32 for c in name): raise ValueError('invalid tensor name')
        if not isinstance(t,dict) or set(t)!={'dtype','shape','data_offsets'}: raise ValueError('invalid tensor entry')
        dtype,shape,offsets=t['dtype'],t['shape'],t['data_offsets']
        if not isinstance(dtype,str) or dtype not in WIDTH: raise ValueError('unsupported tensor dtype')
        if not isinstance(shape,list) or len(shape)>16 or any(type(d) is not int or not 0<=d<=MAX_DIM for d in shape): raise ValueError('invalid tensor shape')
        if not isinstance(offsets,list) or len(offsets)!=2 or any(type(n) is not int or not 0<=n<=payload_bytes for n in offsets): raise ValueError('invalid offsets')
        start,stop=offsets; count=math.prod(shape)
        if stop-start!=count*WIDTH[dtype]: raise ValueError('tensor extent does not match shape and dtype')
        spans.append((start,stop)); parameters+=count; types[dtype]=types.get(dtype,0)+1
    cursor=0
    for start,stop in sorted(spans):
        if start!=cursor: raise ValueError('tensor overlap or gap')
        cursor=stop
    if cursor!=payload_bytes: raise ValueError('unindexed payload bytes')
    return {'tensor_count':len(spans),'parameters':parameters,'tensor_bytes':payload_bytes,'types':types}


def inspect(path,*,expected_sha256=None):
    if expected_sha256 is not None and (not isinstance(expected_sha256,str) or not HEX.fullmatch(expected_sha256)):
        raise ValueError('invalid trusted SHA-256')
    if not hasattr(os,'O_NOFOLLOW'): raise OSError('O_NOFOLLOW required')
    with os.fdopen(os.open(path,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK),'rb') as f:
        before=os.fstat(f.fileno())
        if not stat.S_ISREG(before.st_mode) or not 10<=before.st_size<=MAX_FILE: raise ValueError('invalid file type or size')
        prefix=f.read(8)
        if len(prefix)!=8: raise ValueError('truncated header length')
        n=struct.unpack('<Q',prefix)[0]
        if not 2<=n<=min(MAX_HEADER,before.st_size-8): raise ValueError('header budget or truncation')
        raw=f.read(n)
        if len(raw)!=n: raise ValueError('truncated header')
        result=validate_header(raw,before.st_size-8-n)
        if expected_sha256 is not None:
            digest=hashlib.sha256(prefix+raw); remaining=before.st_size-8-n
            while remaining:
                chunk=f.read(min(remaining,1024**2))
                if not chunk: raise ValueError('truncated payload')
                digest.update(chunk); remaining-=len(chunk)
            if f.read(1) or not hmac.compare_digest(digest.hexdigest(),expected_sha256): raise ValueError('model digest mismatch')
        after=os.fstat(f.fileno())
        if (before.st_size,before.st_mtime_ns,before.st_ctime_ns)!=(after.st_size,after.st_mtime_ns,after.st_ctime_ns): raise ValueError('model changed during inspection')
        return {'format':'safetensors','bytes':before.st_size,'header_bytes':n,**result,'sha256_verified':expected_sha256 is not None,'scope':'structural admission only; no tensor value, architecture, base model, or inference verification'}


def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('file'); p.add_argument('--sha256'); a=p.parse_args()
    try: print(json.dumps(inspect(a.file,expected_sha256=a.sha256),indent=2)); return 0
    except (ValueError,OSError) as e: p.exit(1,str(e)+'\n')


if __name__=='__main__': raise SystemExit(main())
