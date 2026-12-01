# MIG-003 — archive provenance audit, 2026-12-01

Base f28f258e81c2d7733de286552ac9a858b608251b; target tree 816eb942a33a89f2bf132c0f20ff10e4aefac25a; pinned original PurpleDoubleD/locally-uncensored 6d96ab92e827e0471586c6291c78067b495ef44a. No production source changes. Native inspection of two authorized ZIPs from the project/library. Both packages report version **3.0.10** from their package.json, not pinned **2.6.7**.

| Archive | Bytes | Members | SHA-256 |
| --- | ---: | ---: | --- |
| locally-uncensored-master.zip | 26501622 | 6279 | 07f58f844bfb72ae0f0fee8623dfad6b460c28f2ebfa455b4fc2b3a86b9d64aa |
| OMEGA_X_Locally_Uncensored_Android_Source_v0.1.zip | 26326011 | 5893 | 05849a04f5682f8f43dff3978adede9904da3436282b12a22a0c49f4e2137fb5 |

Native Python zipfile/hashlib inspection: 12172 member metadata records searched for exact missing lengths; no candidate in either ZIP. Direct path reads gave identical alternate bytes in both archives:

| Path | Observed bytes | Observed Git blob SHA-1 | Required bytes | Required Git blob SHA-1 |
| --- | ---: | --- | ---: | --- |
| docs/demo.gif | 144535 | 158cbd1c5644ed5dff48d3b04e0ae98a5a4019c0 | 1782428 | 63969303798256bdedb9e4443e793b7f9d0ae989 |
| docs/social-preview.png | 924379 | dd6536befd7f9feb133b1f02e2b25fbcf39d9586 | 4724490 | 4575fa740cfa53d1679c690afcec0f8db39cf773 |

Hash algorithm: SHA-1 over ASCII "blob " + decimal byte length + NUL + unmodified payload. No extraction to staging, no import of these mismatched assets. The v0.2 archive was listed but could not be materialized (no authorized raw-byte path); no claim made about its contents.

Fresh complete Git tree comparison: 1110/1112 matching path, mode, size and Git blob SHA; zero drift, zero extras. Both original objects still absent. Native git ls-remote and curl failed DNS; raw GitHub web retrieval returned cache miss; codeload unavailable. Existing restore-remote implementation unchanged; no new tests claimed. Existing 16/16 historical scoped tests remain documented separately.

Recovery source URLs (exact pinned commit):
- https://raw.githubusercontent.com/PurpleDoubleD/locally-uncensored/6d96ab92e827e0471586c6291c78067b495ef44a/docs/demo.gif
- https://raw.githubusercontent.com/PurpleDoubleD/locally-uncensored/6d96ab92e827e0471586c6291c78067b495ef44a/docs/social-preview.png
- https://github.com/PurpleDoubleD/locally-uncensored/archive/6d96ab92e827e0471586c6291c78067b495ef44a.zip

MIG-003 remains PARTIAL. The actual original payloads cannot be replaced with a simulation, alternate version or generated graphics. No new paid infrastructure, no other requirement started. GATE-09 OPEN.
