# MIG-003 — binary asset recovery and sequential gate

Base commit: 730bd3cf904b70fab690ad67bb75e35111c2c4ac; tree 4fc6bfd89b9c4d97a51ff1e779aead5072bfc583; pinned source 6d96ab92e827e0471586c6291c78067b495ef44a; index blob e524648a7c7c3312cf2786ec5f198b8fe44110ab. First incomplete requirement in docs/ROADMAP.md. No change to AGENTS.md, source tree or subsequent requirements.

## Native remote metadata audit
Compared the complete upstream Git tree, pinned index, and target staged subtree. Neither tree truncated. Index/source 1112/1112 consistent; destination 1110/1112 matching path, blob SHA, mode, size and type; 13393184 B represented by matching metadata; zero mismatches or extras.
Missing originals:
- docs/demo.gif: 1782428 bytes, 63969303798256bdedb9e4443e793b7f9d0ae989
- docs/social-preview.png: 4724490 bytes, 4575fa740cfa53d1679c690afcec0f8db39cf773

Direct create-tree referencing upstream-only blobs failed 422 (invalid blob in destination). GitHub connector blob reads failed UTF-8 decoding; generic fetch rejected non-UTF-8. Public raw URL retrieval failed cache miss; local git ls-remote failed DNS (exit 128). No original bytes obtained; no placeholder or changed staged file.

## Repair implementation
scripts/restore-staged-docs.mjs uses existing prepareStage and pinned index, reads exact source commit tree and raw Git objects (not working-tree files), validates size and Git blob hash before publishing, writes into private temporary directory, fsyncs file, publishes via exclusive hardlink, rolls back own published inode on error, and requires strict full stage check. Requires trusted local source Git checkout/object database, same filesystem, trusted project directory. No fetch, branch, commit or push performed by script. Crash between two links may leave a valid partial stage and stale lock; after confirming no process holds lock, operator may remove stale lock and rerun. No claim of multi-file crash atomicity.

From target repository root:
```sh
node scripts/restore-staged-docs.mjs check
# With the pinned upstream submodule already available locally:
node scripts/restore-staged-docs.mjs restore
# Or use an existing trusted local source Git repository:
node scripts/restore-staged-docs.mjs restore /absolute/path/to/source
node scripts/staged-runtime.mjs check
```
Only publish the two original assets after strict complete result and compare the resulting main tree with pinned index. Do not mark MIG-003 DONE until 1112/1112.

## Test evidence
Linux, Node 22.16.0, Git 2.47.3, actual Git repositories/objects, actual file system. Source objects are deterministic byte fixtures of the original lengths, not the original images. RED node --test tests/restore-staged-docs.test.mjs: missing module, one failed test file; GREEN 6/6; final 8/8 PASS, no fail/skip, exit 0, 972.96195 ms. node --check new module PASS. RED SHA256 2d82fd2112895aaa1085c1a3ded0c04e3a42cabe7a412901af3899651a686e28; final SHA256 d9a78a2d01f3c2b528d54052b0de645598865d8445930e3acfcd57a05db8f10d.
- MIG-003-01: real binary read/publish, strict completeness and repeat idempotency
- 02: refuse corruption, preserve file
- 03: read pinned object despite modified working tree
- 04: wrong pin/index digest
- 05: reject symlink
- 06: missing source, lock cleanup
- 07: missing second object, no partial publication
- 08: partial resume and existing lock

Exact Git blobs: repair 9cf573b11df7cb3afb30514a4a10aa184fd759b0; tests 5c41dcc205250b24367e49d3121e4f07379b08c4; existing staged-runtime 930eec14e0f0379ec17d64149f3c69bc108f7f22; index-trust dd938b8272c30ce9c09edc18c41c531496a51830; upstream-gate 84659f81e5aba30dd145e483d05f807aec0059de. Test fixture Git commits are temporary local repositories, no remote branch created. Full repo checkout and full suite not run. NATIVE repair-path tests PASS; actual import still PARTIAL. Neither simulation nor external audit can replace missing original bytes. ENT-47–54 paused; no new paid CI. GATE-09 OPEN.
