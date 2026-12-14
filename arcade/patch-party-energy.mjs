// Reuse the pinned Web Audio engine, its volume controls and autoplay unlock.
// Original note patterns, no external copyrighted audio, no extra network traffic.
import {readFileSync,writeFileSync} from "node:fs";
function patch(p,a,b){let s=readFileSync(p,"utf8");if(s.split(a).length!==2)throw Error("Party energy anchor: "+p+" "+a.slice(0,100));writeFileSync(p,s.replace(a,b))}
const music="apps/host/src/app/backgroundMusic.ts";
patch(music,'const manifestProfiles = new Map<string, MusicProfile>();',[
'const manifestProfiles = new Map<string, MusicProfile>();',
'// Fixed shared profiles bound the browser audio-buffer cache to eight short loops.',
'const partyProfile = (template: MusicTemplate, bpm: number, rootMidi: number, masterGain: number, leadPattern: Array<number | null>, progression: number[], kick: number[], snare: number[]): MusicProfile => ({',
'  ...createProfile(template, {bpm, rootMidi, masterGain}), bars: 8, leadPattern, barProgression: progression, kickPattern: kick, snarePattern: snare, crossfadeSeconds: .22, harmony: progression.includes(3) ? "minor" : "major"',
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

patch(music,'import { resolveGameAudioTrack }','import { chordVoicing, scaleLead, bassNote, type HarmonyMode } from "./nangmanHarmony.js";\nimport { resolveGameAudioTrack }');
patch(music,'  crossfadeSeconds?: number;','  crossfadeSeconds?: number;\n  harmony?: HarmonyMode;');
patch(music,'    for (let beatIndex = 0; beatIndex < profile.padPattern.length; beatIndex += 1) {',[
'    if (profile.harmony) {',
'      const voicing = chordVoicing(profile.harmony, barOffset);',
'      // Stereo chord bed, two brass-like accents, and light arpeggio. Bass stays centered.',
'      for (let i = 0; i < voicing.length; i++) {',
'        const note = profile.rootMidi + barOffset + voicing[i];',
'        scheduleTone(context, masterGain, {time:barIndex*4*beatDuration,duration:beatDuration*3.92,frequency:midiToFrequency(note),wave:"triangle",gain:.031,lowpassHz:2200,pan:(i-1.5)*.30,attack:.08,release:.19});',
'        if (isVariationSection) for (const beat of [1,3]) {',
'          scheduleTone(context,masterGain,{time:(barIndex*4+beat)*beatDuration,duration:beatDuration*.62,frequency:midiToFrequency(note),wave:"sawtooth",gain:.014,lowpassHz:1550,pan:(i-1.5)*.24,attack:.018,release:.10});',
'        }',
'      }',
'      for (let step=2;step<16;step+=4) {',
'        const note=profile.rootMidi+barOffset+voicing[(step/4|0)%voicing.length]+12;',
'        scheduleTone(context,masterGain,{time:(barIndex*16+step)*stepDuration,duration:stepDuration*1.6,frequency:midiToFrequency(note),wave:"sine",gain:.026,lowpassHz:3000,pan:step%8===2?-.5:.5,attack:.008,release:.07});',
'      }',
'      continue;',
'    }',
'    for (let beatIndex = 0; beatIndex < profile.padPattern.length; beatIndex += 1) {'
].join("\n"));
patch(music,'        frequency: midiToFrequency(profile.rootMidi - 12 + barOffset + bassOffset),','        frequency: midiToFrequency(profile.rootMidi - 12 + barOffset + (profile.harmony ? bassNote(stepInBar,bassOffset) : bassOffset)),');
patch(music,'        frequency: midiToFrequency(profile.rootMidi + 12 + barOffset + leadOffset + leadLift),','        frequency: midiToFrequency(profile.rootMidi + 12 + barOffset + (profile.harmony ? scaleLead(profile.harmony,barOffset,leadOffset) : leadOffset) + leadLift),');
patch(music,'        gain: profile.leadGain * leadGainMultiplier,','        gain: profile.leadGain * leadGainMultiplier * (profile.harmony ? .83 : 1),');
// Export actual production renderer only for a local offline-audio QA module, no global browser hook.
patch(music,'async function renderTrackLoop(profile: MusicProfile): Promise<AudioBuffer> {','async function renderTrackLoop(profile: MusicProfile): Promise<AudioBuffer> {');

// P5: existing authenticated host sockets drive the same room from TV and phone.
writeFileSync("apps/host/src/app/nangmanRemote.ts","import { hasActiveRound } from \"@open-party-lab/protocol\";\nimport { resolveGameMinPlayers } from \"@open-party-lab/game-core\";\nimport { HostSocketClient, type HostAppState } from \"./hostSocketClient.js\";\nimport { requiresReadyAutoStart } from \"./roundStartPolicy.js\";\n\nexport function mountNangmanRemote(client: HostSocketClient, standalone=false): void {\n  const panel=document.createElement(\"section\");\n  panel.id=\"na-remote\";\n  panel.className=standalone?\"na-remote-page\":\"na-remote-dock\";\n  const style=document.createElement(\"style\");\n  style.textContent=`\n    #na-remote{font:600 15px system-ui;color:#fff5dc;box-sizing:border-box;background:#142d24;border:1px solid #829984;border-radius:14px;padding:12px}\n    #na-remote.na-remote-page{max-width:620px;margin:18px auto;padding:20px;min-height:0}\n    body.na-remote-body{background:#0e211b;overflow:auto;height:auto;min-height:100%}\n    #na-remote.na-remote-dock{position:fixed;bottom:12px;right:12px;z-index:10000;max-width:min(380px,calc(100% - 24px));box-shadow:0 4px 20px #0006}\n    #na-remote summary{cursor:pointer;color:#f5ce81;font-weight:800;padding:5px}\n    #na-remote button,#na-remote select,#na-remote a{font:700 15px system-ui;box-sizing:border-box;min-height:44px;border-radius:8px;padding:10px;color:#fff5dc;background:#294b3c;border:1px solid #829984}\n    #na-remote button:disabled,#na-remote select:disabled{opacity:.46;cursor:default}\n    #na-remote button:enabled{cursor:pointer}\n    #na-remote button[data-op=\"start\"]{background:#f5ce81;color:#152c23}\n    #na-remote .na-remote-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}\n    #na-remote select{width:100%;margin:8px 0}\n    #na-remote a{display:block;text-align:center;overflow-wrap:anywhere}\n    #na-remote [hidden]{display:none!important}\n    #na-remote .na-remote-status{line-height:1.6;overflow-wrap:anywhere}\n    #na-remote .na-remote-roster{margin:10px 0;font-size:13px;line-height:1.6;max-height:180px;overflow:auto}\n  `;\n  document.head.append(style);\n  panel.innerHTML='<details><summary>게임 진행자 조작</summary><div class=\"na-remote-status\" role=\"status\"></div><label>게임 선택<select aria-label=\"게임 선택\"></select></label><div class=\"na-remote-actions\"><button data-op=\"start\">게임 시작</button><button data-op=\"pause\">일시정지</button><button data-op=\"again\">다시 하기</button><button data-op=\"menu\">메뉴로 돌아가기</button><button data-op=\"abort\">경기 중단</button><button data-op=\"next\">다음 게임</button></div><div class=\"na-remote-roster\"></div><a class=\"na-remote-link\">휴대폰 관리자 접속</a><a class=\"na-remote-login\" hidden>관리자 로그인</a><p class=\"na-remote-status\">다시 하기는 같은 게임의 준비 단계로 돌아갑니다. 완료된 점수는 유지합니다.</p></details>';\n  if(standalone){document.body.classList.add(\"na-remote-body\");document.querySelector(\"#app\")?.remove();panel.querySelector(\"details\")!.open=true}\n  document.body.append(panel);\n  const status=panel.querySelector<HTMLElement>(\".na-remote-status\")!;\n  const roster=panel.querySelector<HTMLElement>(\".na-remote-roster\")!;\n  const select=panel.querySelector<HTMLSelectElement>(\"select\")!;\n  const link=panel.querySelector<HTMLAnchorElement>(\".na-remote-link\")!;\n  const login=panel.querySelector<HTMLAnchorElement>(\".na-remote-login\")!;\n  const requested=new URLSearchParams(location.search).get(\"room\")??\"\";\n  login.href=\"/nangman-admin?room=\"+encodeURIComponent(requested);\n  link.hidden=standalone;\n  let signature=\"\",pending=false,lastClick=0;\n  function render(s:HostAppState){\n    const room=s.room,game=room?.availableGames.find(g=>g.id===room.selectedGameId);\n    const online=s.connected&&!!room,active=hasActiveRound(room),paused=!!room?.pausedBy;\n    status.textContent=(online?\"● 연결됨\":\"○ 연결 대기\")+\" · \"+(room?.code??requested)+\" · \"+(game?.displayName??\"게임 선택\")+\" · \"+(room?.players.length??0)+\"명\"+(paused?\" · 일시정지\":\"\")+(s.error?\" / \"+s.error:\"\");\n    login.hidden=online||!standalone;\n    if(room)link.href=\"/host?room=\"+encodeURIComponent(room.code)+\"&remote=1\";\n    const key=JSON.stringify(room?.availableGames.map(g=>[g.id,g.displayName,g.minPlayers,g.maxPlayers])??[]);\n    if(signature!==key){signature=key;select.replaceChildren(new Option(\"게임을 선택하세요\",\"\"),...(room?.availableGames??[]).map(g=>new Option(g.displayName+\" · \"+g.minPlayers+\"~\"+g.maxPlayers+\"명\",g.id)))}\n    select.value=room?.selectedGameId??\"\";\n    select.disabled=!online||active||pending;\n    roster.textContent=(room?.players??[]).map(p=>p.name+\" \"+p.score+\"점\"+(p.connected?\"\":\" (연결 끊김)\")).join(\" · \");\n    const canStart=!!game&&!!room&&room.players.length>=resolveGameMinPlayers(game,room.selectedGameSettings)&&!requiresReadyAutoStart(game);\n    for(const b of panel.querySelectorAll<HTMLButtonElement>(\"button[data-op]\")){\n      const op=b.dataset.op;\n      b.disabled=!online||pending||(op===\"start\"?active||!canStart:op===\"pause\"||op===\"abort\"?!active:op===\"again\"?!room?.currentRound||!game:op===\"next\"?active||!game||!room?.availableGames.length:op===\"menu\"?!game:false);\n      if(op===\"pause\")b.textContent=paused?\"이어하기\":\"일시정지\";\n    }\n  }\n  function allowed(){return !pending&&client.getState().connected&&Date.now()-lastClick>450}\n  function command(f:()=>void|Promise<void>){if(!allowed())return;lastClick=Date.now();pending=true;render(client.getState());Promise.resolve().then(f).catch(()=>{}).finally(()=>{pending=false;render(client.getState())})}\n  select.addEventListener(\"change\",()=>{const id=select.value;if(id)command(()=>client.selectGame(id))});\n  panel.addEventListener(\"click\",e=>{\n    const b=(e.target as HTMLElement).closest<HTMLButtonElement>(\"button[data-op]\");\n    if(!b||b.disabled||!allowed())return;\n    const s=client.getState(),room=s.room;if(!room)return;\n    const active=hasActiveRound(room),op=b.dataset.op;\n    if((op===\"abort\"||((op===\"menu\"||op===\"again\")&&active))&&!window.confirm(\"현재 경기를 중단할까요? 완료된 점수와 참가자는 유지됩니다.\"))return;\n    command(()=>{\n      if(op===\"start\")client.startRound();\n      if(op===\"pause\")client.nangmanPause(!room.pausedBy);\n      if(op===\"abort\"||op===\"again\")return client.nangmanReplay();\n      if(op===\"menu\")client.returnToGameSelection();\n      if(op===\"next\"){const i=room.availableGames.findIndex(g=>g.id===room.selectedGameId);const next=room.availableGames[(i+1)%room.availableGames.length];if(next)client.selectGame(next.id)}\n    });\n  });\n  client.subscribe(render);\n}\nexport function bootstrapNangmanRemote(code:string):void {\n const client=new HostSocketClient(location.origin,code);\n mountNangmanRemote(client,true);client.connect();\n}\n");
patch("apps/host/src/app/hostSocketClient.ts","  startRound(): void {","  nangmanPause(paused: boolean): void {\n    const room = this.state.room;\n    if (!room || !this.state.connected || !this.socket.connected || !hasActiveRound(room)) return;\n    this.socket.emit(\"round:pause\", { roomCode: room.code, paused });\n  }\n\n  async nangmanReplay(): Promise<void> {\n    const room = this.state.room;\n    if (!room?.selectedGameId || !room.currentRound || !this.state.connected || !this.socket.connected) return;\n    const gameId = room.selectedGameId;\n    await new Promise<void>((resolve) => {\n      this.socket.timeout(8000).emit(\"round:abort\", { roomCode: room.code }, (error, result) => {\n        if (error || !result?.ok) { this.updateState({error: error ? \"경기 중단 응답 시간 초과\" : result?.error ?? \"경기 중단 실패\"}); resolve(); return; }\n        if (result.data.room.selectedGameId !== gameId) { resolve(); return; }\n        this.updateState({room:result.data.room,game:null,sceneOverride:null,preferredLobbyScreen:\"catalog\",error:null});\n        resolve();\n      });\n    });\n  }\n\n  startRound(): void {");
patch("apps/host/src/main.ts",'import { bootstrapHostApp }', 'import { bootstrapNangmanRemote } from "./app/nangmanRemote.js";\nimport { bootstrapHostApp }');
patch("apps/host/src/main.ts",'    bootstrapHostApp(roomCode);','    if (hostedBuild && roomCode && /^[A-Z0-9]{4}$/.test(roomCode) && new URLSearchParams(location.search).get("remote") === "1") bootstrapNangmanRemote(roomCode);\n    else bootstrapHostApp(roomCode);');
patch(bootstrap,'import { mountNangmanCues }','import { mountNangmanRemote } from "./nangmanRemote.js";\nimport { mountNangmanCues }');
patch(bootstrap,'  mountHostShell(hostClient);','  mountHostShell(hostClient);\n  mountNangmanRemote(hostClient);');
