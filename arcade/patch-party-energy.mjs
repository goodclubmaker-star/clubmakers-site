// Reuse the pinned Web Audio engine, its volume controls and autoplay unlock.
// Original note patterns, no external copyrighted audio, no extra network traffic.
import {readFileSync,writeFileSync} from "node:fs";
function patch(p,a,b){let s=readFileSync(p,"utf8");if(s.split(a).length!==2)throw Error("Party energy anchor: "+p+" "+a.slice(0,100));writeFileSync(p,s.replace(a,b))}
const music="apps/host/src/app/backgroundMusic.ts";
patch(music,'const manifestProfiles = new Map<string, MusicProfile>();',[
'const manifestProfiles = new Map<string, MusicProfile>();',
'// Fixed shared profiles bound the browser audio-buffer cache to eight short loops.',
'const partyProfile = (template: MusicTemplate, bpm: number, rootMidi: number, masterGain: number, leadPattern: Array<number | null>, progression: number[], kick: number[], snare: number[]): MusicProfile => ({',
'  ...createProfile(template, {bpm, rootMidi, masterGain}), bars: 8, leadPattern, barProgression: progression, kickPattern: kick, snarePattern: snare, crossfadeSeconds: .22',
'});',
'const fourOnFloor = [1,0,0,0,.92,0,0,0,1,0,.35,0,.92,0,0,0];',
'const backbeat = [0,0,0,0,.8,0,0,0,0,0,0,0,.9,0,.12,.22];',
'const groove = [1,0,0,.28,0,0,.7,0,1,0,.32,0,0,0,.7,0];',
'Object.assign(musicProfiles, {',
'  lobby: partyProfile(musicTemplates.arcade, 112, 50, .19, [0,null,7,null,12,7,null,10, 7,null,5,7,null,3,5,null, 0,3,7,null,10,null,12,10, 7,null,5,null,3,5,7,null], [0,0,5,7,0,3,5,7], groove, backbeat),',
'  "na-ready": partyProfile(musicTemplates.sports, 124, 48, .19, [0,null,0,null,7,null,10,null, 12,null,10,null,7,null,5,null], [0,0,3,5,0,0,5,7], fourOnFloor, backbeat),',
'  "na-race": partyProfile(musicTemplates.chase, 154, 45, .23, [0,7,12,7,3,10,15,10, 0,7,12,7,5,12,17,12, 0,3,7,10,12,15,12,10, 7,5,3,0,7,10,12,null], [0,0,3,5,0,0,7,5], fourOnFloor, backbeat),',
'  "na-action": partyProfile(musicTemplates.battle, 140, 47, .22, [0,null,7,10,null,12,7,null, 5,7,null,10,12,null,10,7, 0,3,7,null,10,12,15,null, 12,10,7,5,null,7,3,null], [0,3,5,7,0,3,7,5], groove, backbeat),',
'  "na-puzzle": partyProfile(musicTemplates.kitchen, 118, 53, .17, [0,null,4,7,null,9,7,null, 5,null,7,9,null,12,9,null, 0,4,7,null,12,9,7,null, 5,7,null,9,7,4,2,null], [0,5,0,7,0,5,2,7], groove, backbeat),',
'  "na-result": partyProfile(musicTemplates.sports, 132, 55, .20, [0,4,7,12,null,12,null,7, 9,12,16,null,12,null,7,null, 0,4,7,12,16,null,12,null, 7,9,12,null,16,12,7,null], [0,5,0,7,0,5,7,0], fourOnFloor, backbeat),',
'  "na-silent": {...createProfile(musicTemplates.gentle,{bpm:120,rootMidi:48,masterGain:0}),bars:1,crossfadeSeconds:.1}',
'});',
'const raceGames = new Set(["tap-race","light-trails","nangman-mole","nangman-fire"]);',
'const actionGames = new Set(["nangman-stack","nangman-lemon","nangman-lines","nangman-numbers"]);',
'const quietGames = new Set(["nangman-ten","nangman-reaction","nangman-memory"]);'
].join("\n"));
patch(music,'  return resolveManifestProfile(state)?.id ?? LOOKUP_DEFAULT_TRACK_ID;',[
'  const id = state.room.selectedGameId;',
'  const phase = state.room.currentRound?.phase ?? state.game?.phase;',
'  if (phase === "finished" || phase === "result" || phase === "scoreboard" || phase === "locked") return "na-result";',
'  if (quietGames.has(id) && (phase === "round_intro" || phase === "countdown" || phase === "playing")) return "na-silent";',
'  if (phase !== "playing") return "na-ready";',
'  return raceGames.has(id) ? "na-race" : actionGames.has(id) ? "na-action" : "na-puzzle";'
].join("\n"));
patch(music,'      resolveManifestProfile(state);\n      this.desiredTrackId', '      this.desiredTrackId');
patch(music,'    resolveManifestProfile(client.getState());\n    this.desiredTrackId','    this.desiredTrackId');
// Silence the old track immediately for sensitive timing/memory games, even while a new buffer is rendering.
patch(music,'    const buffer = await this.getTrackBuffer(nextTrackId);',[
'    if (nextTrackId === "na-silent" && this.currentTrackGain) {',
'      const now = audioContext.currentTime;',
'      this.currentTrackGain.gain.cancelScheduledValues(now);',
'      this.currentTrackGain.gain.setTargetAtTime(.0001, now, .025);',
'    }',
'    const buffer = await this.getTrackBuffer(nextTrackId);'
].join("\n"));
// Share only the public controller URL, never a host/admin credential.
const rail="apps/host/src/shell/shellRail.ts";
patch(rail,'      ${qr}\n    </div>', '      ${qr}\n      ${options.joinUrl ? \'<button type="button" class="na-share" data-action="copy-join">참가 링크 복사</button>\' : ""}\n    </div>');
const shell="apps/host/src/shell/hostShell.ts";
patch(shell,'      case "show-catalog":',[
'      case "copy-join": {',
'        const url = state.room?.joinUrl;',
'        if (!url) break;',
'        const fallback = () => { window.prompt("참가 링크를 복사하세요.", url); };',
'        if (navigator.clipboard?.writeText) {',
'          void navigator.clipboard.writeText(url).then(() => {',
'            trigger.textContent = "복사 완료";',
'            window.setTimeout(() => { if (trigger.isConnected) trigger.textContent = "참가 링크 복사"; }, 1500);',
'          }).catch(fallback);',
'        } else fallback();',
'        break;',
'      }',
'      case "show-catalog":'
].join("\n"));

const bootstrap="apps/host/src/app/appBootstrap.ts";
patch(bootstrap,'import { mountBackgroundMusic }','import { mountNangmanCues } from "./nangmanCues.js";\nimport { mountBackgroundMusic }');
patch(bootstrap,'  mountBackgroundMusic(hostClient);','  mountBackgroundMusic(hostClient);\n  mountNangmanCues(hostClient);');
