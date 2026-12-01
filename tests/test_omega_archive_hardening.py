import hashlib
import io
import json
import os
import stat
import tempfile
import unittest
import zipfile
from pathlib import Path
from scripts.omega_import import check_zip, restore


def digest(data):
    return hashlib.sha256(data).hexdigest()


class ArchiveHardening(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def archive(self, members):
        b = io.BytesIO()
        with zipfile.ZipFile(b, 'w', zipfile.ZIP_DEFLATED) as z:
            for name, payload in members:
                z.writestr(name, payload)
        return b.getvalue()

    def bundle(self, payload, mutate=lambda s: s):
        box = self.root / 'bundle'
        box.mkdir(exist_ok=True)
        (box / 'part-0.bin').write_bytes(payload)
        m = {'schema': 'omega-chunks-v1', 'file_name': 'model.zip',
             'size_bytes': len(payload), 'sha256': digest(payload),
             'parts': [{'name': 'part-0.bin', 'bytes': len(payload), 'sha256': digest(payload)}]}
        raw = mutate(json.dumps(m)).encode()
        (box / 'manifest.json').write_bytes(raw)
        return box, digest(raw)

    def rejected(self, members):
        p = self.root / 'bad.zip'
        p.write_bytes(self.archive(members))
        with self.assertRaises(ValueError):
            check_zip(p)

    def test_mig004_01_file_directory_collision_both_orders(self):
        for members in [[('root', b'x'), ('root/model.py', b'y')],
                        [('root/model.py', b'y'), ('root', b'x')]]:
            with self.subTest(members=members):
                self.rejected(members)

    def test_mig004_02_casefold_and_unicode_parent_alias(self):
        for members in [[('Src/a.py', b'x'), ('src/b.py', b'y')],
                        [('caf\u00e9/a.py', b'x'), ('cafe\u0301/b.py', b'y')]]:
            with self.subTest(members=members):
                self.rejected(members)

    def test_mig004_03_windows_ambiguous_names(self):
        for name in ['root/NUL.txt', 'root/CON', 'root/COM1.py', 'root/dir./file', 'root/dir /file', 'root/.git/config', 'root/dir//']:
            with self.subTest(name=name):
                self.rejected([(name, b'')])

    def test_mig004_04_inconsistent_entry_type(self):
        for name, mode in [('file', stat.S_IFDIR | 0o755), ('dir/', stat.S_IFREG | 0o644)]:
            z = zipfile.ZipInfo(name)
            z.create_system = 3
            z.external_attr = mode << 16
            with self.subTest(name=name):
                self.rejected([(z, b'')])
        self.rejected([('dir/', b'payload')])

    def test_mig004_05_duplicate_manifest_key_rejected_before_publication(self):
        payload = self.archive([('src/main.py', b'x')])
        for replace in [lambda s: s.replace('"schema":', '"schema": "other", "schema":', 1),
                        lambda s: s.replace('"name":', '"name": "alias", "name":', 1)]:
            box, sha = self.bundle(payload, replace)
            out = self.root / 'out.zip'
            with self.assertRaises(ValueError):
                restore(box, sha, out)
            self.assertFalse(out.exists())

    def test_mig004_06_root_type_and_nonfinite_manifest(self):
        for mutate in [lambda _: '[]', lambda s: s[:-1] + ', "value": NaN}']:
            box, sha = self.bundle(self.archive([('src/main.py', b'x')]), mutate)
            with self.assertRaises(ValueError):
                restore(box, sha, self.root / 'out.zip')

    def test_mig004_07_valid_archive_and_exact_bytes(self):
        payload = self.archive([('src/main.py', b'print(42)'), ('src/', b''), ('src/caf\u00e9.py', b'x')])
        box, sha = self.bundle(payload)
        out = self.root / 'out.zip'
        report = restore(box, sha, out)
        self.assertEqual(out.read_bytes(), payload)
        self.assertEqual(report['zip_entries'], 3)
        with self.assertRaises(FileExistsError):
            restore(box, sha, out)

    def test_mig004_08_corrupt_part_and_wrong_digest(self):
        box, sha = self.bundle(self.archive([('src/main.py', b'x')]))
        out = self.root / 'out.zip'
        with self.assertRaises(ValueError):
            restore(box, '0' * 64, out)
        (box / 'part-0.bin').write_bytes(b'changed')
        with self.assertRaises(ValueError):
            restore(box, sha, out)
        self.assertFalse(out.exists())

    def test_mig004_09_rejected_layout_never_published(self):
        box, sha = self.bundle(self.archive([('root', b'x'), ('root/child', b'y')]))
        out = self.root / 'out.zip'
        with self.assertRaises(ValueError):
            restore(box, sha, out)
        self.assertFalse(out.exists())
        self.assertEqual(list(self.root.glob('.omega-*')), [])


if __name__ == '__main__':
    unittest.main()
