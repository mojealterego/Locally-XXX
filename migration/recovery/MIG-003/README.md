# MIG-003 — exact upstream asset recovery

Source: PurpleDoubleD/locally-uncensored, commit 6d96ab92e827e0471586c6291c78067b495ef44a.

Both original binary payloads were retrieved via the public Git blob API and independently checked against their Git blob SHA-1 and byte lengths. The GIF was accepted by the destination Git API. The PNG direct blob submission failed twice at HTTP/2 transport; it is retained here as four lossless Base64 chunks, each independently Git-hashed and accepted by the destination. These chunks are **outside** the staged upstream copy and are not substitutes for the missing PNG path. MIG-003 remains open until the exact PNG blob is committed and the complete 1112-file staged tree is verified.

For an existing local checkout on main, from repo root (Git and Python 3 installed):

```sh
python3 - <<'PY'
import base64, hashlib, json, pathlib, os, tempfile
root = pathlib.Path('migration/recovery/MIG-003')
m = json.loads((root / 'manifest.json').read_text())
def blob_sha(data):
    return hashlib.sha1(f'blob {len(data)}\\0'.encode() + data).hexdigest()
chunks = []
for part in m['parts']:
    data = pathlib.Path(part['path']).read_bytes()
    if len(data) != part['size'] or blob_sha(data) != part['sha']:
        raise SystemExit('Invalid part: ' + part['path'])
    chunks.append(data)
encoded = b''.join(chunks)
if len(encoded) != m['base64_bytes']:
    raise SystemExit('Invalid encoded length')
raw = base64.b64decode(encoded, validate=True)
if len(raw) != m['expected_bytes'] or blob_sha(raw) != m['expected_git_blob_sha1']:
    raise SystemExit('Invalid binary')
target = pathlib.Path(m['target'])
if target.exists():
    if target.read_bytes() != raw:
        raise SystemExit('Existing target differs; not overwritten')
else:
    fd, name = tempfile.mkstemp(prefix='.mig003-', dir=target.parent)
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(raw)
            f.flush()
            os.fsync(f.fileno())
        os.chmod(name, 0o644)
        os.link(name, target)
    finally:
        os.unlink(name)
print('Verified original PNG:', blob_sha(raw), len(raw))
PY
git hash-object migration/staged/locally-uncensored/docs/social-preview.png
```

Expected hash: 4575fa740cfa53d1679c690afcec0f8db39cf773. Do not mark the migration complete merely because these chunks exist. No CI is required to reconstruct the bytes.
