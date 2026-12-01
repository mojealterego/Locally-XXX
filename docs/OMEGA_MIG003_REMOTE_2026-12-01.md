# MIG-003 — remote binary recovery transport

Base d8ba96de21038e6e30bbf314de8f750ed7c4ab21; target tree 04241d336629ef62e3fcb85de02af2c1cf242027. Existing local Git recovery and AGENTS.md retained. Original author repository PurpleDoubleD/locally-uncensored has the same pinned source commit 6d96ab92e827e0471586c6291c78067b495ef44a and 1112 source blobs, all consistent with the pinned index. Staged target matches 1110 by path, mode, size and Git blob SHA (13,393,184 bytes represented by metadata); zero drift/extra. Missing originals remain:
- docs/demo.gif — 1,782,428 bytes, 63969303798256bdedb9e4443e793b7f9d0ae989
- docs/social-preview.png — 4,724,490 bytes, 4575fa740cfa53d1679c690afcec0f8db39cf773

## Implementation

`node scripts/restore-staged-docs.mjs restore-remote` reads only the two allowed missing assets from the pinned raw.githubusercontent.com/PurpleDoubleD/locally-uncensored source. No user-supplied URL, credentials, redirects or unbounded response. Requires HTTP 200, exact size and Git blob SHA, validates anchored index and existing stage before fetching, stages both validated buffers before publication, reuses the existing exclusive-lock and no-overwrite publication/rollback path and runs strict final prepareStage. A complete stage results in no network request. Default shared async deadline 30 seconds; cancellation discards late results even if injected transport ignores AbortSignal. Synchronous filesystem checks are not preempted; custom noncooperative transport may continue underlying work, unlike normal cooperating native fetch. No commit/push performed by script; requires trusted checkout and network. Recovery does not silently waive missing files.

## Evidence

Linux, Node 22.16.0, Git 2.47.3, isolated exact source copies. RED: missing new exported function, one failed file (exit 1). First combined run was interrupted by a timeout after four successful remote tests; single stalled-body test subsequently passed. Added a specific noncooperative fetch test: RED cancelledByParent, pending promise (exit 1). Implemented explicit referenced deadline and abort-aware awaits. Final: `node --check scripts/restore-staged-docs.mjs`, `node --test --test-timeout=5000 tests/restore-staged-docs.test.mjs tests/restore-staged-docs-remote.test.mjs`; exit 0, 16 tests, 16 PASS, 0 FAIL, 0 SKIP, 0 cancelled, duration 948.20695 ms.
- R01 binary HTTP transfer, strict complete check and idempotence.
- R02 corrupted second response leaves no assets published.
- R03 chunked oversized response.
- R04 redirect and incorrect response length.
- R05 stalled body timeout.
- R06 only missing asset fetched, existing content preserved.
- R07 corrupt stage before egress, 404 second asset.
- R08 noncooperative fetch and pre-abort.
- MIG-003-01..08 prior exact local Git tests all pass again.

RED log SHA256 22fc74cfcb84313ffaf71a4c321eb12bb871e50003e2ba5080c227d67e4768cf; timeout regression RED 233fb6866e6ff6340ba3ec6e56549442864788bdae75299a5969a024629f25f2; final 13906ba63f124ea7ff46b2a22bbd08859b3f8b2dbb0d1c08bcca39671cee7aba. Exact Git blobs: repair 2af21e68885a941e2b9e73f0093ce65cb3bf87f5, new tests a45b33180bfbc13c0ff1762dc7f6639468728a0d, previous test 5c41dcc205250b24367e49d3121e4f07379b08c4, staged-runtime 930eec14e0f0379ec17d64149f3c69bc108f7f22, index-trust dd938b8272c30ce9c09edc18c41c531496a51830, upstream-gate 84659f81e5aba30dd145e483d05f807aec0059de.

Tested production transfer logic with native local HTTP, deterministic synthetic binary fixtures of the exact source lengths, native Git/filesystem; not actual original image bytes. Actual Node fetch to pinned public upstream failed TypeError EAI_AGAIN, git ls-remote failed DNS, connector fetch_file on both author assets returned empty content. No matching ZIP found in targeted Drive search. No actual originals uploaded. Full checkout and whole repository regression unavailable. No paid resources or workflow. MIG-003 PARTIAL, GATE-09 OPEN; do not advance to MIG-004 until real 1112/1112 migration verified.

## Operator recovery in an existing clean main checkout

```sh
git pull --ff-only origin main
node scripts/restore-staged-docs.mjs restore-remote
node scripts/staged-runtime.mjs check
```

Only after strict complete status (1112 files), stage exactly the two recovered files, verify staged Git object IDs against the pinned index, then publish to main without force and recheck the remote tree. Do not mark the requirement complete solely on fixture results.
