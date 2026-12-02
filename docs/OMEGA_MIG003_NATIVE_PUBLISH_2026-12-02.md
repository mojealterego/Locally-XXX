# MIG-003 — native Git publication fallback, library audit (2026-12-02)

Base ff1555511d6d46dadadea364f0f17831f6730303; original upstream 6d96ab92e827e0471586c6291c78067b495ef44a. Active requirement MIG-003 only. Target migration/staged/locally-uncensored/docs/social-preview.png, original size 4,724,490 and Git blob 4575fa740cfa53d1679c690afcec0f8db39cf773.

## Real transport and library findings
Target GitHub blob GET returned 404. The four recorded fragments were re-fetched at the base revision, lengths 1575000, 1575000, 1575000, 1574320, and their returned blob identifiers matched the committed tree. Combined canonical Base64 length 6299320. Another direct create_blob (base64) failed: h2 protocol error: error reading a body from connection. Native git ls-remote in this runtime failed DNS for github.com. No actual PNG publication in this session. Previous exact original digest verification remains in OMEGA_MIG003_OFFLINE_2026-12-02.md.

Library metadata inventory covered 10 pages / 2000 entries (1837 files, 163 folders); further pages remained. Recursive Google Drive Library enumeration is not supported by the connector; separate Drive search and project/library content queries were performed. This is not a full library content audit. Three ZIPs were materialized and inspected without extracting or executing untrusted code:
- Locally source v0.1: 5893 entries, archive SHA256 05849a04f5682f8f43dff3978adede9904da3436282b12a22a0c49f4e2137fb5.
- Locally master: 6279 entries, archive SHA256 07f58f844bfb72ae0f0fee8623dfad6b460c28f2ebfa455b4fc2b3a86b9d64aa.
- OMEGA Studio Android source v0.4: 119 entries, archive SHA256 1358ff02a00eb12f7bdb405e4ac9c7fbafdfd0970ddb458027758c3125546af6; no matching direct member, one 6992-byte nested archive (too small as a direct original, nested contents not inspected).

All direct members matching the exact byte size or social-preview filename were hashed as Git blobs. Both Locally archives contain a different 924379-byte PNG (dd6536befd7f9feb133b1f02e2b25fbcf39d9586), not the pinned asset. The v0.2 source ZIP and Aether Studio archive had no authorized raw materialization path. No private source or unrelated library inventory was published.

## Native binary transport
scripts/publish-stage-blob.mjs reuses the strict offline reconstruction and pinned stage gate. Requires canonical HTTPS origin, clean tracked main checkout, explicit expected base and --apply. A temporary Git index builds a single-path addition with original binary bytes; proposed committed stage is compared with every pinned path, size, mode and blob SHA. No force push, no tags, no submodule pushes, no new branch, no automatic retry. A normal atomic Git push is followed by remote HEAD readback. The local main ref and user index are left unchanged; the recovery CLI may create the exact missing file in the local working tree. Git authentication and local Git configuration are trusted. Normal fast-forward push protects concurrent forward updates, but the two head checks do not constitute an explicit server-side lease against branch deletion/rewind. No claim of immunity to arbitrary same-UID mutation. A local checkout must be reconciled after successful publication. An ambiguous post-push error requires readback before retry.

## Native test evidence
Linux, Node 22.16.0, Git 2.47.3; real temporary main checkouts and bare Git remotes, fixed synthetic binary fixture, no real GitHub writes by tests. Source blob 3b7c372189aaad09507c9ccedf8667ad72f41908; test blob 744bb49657dbcaef0169324cb4ead18e14803296.
- RED node --test --test-timeout=10000 tests/publish-stage-blob.test.mjs: exit 1, missing implementation; SHA256 a317051d2386d9a8865bd8091f4af24b8b02f11c1aad05af32c8377820a7192a.
- Initial GREEN 9/10, exit 1, detached HEAD message did not match test, SHA256 afb3ad1dd7666f414c7de3d35549c2808151b3884d230e38cfe2208d943861b4. Corrected branch detection to rev-parse --abbrev-ref HEAD.
- Final node --check scripts/publish-stage-blob.mjs: exit 0.
- Final node --test --test-timeout=10000 tests/publish-stage-blob.test.mjs: 10/10 PASS, 0 failures/skips, exit 0, 921.062096 ms, log SHA256 a6ad522afc9b0635fa187d9b447c7fb57ec3f067745f622eb713d0ba3bd74ccb.
PUB-01 exact binary and one-path diff; PUB-02 wrong bytes; PUB-03 stale local base; PUB-04 existing different target; PUB-05 already published; PUB-06 detached HEAD; PUB-07 unrelated staged work; PUB-08 alternate push URL; PUB-09 missing indexed path; PUB-10 extra path.

The production CLI with the complete original checkout and actual GitHub push, full repository tests/build, and final remote 1112/1112 inventory were NOT RUN. MIG-003 remains PARTIAL. No acceptance criterion changed, no subsequent requirement started, no paid CI. GATE-09 OPEN.
