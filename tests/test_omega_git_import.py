import hashlib
import io
import json
import subprocess
import tempfile
import unittest
import zipfile
from pathlib import Path

from scripts.omega_import import restore
from scripts.omega_git_import import restore_git


def digest(data):
    return hashlib.sha256(data).hexdigest()


def blob(data):
    return hashlib.sha1(f'blob {len(data)}\0'.encode() + data).hexdigest()


class GitImport(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.repo = self.root / 'source'
        self.repo.mkdir()
        self.git('init', '-q', '-b', 'main')
        self.git('config', 'user.name', 'Fixture')
        self.git('config', 'user.email', 'fixture@example.invalid')
        self.group = self.repo / 'archive/chunks/bundle'
        self.group.mkdir(parents=True)
        self.output = self.root / 'restored.zip'

    def git(self, *args):
        return subprocess.check_output(['git', '-C', str(self.repo), *args], stderr=subprocess.DEVNULL).decode().strip()

    def bundle(self, members=(('src/model.py', b'print(42)'),), mutate=lambda m: None):
        b = io.BytesIO()
        with zipfile.ZipFile(b, 'w', zipfile.ZIP_DEFLATED) as z:
            for name, payload in members:
                z.writestr(name, payload)
        payload = b.getvalue()
        parts = []
        for i, data in enumerate((payload[:len(payload)//2], payload[len(payload)//2:])):
            name = f'part-{i}.bin'
            (self.group / name).write_bytes(data)
            parts.append({'name': name, 'bytes': len(data), 'sha256': digest(data), 'git_sha': blob(data)})
        manifest = {'schema': 'omega-chunks-v1', 'file_name': 'model.zip', 'size_bytes': len(payload),
                    'sha256': digest(payload), 'parts': parts}
        mutate(manifest)
        raw = json.dumps(manifest).encode()
        (self.group / 'manifest.json').write_bytes(raw)
        self.git('add', '.')
        self.git('commit', '-qm', 'bundle')
        return self.git('rev-parse', 'HEAD'), digest(raw), payload

    def run_import(self, commit, anchor, **options):
        return restore_git(self.repo, commit, 'bundle', anchor, self.output, **options)

    def assert_clean(self):
        self.assertFalse(self.output.exists())
        self.assertEqual(list(self.root.glob('.omega-*')), [])

    def test_git_01_exact_bytes_from_pinned_commit_and_worktree_ignored(self):
        commit, anchor, payload = self.bundle()
        (self.group / 'part-0.bin').write_bytes(b'changed working tree')
        self.git('add', '.')
        self.git('commit', '-qm', 'newer head')
        report = self.run_import(commit, anchor)
        self.assertEqual(self.output.read_bytes(), payload)
        self.assertEqual(report['sha256'], digest(payload))
        self.assertEqual(report['parts'], 2)
        self.assertEqual(report['zip_entries'], 1)
        self.assertEqual(report['source_commit'], commit)
        with self.assertRaises(FileExistsError):
            self.run_import(commit, anchor)

    def test_git_02_reject_bad_anchor_and_symbolic_commit(self):
        commit, anchor, _ = self.bundle()
        with self.assertRaises(ValueError):
            self.run_import(commit, '0'*64)
        with self.assertRaises(ValueError):
            self.run_import('HEAD', anchor)
        self.assert_clean()

    def test_git_03_manifest_part_oid_mismatch(self):
        commit, anchor, _ = self.bundle(mutate=lambda m: m['parts'][0].update(git_sha='0'*40))
        with self.assertRaises(ValueError):
            self.run_import(commit, anchor)
        self.assert_clean()

    def test_git_04_missing_part_in_pinned_tree(self):
        _, anchor, _ = self.bundle()
        self.git('rm', 'archive/chunks/bundle/part-1.bin')
        self.git('commit', '-qm', 'missing part')
        with self.assertRaises(ValueError):
            self.run_import(self.git('rev-parse', 'HEAD'), anchor)
        self.assert_clean()

    def test_git_05_symlink_blob_is_not_data(self):
        _, anchor, _ = self.bundle()
        p = self.group / 'part-0.bin'
        p.unlink()
        p.symlink_to('part-1.bin')
        self.git('add', '.')
        self.git('commit', '-qm', 'symlink part')
        with self.assertRaises(ValueError):
            self.run_import(self.git('rev-parse', 'HEAD'), anchor)
        self.assert_clean()

    def test_git_06_limit_and_group_path(self):
        commit, anchor, _ = self.bundle()
        with self.assertRaises(ValueError):
            self.run_import(commit, anchor, max_bytes=1)
        for group in ('../bundle', 'archive/chunks/bundle', '.git', ':(glob)*'):
            with self.subTest(group=group), self.assertRaises(ValueError):
                restore_git(self.repo, commit, group, anchor, self.output)
        self.assert_clean()

    def test_git_07_zip_validation_shared_with_local_import(self):
        commit, anchor, _ = self.bundle(members=(('../bad.py', b'x'),))
        with self.assertRaises(ValueError):
            self.run_import(commit, anchor)
        with self.assertRaises(ValueError):
            restore(self.group, anchor, self.output)
        self.assert_clean()

    def test_git_08_local_restore_regression(self):
        _, anchor, payload = self.bundle()
        result = restore(self.group, anchor, self.output)
        self.assertEqual(result['bytes'], len(payload))
        self.assertEqual(self.output.read_bytes(), payload)

    def test_git_09_wrong_part_digest_and_aggregate(self):
        commit, anchor, _ = self.bundle(mutate=lambda m: m['parts'][0].update(sha256='0'*64))
        with self.assertRaises(ValueError):
            self.run_import(commit, anchor)
        self.assert_clean()
        commit, anchor, _ = self.bundle(mutate=lambda m: m.update(sha256='0'*64))
        with self.assertRaises(ValueError):
            self.run_import(commit, anchor)
        self.assert_clean()


if __name__ == '__main__':
    unittest.main()
