import hashlib
import io
import json
import struct
import subprocess
import tempfile
import unittest
import zipfile
from pathlib import Path
from scripts.omega_import import restore
from scripts.omega_git_import import restore_git


def sha(b): return hashlib.sha256(b).hexdigest()


def model(shape):
    raw=json.dumps({'w':{'dtype':'F32','shape':shape,'data_offsets':[0,8]}}).encode()
    return struct.pack('<Q',len(raw))+raw+b'\0'*8


class ModelImport(unittest.TestCase):
    def setUp(self):
        t=tempfile.TemporaryDirectory(); self.addCleanup(t.cleanup)
        self.root=Path(t.name); self.repo=self.root/'repo'; self.repo.mkdir()
        self.box=self.repo/'archive/chunks/bundle'; self.box.mkdir(parents=True)
        self.out=self.root/'out'

    def git(self,*args):
        return subprocess.check_output(['git','-C',str(self.repo),*args],stderr=subprocess.DEVNULL).decode().strip()

    def bundle(self,data,name='weights.safetensors'):
        parts=[]
        for i,b in enumerate((data[:len(data)//2],data[len(data)//2:])):
            part=f'part-{i}.bin'; (self.box/part).write_bytes(b)
            parts.append({'name':part,'bytes':len(b),'sha256':sha(b),'git_sha':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()})
        raw=json.dumps({'schema':'omega-chunks-v1','file_name':name,'size_bytes':len(data),'sha256':sha(data),'parts':parts}).encode()
        (self.box/'manifest.json').write_bytes(raw)
        return sha(raw)

    def clean(self):
        self.assertFalse(self.out.exists()); self.assertEqual(list(self.root.glob('.omega-*')),[])

    def commit(self):
        self.git('init','-q','-b','main'); self.git('config','user.name','Fixture'); self.git('config','user.email','fixture@example.invalid')
        self.git('add','.'); self.git('commit','-qm','weights'); return self.git('rev-parse','HEAD')

    def test_import_st01_valid_local_bundle_reports_layout(self):
        data=model([2]); r=restore(self.box,self.bundle(data),self.out)
        self.assertEqual(self.out.read_bytes(),data)
        self.assertEqual(r['tensor_layout']['tensor_count'],1)
        self.assertTrue(r['tensor_layout']['sha256_verified'])

    def test_import_st02_digest_valid_but_invalid_tensor_layout(self):
        anchor=self.bundle(model([3]))
        with self.assertRaises(ValueError): restore(self.box,anchor,self.out)
        self.clean()

    def test_import_st03_valid_pinned_git_bundle(self):
        data=model([2]); anchor=self.bundle(data); commit=self.commit()
        r=restore_git(self.repo,commit,'bundle',anchor,self.out)
        self.assertEqual(self.out.read_bytes(),data)
        self.assertEqual(r['tensor_layout']['parameters'],2)

    def test_import_st04_invalid_pinned_git_bundle(self):
        anchor=self.bundle(model([3])); commit=self.commit()
        with self.assertRaises(ValueError): restore_git(self.repo,commit,'bundle',anchor,self.out)
        self.clean()

    def test_import_st05_zip_and_opaque_contract_unchanged(self):
        z=io.BytesIO()
        with zipfile.ZipFile(z,'w') as f: f.writestr('src/a.py','x=1')
        for data,name in [(z.getvalue(),'source.zip'),(b'opaque data','weights.bin')]:
            with self.subTest(name=name):
                r=restore(self.box,self.bundle(data,name),self.out)
                self.assertEqual(self.out.read_bytes(),data)
                self.assertNotIn('tensor_layout',r)
                self.assertEqual(r['zip_entries'],1 if name.endswith('.zip') else None)
                self.out.unlink()


if __name__=='__main__': unittest.main()
