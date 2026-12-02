# MIG-003 — exact offline recovery

Source: PurpleDoubleD/locally-uncensored, pinned commit 6d96ab92e827e0471586c6291c78067b495ef44a.

The original GIF is already present at its indexed path. The exact original PNG (4,724,490 bytes, Git SHA-1 4575fa740cfa53d1679c690afcec0f8db39cf773) is retained here as four lossless Base64 chunks because the binary Git API publication failed at HTTP/2. All four chunks and decoded original were independently reverified against the pinned source on 2026-12-02. They are outside the staged source tree and do not replace the required PNG path.

In an existing trusted local main checkout, from the repository root, Node.js 22+:

```sh
node scripts/restore-staged-docs.mjs restore-recovery
node scripts/staged-runtime.mjs check
git hash-object migration/staged/locally-uncensored/docs/social-preview.png
```

The first command validates the pinned index, existing stage, manifest, fixed part order and names, canonical Base64, each Git blob digest and exact final original digest. It refuses to overwrite an existing mismatched file, uses the shared exclusive lock and checked publication, and requires strict completeness after reconstruction. No network, third-party package or CI is required. The second command must return status complete, files 1112, bytes 19900102 and no missing paths. The final hash must equal 4575fa740cfa53d1679c690afcec0f8db39cf773. A successful local restore does not by itself prove remote publication. Commit and publish the exact file on main through an authorized Git transport, then independently compare the complete remote stage with the pinned index. Do not mark MIG-003 DONE before that criterion is met.

Tests: `npm run test:stage-recovery` (25 native targeted tests). See [evidence](../../../docs/OMEGA_MIG003_OFFLINE_2026-12-02.md).
