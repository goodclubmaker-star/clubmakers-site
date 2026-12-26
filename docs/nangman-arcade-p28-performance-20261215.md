# P28 verified performance baseline / P29 render follow-up
2026-12-15 · tested commit 9324623e540de58cb92dd5337df5102eb75f5777
CI 49471182370, job 152291682865: all steps passed.
Artifact 16846408829: actual ZIP inspected, including load-report.json, load-docker-stats.jsonl, load-container-state.json, tv-frame-report.json and sample screenshots.

## Measured baseline
Dedicated Docker server limited to 1 CPU / 2 GiB; client loopback on GitHub runner, not the Render Singapore service.
- 15 clients, three rounds, scheduled 214 inputs/s: 1,800/1,800 observed.
- Socket server ACK RTT p50 5.0 ms, p95 9.8 ms, max 19.9 ms.
- All-player burst to host state p50 42.2 ms, p95 48.6 ms, max 54.5 ms.
- Join p95 69.5 ms; health p95 23.6 ms.
- Docker sampled maximum CPU 24.13%, sampled maximum memory 54.15 MiB (2.64%); no OOM, container running at end. These are sampled, not true instantaneous peaks.
- Last complete cumulative network sample RX 1.5 MB / TX 55.8 MB, including setup and all three rounds, not pure game payload. Monitor real network traffic; no global bandwidth change justified by these numbers alone.
- Headless Chromium 1920x1080 3D ladder rAF estimated 3.0 FPS (10 players, 4 intervals) and 3.7 FPS (15 players, 5 intervals); too few samples to infer physical GPU frame rate, but flags a rendering issue.
- Visual spot-check: Christmas lobby, final awards, dense ladder, Fire, steering controller and tap controller. Screenshots not a live playback test.

## P29 changes pending CI
Dense 3D framebuffer capped at 1280x720 pixels, dynamic shadow passes disabled for 9+ players. Existing 3D remains default, existing 2D fallback selectable while playing, with identical server progress. Local preference stored; no game rule changes. New browser regression checks switching both ways and keeping all 15 scores.

## Event readiness
P26-28 verified including Christmas routing and toggle, all 16 lobby games, server-side record archive, actual JSON/CSV downloads, 15-client load.
Keep current Free plan until Dec 22, upgrade to Standard for the event as already scheduled. Confirm actual live commit in Render dashboard; this report does not certify deployment.
Physical GPU/browser playback, actual iOS/Android sensors, sound listening, real Internet latency and full native 2/4-player human tournament rehearsal remain necessary. Export results before restart; history is in-memory.
