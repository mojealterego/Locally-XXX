# OMEGA managed GPU operations — 2026-11-28

Base: 141fae12cdfc40c4c3c23e8653190783ec7e01aa. Scope: MEDIA-13,14,15,16,17. Source integrated; targeted host validation; partial end-to-end acceptance.

## Changes
- MEDIA-13: measured-as-reported VRAM gate and optional thermal guard; atomic SQLite claim with capacity map; existing manual and legacy mode unchanged.
- MEDIA-14: explicit catalog links for Wan, LTX, Hunyuan and AnimateDiff; node contract preflight and existing immutable registry. No actual family graph or weights bundled.
- MEDIA-15: native WebSocket prompt filtering and CLI JSON progress, HTTP fallback; no browser integration.
- MEDIA-16: read-only history and queue diagnosis, explicit successful-artifact recovery. No automatic retry or error release.
- MEDIA-17: OpenSSH local forward with pinned host key, validated arguments and private file policy. Dedicated trusted hosts required; no live SSH authentication tested.

## Evidence
Linux, Node 22.16.0, native SQLite, native HTTP and WebSocket loopback. Full Git checkout failed DNS lookup; isolated exact source files and byte-identical queue class prefix used (no HTTP tail of queue module locally). Commands: node --test test/media-ops.test.mjs (RED missing module, then 7/7 GREEN); node --check apps/web/media-ops-cli.mjs; node --test test/media-ops*.test.mjs (final 10/10 PASS, 0 fail, 414.593841 ms). 
- MO-01 reported free VRAM and invalid telemetry
- MO-02 hot or occupied backend
- MO-03 node contract, required input/enum and family label
- MO-04 malformed and foreign prompt events
- MO-05 recovery classification and unknown absence
- MO-06 SSH argument pinning and option injection checks
- MO-07 deterministic WebSocket lifecycle
- MO-08 actual loopback WebSocket handshake and prompt event
- MO-09 actual CLI subprocess and HTTP telemetry
- MO-10 actual SQLite FIFO, capacity filter, two connections and backward-compatible admission

Source blobs: ops 1d8e060acf0f1978778e5298c21f55eb241f331d; CLI c13a8835384f02224fd93ec0d4d590746da0bad6; queue full 7be5c6973a5cbdfd060bd122f929c166117af2ac; tested class prefix a5fd49a17e1bc459af6a68284bbd5187d6ac8730. Tests d073f33adfe2b1c408804abc3307b17b0d8316e2, 3450b1103b1e5029752ea680a21fad2ccf441754, a546bfb304a743c7ebab3e59f4cf385a050e1ed8.
RED log SHA256 a232822b18bbc68f9488f81638dac193715613323f2685a443af10fdfc49fb3b; final stdout TAP SHA256 cbd166250be7b61a1fa3968ef99db0186a39789101bd0672dfd5c7a16b9adb6f.
Physical hardware, real ComfyUI, actual video generation, managed CLI end-to-end against full repository, earlier full regression, full app build, SSH executable/authentication, Android and deployment NOT_RUN. SSH binary not installed in verification environment. GATE-09 remains OPEN. Temperature and utilization fields may be absent; no invented measurements. No claim of completed milestones.
