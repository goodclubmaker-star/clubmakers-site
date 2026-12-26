# P21 낭만오락실 배포 후보 · 2026-12-14

## 검증된 소스
- Commit: 7c114a7dac66161986a2b7119d235cbfcf2fac49
- P19 workflow 49276081218: success.
- P20 workflow 49277146057, job 151610145835: success, all steps.
- Browser artifact: nangman-browser-qa (16746157503).
- P16 native engine qualification 49272479495: both original Air Hockey and Drift Racer jobs passed.

## 확인된 테스트 범위
- Real Docker build, explicit HTTPS origin, Render dynamic port, served host/controller assets.
- 16 original main-lobby games: completed rounds with 15 independent socket participants, 16th rejected.
- Chromium TV and Chromium/WebKit mobile browser controls; 10 and 15 distinct ladder labels and renderer=3d, input progress.
- Shared administrator controls, 2/3/4-player bracket, final standings, duplicate and stale request rejection.
- Separate native 2/4-player rooms, device roster, duplicate names, main lobby identity retention, stale heat link rejection.
- Native result collection tested using deterministic finished-round fixtures. Full human native matches through tournament completion not yet verified.
- Motion controls and microphone tested with synthetic browser events/audio envelope, not physical devices.
- Audio cue events and track routing, harmony and volume graph checked; audible quality and room acoustic interference not yet verified.
- No screenshot visual inspection claimed; CI checks and artifact generation are confirmed.

## Deployment
Render service nangman-arcade-test, branch gpt/nangman-arcade-p0-20261214, Free plan, autoDeployTrigger off.
Manual Deploy -> Deploy latest commit. This document is the only change beyond the verified commit.
Do not change plan now. Save necessary existing scores; restart can clear all in-memory rooms/tournaments.
Public test URL: https://nangman-arcade-test.onrender.com/
Admin password stays in Render environment; never put it in logs or player links.

## Physical rehearsal checklist
- [ ] Verify /health and TV/phone HTTPS on deployed version; check current deployed commit in Render dashboard.
- [ ] PC host plus iPhone/Android controller, QR join, same network and mobile-data connection.
- [ ] 10/15-player ladder display and legibility at TV resolution, ready/start, disconnect/reconnect.
- [ ] Tilt calibration, shake, microphone permissions and touch fallback on physical phones.
- [ ] Confirm microphone does not respond to TV audio or other players excessively; sound quality/volume and pause behavior.
- [ ] Air Hockey full 2-player match and Drift Racer full 4-player match; exact assigned devices join in new tabs, original lobby scores intact, rank automatically advances once.
- [ ] 15 entrants 4+4+4+3 bracket and 4-player final; test returning to main lobby and duplicate/stale links.
- [ ] Verify actual CPU/memory, input latency, controller battery and browser stability.
- [ ] Dec 22 Standard upgrade, full rehearsal; Dec 23 event; Dec 25 Free return after exporting necessary results.

Remaining limitations: external game services have their own QR and manual results, native games need a separate tab/QR, no persistent tournament storage, physical device testing and deployed service confirmation still pending. This release is a candidate, not a confirmed deployment.
