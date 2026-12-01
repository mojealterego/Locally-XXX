import hashlib
import json
import struct
import tempfile
import unittest
from pathlib import Path
from scripts.safetensors_layout import inspect


def model(header, payload=b'\0'*8):
    raw=header if isinstance(header,bytes) else json.dumps(header).encode()
    return struct.pack('<Q',len(raw))+raw+payload


def tensor(shape=(2,), offsets=(0,8), dtype='F32'):
    return {'dtype':dtype,'shape':list(shape),'data_offsets':list(offsets)}


class SafetensorsLayout(unittest.TestCase):
    def setUp(self):
        d=tempfile.TemporaryDirectory(); self.addCleanup(d.cleanup)
        self.path=Path(d.name)/'weights.safetensors'

    def check(self, data, **kw):
        self.path.write_bytes(data)
        return inspect(self.path,**kw)

    def test_st01_exact_layout_and_digest(self):
        data=model({'x':tensor(),'__metadata__':{'format':'pt'}})
        r=self.check(data,expected_sha256=hashlib.sha256(data).hexdigest())
        self.assertEqual((r['tensor_count'],r['tensor_bytes'],r['parameters']),(1,8,2))
        self.assertEqual(r['types'],{'F32':1})
        self.assertTrue(r['sha256_verified'])
        self.assertNotIn('x',r)

    def test_st02_duplicate_keys_and_invalid_utf8(self):
        for raw in [b'{"x":{},"x":{}}',b'{"x":{"dtype":"F32","dtype":"F16","shape":[2],"data_offsets":[0,8]}}',b'{"\xff":{}}']:
            with self.subTest(raw=raw),self.assertRaises(ValueError):
                self.check(model(raw))

    def test_st03_shape_type_and_extent(self):
        for t in [tensor((3,)),tensor((True,)),tensor((-1,)),tensor(dtype='UNKNOWN'),tensor(offsets=(0,9)),tensor((1<<48,)),tensor((2,),dtype='F16')]:
            with self.subTest(t=t),self.assertRaises(ValueError):
                self.check(model({'x':t}))

    def test_st04_no_overlap_gap_or_trailing_bytes(self):
        for h,p in [({'x':tensor((1,),(0,4)),'y':tensor((1,),(2,6))},b'\0'*6),({'x':tensor((1,),(4,8))},b'\0'*8),({'x':tensor()},b'\0'*9)]:
            with self.subTest(h=h),self.assertRaises(ValueError):
                self.check(model(h,p))

    def test_st05_scalar_and_empty_tensors(self):
        r=self.check(model({'a':tensor((),(0,4)),'b':tensor((0,5),(4,4)),'c':tensor((1,),(4,8))}))
        self.assertEqual((r['tensor_count'],r['parameters']),(3,2))

    def test_st06_metadata_and_padding(self):
        for h in [ {'x':tensor(),'__metadata__':{'bad':1}}, {'x':{**tensor(),'extra':1}}, {'x':tensor(),'__metadata__':[]}, {} ]:
            with self.subTest(h=h),self.assertRaises(ValueError):
                self.check(model(h))
        raw=json.dumps({'x':tensor()}).encode()
        self.assertEqual(self.check(model(raw+b'   '))['tensor_count'],1)
        with self.assertRaises(ValueError): self.check(model(raw+b'\n'))

    def test_st07_truncation_and_header_budget(self):
        for data in [b'123',struct.pack('<Q',1<<30),struct.pack('<Q',32)+b'{}',model({'x':tensor()},b'\0'*7)]:
            with self.subTest(data=data[:16]),self.assertRaises(ValueError): self.check(data)

    def test_st08_digest_mismatch_and_symlink(self):
        with self.assertRaises(ValueError): self.check(model({'x':tensor()}),expected_sha256='0'*64)
        target=self.path.with_name('target'); self.path.rename(target); self.path.symlink_to(target)
        with self.assertRaises(OSError): inspect(self.path)

    def test_st09_shape_arithmetic_and_boolean_offsets(self):
        for t in [tensor((2**40,2**40)),tensor((2,),offsets=(False,8)),tensor((1,)*17)]:
            with self.subTest(t=t),self.assertRaises(ValueError): self.check(model({'x':t}))


if __name__=='__main__': unittest.main()
