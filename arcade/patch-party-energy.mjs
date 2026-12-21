// Reuse the pinned Web Audio engine, its volume controls and autoplay unlock.
// Original note patterns, no external copyrighted audio, no extra network traffic.
import {readFileSync,writeFileSync} from "node:fs";
function patch(p,a,b){let s=readFileSync(p,"utf8");if(s.split(a).length!==2)throw Error("Party energy anchor: "+p+" "+a.slice(0,100));writeFileSync(p,s.replace(a,b))}
const music="apps/host/src/app/backgroundMusic.ts";
patch(music,'const manifestProfiles = new Map<string, MusicProfile>();',[
'const manifestProfiles = new Map<string, MusicProfile>();',
'// Fixed shared profiles bound the browser audio-buffer cache to a finite set of short loops.',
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
'  "na-kart": partyProfile({...musicTemplates.chase,leadWave:"sawtooth",bassWave:"triangle",drumGain:.19,lowpassHz:2300}, 164, 43, .18, [0,7,12,15,12,7,10,7,0,7,12,15,17,15,12,7], [0,0,3,7,0,5,7,0], fourOnFloor, backbeat),',
'  "na-hockey": partyProfile({...musicTemplates.sports,leadWave:"triangle",bassWave:"square",drumGain:.15}, 136, 50, .17, [0,null,7,12,null,7,10,null,5,null,9,12,null,9,7,null], [0,5,0,7,0,5,7,0], groove, backbeat),',
'  "na-trails": partyProfile({...musicTemplates.battle,leadWave:"sine",bassWave:"sawtooth",lowpassHz:1900}, 148, 45, .19, [0,7,null,10,12,null,10,7,0,3,7,null,12,15,null,10], [0,3,0,5,0,7,5,3], fourOnFloor, backbeat),',
'  "na-drawing": partyProfile({...musicTemplates.gentle,leadWave:"sine",bassWave:"triangle",drumGain:.075}, 104, 55, .15, [0,null,4,null,7,null,9,null,7,null,4,null,2,null,0,null], [0,5,0,7,0,5,9,7], [1,0,0,0,0,0,0,0,.5,0,0,0,0,0,0,0], backbeat),',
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
'  if (id === "drift-racer") return "na-kart";',
'  if (id === "air-hockey") return "na-hockey";',
'  if (id === "light-trails") return "na-trails";',
'  if (id === "zeichnen-und-erraten") return "na-drawing";',
'  // A shared TV speaker can trigger microphone-controlled Fire. Keep its live play silent.',
'  if (id === "nangman-fire") return "na-silent";',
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
writeFileSync("apps/host/src/app/nangmanRemote.ts","import { hasActiveRound } from \"@open-party-lab/protocol\";\nimport { resolveGameMinPlayers } from \"@open-party-lab/game-core\";\nimport { HostSocketClient, type HostAppState } from \"./hostSocketClient.js\";\nimport { requiresReadyAutoStart } from \"./roundStartPolicy.js\";\n\nexport function mountNangmanRemote(client: HostSocketClient, standalone=false): void {\n  const panel=document.createElement(\"section\");\n  panel.id=\"na-remote\";\n  panel.className=standalone?\"na-remote-page\":\"na-remote-dock\";\n  const style=document.createElement(\"style\");\n  style.textContent=`\n    #na-remote{font:600 15px system-ui;color:#fff5dc;box-sizing:border-box;background:#142d24;border:1px solid #829984;border-radius:14px;padding:12px}\n    #na-remote.na-remote-page{max-width:620px;margin:18px auto;padding:20px;min-height:0}\n    body.na-remote-body{background:#0e211b;overflow:auto;height:auto;min-height:100%}\n    #na-remote.na-remote-dock{position:fixed;bottom:12px;left:12px;z-index:10000;max-width:min(380px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;box-shadow:0 4px 20px #0006}\n    #na-remote summary{cursor:pointer;color:#f5ce81;font-weight:800;padding:5px}\n    #na-remote button,#na-remote select,#na-remote a{font:700 15px system-ui;box-sizing:border-box;min-height:44px;border-radius:8px;padding:10px;color:#fff5dc;background:#294b3c;border:1px solid #829984}\n    #na-remote button:disabled,#na-remote select:disabled{opacity:.46;cursor:default}\n    #na-remote button:enabled{cursor:pointer}\n    #na-remote button[data-op=\"start\"]{background:#f5ce81;color:#152c23}\n    #na-remote .na-remote-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}\n    #na-remote select{width:100%;margin:8px 0}\n    #na-remote a{display:block;text-align:center;overflow-wrap:anywhere}\n    #na-remote [hidden]{display:none!important}\n    #na-remote .na-remote-status{line-height:1.6;overflow-wrap:anywhere}\n    #na-remote .na-remote-roster{margin:10px 0;font-size:13px;line-height:1.6;max-height:180px;overflow:auto}\n  `;\n  document.head.append(style);\n  panel.innerHTML='<details><summary>게임 진행자 조작</summary><div class=\"na-remote-status\" role=\"status\"></div><label>게임 선택<select aria-label=\"게임 선택\"></select></label><div class=\"na-remote-actions\"><button data-op=\"start\">게임 시작</button><button data-op=\"pause\">일시정지</button><button data-op=\"again\">다시 하기</button><button data-op=\"menu\">메뉴로 돌아가기</button><button data-op=\"abort\">경기 중단</button><button data-op=\"next\">다음 게임</button></div><div class=\"na-remote-roster\"></div><a class=\"na-remote-link\">휴대폰 관리자 접속</a><a class=\"na-remote-login\" hidden>관리자 로그인</a><p class=\"na-remote-status\">다시 하기는 같은 게임의 준비 단계로 돌아갑니다. 완료된 점수는 유지합니다.</p></details>';\n  if(standalone){document.body.classList.add(\"na-remote-body\");document.querySelector(\"#app\")?.remove();panel.querySelector(\"details\")!.open=true}\n  document.body.append(panel);\n  const status=panel.querySelector<HTMLElement>(\".na-remote-status\")!;\n  const roster=panel.querySelector<HTMLElement>(\".na-remote-roster\")!;\n  const select=panel.querySelector<HTMLSelectElement>(\"select\")!;\n  const link=panel.querySelector<HTMLAnchorElement>(\".na-remote-link\")!;\n  const login=panel.querySelector<HTMLAnchorElement>(\".na-remote-login\")!;\n  const requested=new URLSearchParams(location.search).get(\"room\")??\"\";\n  login.href=\"/nangman-admin?room=\"+encodeURIComponent(requested);\n  link.hidden=standalone;\n  let signature=\"\",pending=false;\n  function render(s:HostAppState){\n    const room=s.room,game=room?.availableGames.find(g=>g.id===room.selectedGameId);\n    const online=s.connected&&!!room,active=hasActiveRound(room),paused=!!room?.pausedBy;\n    status.textContent=(online?\"● 연결됨\":\"○ 연결 대기\")+\" · \"+(room?.code??requested)+\" · \"+(game?.displayName??\"게임 선택\")+\" · \"+(room?.players.length??0)+\"명\"+(paused?\" · 일시정지\":\"\")+(s.error?\" / \"+s.error:\"\");\n    login.hidden=online||!standalone;\n    if(room)link.href=\"/host?room=\"+encodeURIComponent(room.code)+\"&remote=1\";\n    const key=JSON.stringify(room?.availableGames.map(g=>[g.id,g.displayName,g.minPlayers,g.maxPlayers])??[]);\n    if(signature!==key){signature=key;select.replaceChildren(new Option(\"게임을 선택하세요\",\"\"),...(room?.availableGames??[]).map(g=>new Option(g.displayName+\" · \"+g.minPlayers+\"~\"+g.maxPlayers+\"명\",g.id)))}\n    select.value=room?.selectedGameId??\"\";\n    select.disabled=!online||active||pending;\n    roster.textContent=(room?.players??[]).map(p=>p.name+\" \"+p.score+\"점\"+(p.connected?\"\":\" (연결 끊김)\")).join(\" · \");\n    const canStart=!!game&&!!room&&room.players.length>=resolveGameMinPlayers(game,room.selectedGameSettings)&&!requiresReadyAutoStart(game);\n    for(const b of panel.querySelectorAll<HTMLButtonElement>(\"button[data-op]\")){\n      const op=b.dataset.op;\n      b.disabled=!online||pending||(op===\"start\"?active||!canStart:op===\"pause\"||op===\"abort\"?!active:op===\"again\"?!room?.currentRound||!game:op===\"next\"?active||!game||!room?.availableGames.length:op===\"menu\"?!game:false);\n      if(op===\"pause\")b.textContent=paused?\"이어하기\":\"일시정지\";\n    }\n  }\n  function allowed(){return !pending&&client.getState().connected}\n  function command(f:()=>void|Promise<void>){if(!allowed())return;pending=true;render(client.getState());Promise.resolve().then(f).catch(()=>{}).finally(()=>{pending=false;render(client.getState())})}\n  select.addEventListener(\"change\",()=>{const id=select.value;if(id)command(()=>client.selectGame(id))});\n  panel.addEventListener(\"click\",e=>{\n    const b=(e.target as HTMLElement).closest<HTMLButtonElement>(\"button[data-op]\");\n    if(!b||b.disabled||!allowed())return;\n    const s=client.getState(),room=s.room;if(!room)return;\n    const active=hasActiveRound(room),op=b.dataset.op;\n    if((op===\"abort\"||((op===\"menu\"||op===\"again\")&&active))&&!window.confirm(\"현재 경기를 중단할까요? 완료된 점수와 참가자는 유지됩니다.\"))return;\n    command(()=>{\n      if(op===\"start\")client.startRound();\n      if(op===\"pause\")client.nangmanPause(!room.pausedBy);\n      if(op===\"abort\"||op===\"again\")return client.nangmanReplay();\n      if(op===\"menu\")client.returnToGameSelection();\n      if(op===\"next\"){const i=room.availableGames.findIndex(g=>g.id===room.selectedGameId);const next=room.availableGames[(i+1)%room.availableGames.length];if(next)client.selectGame(next.id)}\n    });\n  });\n  client.subscribe(render);\n}\nexport function bootstrapNangmanRemote(code:string):void {\n const client=new HostSocketClient(location.origin,code);\n mountNangmanRemote(client,true);client.connect();\n}\n");
patch("apps/host/src/app/hostSocketClient.ts","  startRound(): void {","  nangmanPause(paused: boolean): void {\n    const room = this.state.room;\n    if (!room || !this.state.connected || !this.socket.connected || !hasActiveRound(room)) return;\n    this.socket.emit(\"round:pause\", { roomCode: room.code, paused });\n  }\n\n  async nangmanReplay(): Promise<void> {\n    const room = this.state.room;\n    if (!room?.selectedGameId || !room.currentRound || !this.state.connected || !this.socket.connected) return;\n    const gameId = room.selectedGameId;\n    await new Promise<void>((resolve) => {\n      this.socket.timeout(8000).emit(\"round:abort\", { roomCode: room.code }, (error, result) => {\n        if (error || !result?.ok) { this.updateState({error: error ? \"경기 중단 응답 시간 초과\" : result?.error ?? \"경기 중단 실패\"}); resolve(); return; }\n        if (result.data.room.selectedGameId !== gameId) { resolve(); return; }\n        this.updateState({room:result.data.room,game:null,sceneOverride:null,preferredLobbyScreen:\"catalog\",error:null});\n        resolve();\n      });\n    });\n  }\n\n  startRound(): void {");
patch("apps/host/src/main.ts",'import { bootstrapHostApp }', 'import { bootstrapNangmanRemote } from "./app/nangmanRemote.js";\nimport { bootstrapHostApp }');
patch("apps/host/src/main.ts",'    bootstrapHostApp(roomCode);','    if (hostedBuild && roomCode && /^[A-Z0-9]{4}$/.test(roomCode) && new URLSearchParams(location.search).get("remote") === "1") bootstrapNangmanRemote(roomCode);\n    else bootstrapHostApp(roomCode);');
patch(bootstrap,'import { mountNangmanCues }','import { mountNangmanRemote } from "./nangmanRemote.js";\nimport { mountNangmanCues }');
patch(bootstrap,'  mountHostShell(hostClient);','  mountHostShell(hostClient);\n  mountNangmanRemote(hostClient);');

// P6: shared tournament UI on the existing host remote; no game engine modification.
writeFileSync("apps/host/src/app/nangmanTournament.ts","import type {HostSocketClient} from \"./hostSocketClient.js\";\ntype Entrant={id:string;name:string};\ntype Match={id:string;players:Entrant[];winner:string|null;bye:boolean;ranking:string[]};\ntype State={revision:number;size:number;game:string;stages:{number:number;matches:Match[]}[];champion:Entrant|null;standings:{player:Entrant;rank:number;stage:number;place:number}[]};\nexport function mountNangmanTournament(parent:HTMLElement,client:HostSocketClient):void{\n const details=document.createElement(\"details\");details.id=\"na-tournament\";\n details.style.cssText=\"margin-top:12px;border-top:1px solid #829984;padding-top:10px\";\n details.innerHTML='<summary>토너먼트 · 2~4인</summary><p style=\"font-size:12px;line-height:1.6\">원본 게임에서 경기한 뒤 진행자가 승자를 확정합니다. 관전자는 기존 게임방에 남습니다. 외부 게임의 자동 연결·결과 수집은 아직 지원하지 않습니다.</p><form><label>경기 이름<input name=\"game\" maxlength=\"80\" required placeholder=\"예: 3D 카트 경주\"></label><label>한 경기 최대 인원<select name=\"size\"><option value=\"2\">2명</option><option value=\"3\">3명</option><option value=\"4\" selected>4명</option></select></label><p data-roster></p><button type=\"submit\">자동 조 편성</button></form><div role=\"status\" data-t-status></div><div data-bracket></div><button type=\"button\" data-reset hidden>토너먼트 초기화</button>';\n parent.append(details);\n const style=document.createElement(\"style\");style.textContent=\"#na-tournament input{box-sizing:border-box;width:100%;min-height:44px;border:1px solid #829984;background:#203b30;color:#fff5dc;border-radius:8px;padding:8px;font:inherit}#na-tournament [data-bracket]{max-height:min(65vh,640px);overflow:auto}#na-tournament article{border:1px solid #82998466;background:linear-gradient(135deg,#294b3c,#1b3329);border-radius:10px;padding:10px;margin:8px 0}#na-tournament article[data-current]{border:2px solid #f5ce81}#na-tournament article button{display:block;width:100%;margin-top:6px;text-align:left}#na-tournament h3{color:#f5ce81;margin:10px 0 4px}#na-tournament [data-champion]{font-size:22px;padding:16px;color:#f5ce81;border:2px solid #f5ce81;text-align:center;border-radius:12px}#na-tournament [data-t-status]{font-size:12px;margin:8px 0;min-height:16px}#na-tournament form label{display:block;margin:8px 0}\";document.head.append(style);\n const form=details.querySelector<HTMLFormElement>(\"form\")!,status=details.querySelector<HTMLElement>(\"[data-t-status]\")!,bracket=details.querySelector<HTMLElement>(\"[data-bracket]\")!,reset=details.querySelector<HTMLButtonElement>(\"[data-reset]\")!,roster=details.querySelector<HTMLElement>(\"[data-roster]\")!;\n let data:State|null=null,roomCode=\"\",busy=false,loaded=false,paintKey=\"\",serial=0;\n let draftKey=\"\",draft:string[]=[];\n function el(tag:string,value:string){const n=document.createElement(tag);n.textContent=value;return n}\n function draw(){\n  const room=client.getState().room;\n  const online=client.getState().connected&&!!room&&room.code===roomCode;\n  roster.textContent=\"접속 참가자 \"+(room?.players.filter(p=>p.connected).length??0)+\"명 · 현재 연결된 참가자로 편성\";\n  form.hidden=!!data&&!data.champion;\n  form.querySelector<HTMLButtonElement>(\"button\")!.disabled=!online||!loaded||busy||(room?.players.filter(p=>p.connected).length??0)<2;\n  reset.hidden=!data;reset.disabled=busy||!online||!loaded;\n  const key=JSON.stringify([data,online,busy,loaded]);\n  if(key===paintKey)return;paintKey=key;bracket.replaceChildren();\n  if(!data)return;\n  bracket.append(el(\"h3\",data.game+\" · 최대 \"+data.size+\"명\"));\n  if(data.champion){const winner=el(\"div\",\"🏆 우승 · \"+data.champion.name);winner.dataset.champion=\"true\";bracket.append(winner);const ranking=el(\"section\",\"\");ranking.dataset.overallRanking=\"true\";ranking.append(el(\"h3\",\"최종 종합 순위\"));for(const item of data.standings){ranking.append(el(\"p\",item.rank+\"위 · \"+item.player.name))}ranking.append(el(\"small\",\"같은 단계·같은 조 순위에서 탈락한 참가자는 공동 순위입니다.\"));bracket.append(ranking)}\n  const latest=data.stages[data.stages.length-1];\n  const current=latest.matches.find(m=>m.winner===null);\n  for(const stage of data.stages){\n   const final=stage.matches.length===1;\n   bracket.append(el(\"h3\",final?\"결승전\":stage.number===1?\"예선\":\"진출 \"+stage.number+\"라운드\"));\n   for(const match of stage.matches){\n    const card=el(\"article\",\"\");card.dataset.matchId=match.id;\n    const active=stage===latest&&match===current&&!data.champion;\n    if(active)card.dataset.current=\"true\";\n    card.append(el(\"strong\",(active?\"▶ 현재 경기 · \":\"\")+match.id+\" · \"+match.players.length+\"명\"+(match.bye?\" · 부전승\":\"\")));\n    if(active&&match.players.length>2){\n     const k=roomCode+\":\"+data.revision+\":\"+match.id;if(draftKey!==k){draftKey=k;draft=[]}\n     card.append(el(\"p\",\"1위부터 차례로 선택하세요 · \"+draft.length+\"/\"+match.players.length));\n     for(const id of draft){const p=match.players.find(x=>x.id===id)!;card.append(el(\"p\",(draft.indexOf(id)+1)+\"위 · \"+p.name))}\n     for(const p of match.players.filter(x=>!draft.includes(x.id))){\n      const b=document.createElement(\"button\");b.type=\"button\";b.dataset.rankPlayer=p.id;b.textContent=(draft.length+1)+\"위 · \"+p.name;b.disabled=busy||!online||!loaded;b.addEventListener(\"click\",()=>{draft.push(p.id);paintKey=\"\";draw()});card.append(b);\n     }\n     const undo=document.createElement(\"button\");undo.type=\"button\";undo.textContent=\"순위 다시 선택\";undo.disabled=busy||!draft.length;undo.addEventListener(\"click\",()=>{draft=[];paintKey=\"\";draw()});card.append(undo);\n     const confirmRank=document.createElement(\"button\");confirmRank.type=\"button\";confirmRank.dataset.confirmRanking=\"true\";confirmRank.textContent=\"순위 확정 · 다음 조 자동 진출\";confirmRank.disabled=busy||!online||!loaded||draft.length!==match.players.length;\n     confirmRank.addEventListener(\"click\",()=>{if(confirm(\"이 경기 순위를 확정할까요?\"))void request({action:\"ranking\",match:match.id,ranking:[...draft]})});card.append(confirmRank);\n    }else for(const p of match.players){\n     if(active){const b=document.createElement(\"button\");b.type=\"button\";b.textContent=p.name+\" · 승자 확정\";b.disabled=busy||!online||!loaded;b.addEventListener(\"click\",()=>{if(confirm(p.name+\" 님을 승자로 확정할까요?\"))void request({action:\"winner\",match:match.id,winner:p.id})});card.append(b)}\n     else {const place=match.ranking.indexOf(p.id);card.append(el(\"p\",(place>=0?(place+1)+\"위 · \":\"\")+p.name+(match.winner===p.id?\" ✓ 진출\":\"\")))}\n    }\n    if(active)card.append(el(\"small\",\"재경기는 결과를 확정하지 않고 원본 게임을 다시 실행하세요.\"));\n    bracket.append(card);\n   }\n  }\n }\n async function request(action?:Record<string,unknown>){\n  if(!roomCode||busy||!client.getState().connected)return;\n  const code=roomCode,id=++serial;busy=true;draw();\n  try{\n   const response=await fetch(\"/nangman-tournament/\"+encodeURIComponent(code),action?{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({...action,revision:data?.revision??0}),cache:\"no-store\"}:{cache:\"no-store\"});\n   const result=await response.json() as {tournament?:State|null;error?:string};\n   if(id!==serial||code!==roomCode)return;\n   if(!response.ok){status.textContent=result.error??\"토너먼트 요청 실패\";if(response.status===409)loaded=false;return}\n   data=result.tournament??null;loaded=true;status.textContent=\"\";\n  }catch{if(id===serial)status.textContent=\"연결을 확인하세요.\"}\n  finally{if(id===serial){busy=false;draw()}}\n }\n client.subscribe(s=>{\n  const code=s.room?.code??\"\";\n  if(code!==roomCode){roomCode=code;serial++;busy=false;data=null;loaded=false;paintKey=\"\";if(details.open&&s.connected)void request()}\n  draw();\n });\n details.addEventListener(\"toggle\",()=>{if(details.open)void request()});\n window.setInterval(()=>{if(details.open&&!document.hidden)void request()},3000);\n form.addEventListener(\"submit\",e=>{\n  e.preventDefault();const room=client.getState().room;if(!room||!loaded)return;\n  const values=new FormData(form);\n  const players=room.players.filter(p=>p.connected).map(p=>({id:p.id,name:p.name}));\n  void request({action:\"create\",size:Number(values.get(\"size\")),game:String(values.get(\"game\")??\"\"),players});\n });\n reset.addEventListener(\"click\",()=>{if(confirm(\"이 토너먼트의 모든 대진과 결과를 초기화할까요?\"))void request({action:\"reset\"})});\n draw();\n}\n");
patch("apps/host/src/app/nangmanRemote.ts",'import { hasActiveRound }','import { mountNangmanTournament } from "./nangmanTournament.js";\nimport { hasActiveRound }');
patch("apps/host/src/app/nangmanRemote.ts",'  client.subscribe(render);','  client.subscribe(render);\n  mountNangmanTournament(panel.querySelector("details")!,client);');

// P7: original external game launcher. Links do not transmit room data or credentials.
const catalogPath="apps/host/src/app/nangmanTournament.ts";
patch(catalogPath,' parent.append(details);',` parent.append(details);
 const external=document.createElement("section");
 external.style.cssText="margin:10px 0;padding:12px;border:1px solid #82998466;border-radius:12px;background:linear-gradient(145deg,#27473b,#142d24)";
 external.innerHTML='<h3 style="margin:0;color:#f5ce81">🏁 원본 게임 · 3D 카트 경주</h3><p style="font-size:13px;line-height:1.5">휴대폰을 기울이거나 터치해 자동차를 조종하세요. 원본 1~4명 · 토너먼트 2~4명.</p><p style="font-size:12px">외부 서비스의 QR로 해당 조만 참가하고, 경기 후 이곳에서 승자를 확정합니다.</p><button type="button" data-external-select>카트 대진 만들기</button><a href="https://tinytrack.paperballoon.games/" target="_blank" rel="noopener noreferrer">원본 게임 열기 ↗</a><small>외부 페이지 · 별도 QR · 결과 수동 입력</small>';
 details.insertBefore(external,details.querySelector("form"));`);
patch(catalogPath,' let data:State|null=null,roomCode="",busy=false,loaded=false,paintKey="",serial=0;',` let data:State|null=null,roomCode="",busy=false,loaded=false,paintKey="",serial=0;
 external.querySelector<HTMLButtonElement>("[data-external-select]")!.addEventListener("click",()=>{
  if(data&&!data.champion)return;
  form.querySelector<HTMLInputElement>('[name="game"]')!.value="3D 카트 경주";
  form.querySelector<HTMLSelectElement>('[name="size"]')!.value="4";
  form.querySelector<HTMLInputElement>('[name="game"]')!.focus();
 });`);
patch(catalogPath,'  form.hidden=!!data&&!data.champion;','  form.hidden=!!data&&!data.champion;\n  external.querySelector<HTMLButtonElement>("[data-external-select]")!.disabled=form.hidden;');

// P8: real motion game links; no new game logic, no external iframe or credentials.
patch(catalogPath,' details.insertBefore(external,details.querySelector("form"));',` details.insertBefore(external,details.querySelector("form"));
 const motion=document.createElement("section");
 motion.style.cssText="margin:10px 0;padding:12px;border:1px solid #82998466;border-radius:12px;background:linear-gradient(145deg,#34455c,#1b293c)";
 motion.innerHTML='<h3 style="margin:0;color:#f5ce81">MOTION · 움직임 게임</h3><p><strong>틸트 아레나</strong><br>기울여 별을 모으고 흔들어서 장애물을 뛰어넘기. 원본 최대 8명 · 행사 2~4명.</p><button type="button" data-motion-game="틸트 아레나" data-size="4">대진 만들기</button><a href="https://tilt-arena.onrender.com/" target="_blank" rel="noopener noreferrer">제작자 데모 열기 ↗</a><small>데모 접속·실기기 검증 전</small><hr><p><strong>Kaleydo World · 3D 스포츠</strong><br>휴대폰을 라켓이나 볼링공처럼 움직여 조작. 원본 최대 4명 · 모드별 인원 확인.</p><button type="button" data-motion-game="Kaleydo 테니스" data-size="2">테니스 대진</button><button type="button" data-motion-game="Kaleydo 볼링" data-size="4">볼링 대진</button><a href="https://kaleydo.world/" target="_blank" rel="noopener noreferrer">원본 게임 열기 ↗</a><small>외부 QR · 결과 수동 입력</small><hr><p><strong>Tidal Garden · 빛의 정원</strong><br>기울이기·흔들기로 빛의 꽃을 함께 피우는 협동 체험 · 전체 참가</p><a href="https://sanand0.github.io/mobile-games/tidel-garden/" target="_blank" rel="noopener noreferrer">협동 체험 열기 ↗</a><small>순위 없는 공동 작품 · 외부 QR</small>';
 details.insertBefore(motion,details.querySelector("form"));`);
patch(catalogPath,'  form.querySelector<HTMLInputElement>(\'[name="game"]\')!.focus();\n });',`  form.querySelector<HTMLInputElement>('[name="game"]')!.focus();
 });
 for(const button of motion.querySelectorAll<HTMLButtonElement>("[data-motion-game]"))button.addEventListener("click",()=>{
  if(data&&!data.champion)return;
  form.querySelector<HTMLInputElement>('[name="game"]')!.value=button.dataset.motionGame??"";
  form.querySelector<HTMLSelectElement>('[name="size"]')!.value=button.dataset.size??"4";
  form.querySelector<HTMLInputElement>('[name="game"]')!.focus();
 });`);
patch(catalogPath,'  external.querySelector<HTMLButtonElement>("[data-external-select]")!.disabled=form.hidden;',`  external.querySelector<HTMLButtonElement>("[data-external-select]")!.disabled=form.hidden;
  for(const button of motion.querySelectorAll<HTMLButtonElement>("[data-motion-game]"))button.disabled=form.hidden;`);

// P9: microphone games are original external pages. Single-player records
// are compared sequentially, never advertised as simultaneous multiplayer.
patch(catalogPath,' details.insertBefore(motion,details.querySelector("form"));',` details.insertBefore(motion,details.querySelector("form"));
 const voice=document.createElement("section");
 voice.style.cssText="margin:10px 0;padding:12px;border:1px solid #82998466;border-radius:12px;background:linear-gradient(145deg,#543b62,#29203d)";
 voice.innerHTML='<h3 style="margin:0;color:#f5ce81">VOICE &amp; WIND · 소리와 입김</h3><p style="font-size:12px;line-height:1.6">마이크 권한 허용 후 한 명씩 플레이. 2~4명은 조별 순차 기록 비교로 진행합니다. 배경음악을 줄이고 같은 기기와 설정을 사용하세요. 무리하게 큰 소리를 내거나 오래 숨을 참지 마세요.</p><p><strong>입김 열기구 · Blown Away</strong><br>입김과 방향 조작으로 공중 장애물 피하기 · 원본 1명 (PC 마우스 권장) · 기록 대결 2~4명</p><button type="button" data-voice-game="입김 열기구" data-size="4">대진 만들기</button><a href="https://f4b1.itch.io/blown-away" target="_blank" rel="noopener noreferrer">원본 게임 열기 ↗</a><small>코드 MIT / 그래픽·음원 비상업 라이선스 · 외부 링크만</small><hr><p><strong>보이스 큐브</strong><br>짧은 소리·박수로 장애물 점프 · 원본 1명 · 기록 대결 2~4명</p><button type="button" data-voice-game="보이스 큐브" data-size="4">대진 만들기</button><a href="https://audio-games.net/games/cube/" target="_blank" rel="noopener noreferrer">원본 게임 열기 ↗</a><hr><p><strong>박수 리듬</strong><br>박자에 맞춰 박수 치고 타이밍 정확도 비교 · 원본 1명 · 기록 대결 2~4명</p><button type="button" data-voice-game="박수 리듬" data-size="4">대진 만들기</button><a href="https://dsiegel.github.io/clapping_game/" target="_blank" rel="noopener noreferrer">원본 게임 열기 ↗</a><hr><p><strong>목소리 모험 · Echo Messenger</strong><br>음높이와 길이로 캐릭터 이동·점프 · 원본 1명 · PC 우선 체험</p><a href="https://siyu0209.github.io/echo-messenger/" target="_blank" rel="noopener noreferrer">원본 게임 열기 ↗</a><hr><p><strong>우리들의 합창 · Voice Choir</strong><br>각자의 음을 맞춰 대형 화면에 화음과 빛의 파동 만들기 · 원본 2~300명 · 15명 전원 협동</p><a href="https://sanand0.github.io/mobile-games/voice-choir/" target="_blank" rel="noopener noreferrer">합창 열기 ↗</a><small>외부 QR · 연구 데이터 제공 선택은 끄고 진행</small>';
 details.insertBefore(voice,details.querySelector("form"));`);
patch(catalogPath,' for(const button of motion.querySelectorAll<HTMLButtonElement>("[data-motion-game]"))button.addEventListener("click",()=>{',` for(const button of voice.querySelectorAll<HTMLButtonElement>("[data-voice-game]"))button.addEventListener("click",()=>{
  if(data&&!data.champion)return;
  form.querySelector<HTMLInputElement>('[name="game"]')!.value=button.dataset.voiceGame??"";
  form.querySelector<HTMLSelectElement>('[name="size"]')!.value=button.dataset.size??"4";
  form.querySelector<HTMLInputElement>('[name="game"]')!.focus();
 });
 for(const button of motion.querySelectorAll<HTMLButtonElement>("[data-motion-game]"))button.addEventListener("click",()=>{`);
patch(catalogPath,'  for(const button of motion.querySelectorAll<HTMLButtonElement>("[data-motion-game]"))button.disabled=form.hidden;',`  for(const button of motion.querySelectorAll<HTMLButtonElement>("[data-motion-game]"))button.disabled=form.hidden;
  for(const button of voice.querySelectorAll<HTMLButtonElement>("[data-voice-game]"))button.disabled=form.hidden;`);

// P10: separate large-screen ceremony, shared tournament data and bounded visual/audio effects.
writeFileSync("apps/host/src/app/nangmanCeremony.ts","import {readHostSoundEffectsVolume} from \"./audioVolume.js\";\ntype Person={id:string;name:string};\ntype Match={id:string;players:Person[];winner:string|null;bye:boolean};\ntype Tournament={revision:number;size:number;game:string;stages:{number:number;matches:Match[]}[];champion:Person|null};\nexport function mountCeremony(){\n const overlay=document.createElement(\"section\");\n overlay.id=\"na-ceremony\";overlay.hidden=true;overlay.setAttribute(\"aria-label\",\"토너먼트 관전 및 시상식\");\n const style=document.createElement(\"style\");\n style.textContent=`\n #na-ceremony[hidden]{display:none!important}\n #na-ceremony{position:fixed;inset:0;z-index:20000;overflow:auto;box-sizing:border-box;background:radial-gradient(ellipse at 50% 10%,#354a48,#101c24 65%);color:#fff5dc;font:700 18px system-ui;text-align:center;padding:clamp(18px,4vw,64px)}\n #na-ceremony .na-ceremony-tools{display:flex;justify-content:flex-end;gap:8px;flex-wrap:wrap;position:relative;z-index:3}\n #na-ceremony button{font:700 14px system-ui;min-height:44px;background:#233e37;border:1px solid #d2b879;color:#fff5dc;padding:10px 16px;border-radius:10px;cursor:pointer}\n #na-ceremony .na-ceremony-content{max-width:1150px;margin:clamp(18px,4vh,60px) auto;position:relative;z-index:1}\n #na-ceremony .na-ceremony-kicker{color:#f5ce81;letter-spacing:.22em;font-size:clamp(12px,1.5vw,20px)}\n #na-ceremony h1{font-size:clamp(32px,6vw,86px);line-height:1.1;overflow-wrap:anywhere;margin:12px 0}\n #na-ceremony .na-ceremony-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(210px,100%),1fr));gap:16px;margin:24px auto}\n #na-ceremony article{min-width:0;padding:20px 12px;border:1px solid #c1d2bb55;border-radius:18px;background:linear-gradient(155deg,#3b5d54,#172e32);overflow-wrap:anywhere}\n #na-ceremony article[data-winner]{border:2px solid #f5ce81;background:linear-gradient(155deg,#6d5731,#28332d);box-shadow:0 0 32px #f5ce812a}\n #na-ceremony .na-ceremony-trophy{font-size:clamp(66px,12vw,160px);filter:drop-shadow(0 0 20px #f5ce8155);line-height:1.1}\n #na-ceremony .na-ceremony-name{font-size:clamp(34px,8vw,100px);color:#f5ce81;overflow-wrap:anywhere;margin:12px auto;text-shadow:0 4px 0 #3e3020}\n #na-ceremony .na-ceremony-sub{font-size:clamp(16px,2vw,26px);color:#cddfce}\n #na-ceremony .na-confetti{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:2}\n #na-ceremony .na-confetti i{position:absolute;top:-24px;left:var(--x);width:var(--w);height:calc(var(--w)*1.7);background:var(--c);border-radius:2px;animation:na-fall var(--d) var(--delay) ease-in forwards}\n @keyframes na-fall{to{transform:translate(var(--dx),110vh) rotate(var(--spin));opacity:.1}}\n @media(prefers-reduced-motion:reduce){#na-ceremony .na-confetti{display:none}}\n `;\n document.head.append(style);\n overlay.innerHTML='<div class=\"na-ceremony-tools\"><button type=\"button\" data-celebrate hidden>축하 효과 다시</button><button type=\"button\" data-close>닫기 · 게임 복귀</button></div><div class=\"na-ceremony-content\"></div><div class=\"na-confetti\" aria-hidden=\"true\"></div>';\n document.body.append(overlay);\n const content=overlay.querySelector<HTMLElement>(\".na-ceremony-content\")!,confetti=overlay.querySelector<HTMLElement>(\".na-confetti\")!,close=overlay.querySelector<HTMLButtonElement>(\"[data-close]\")!,replay=overlay.querySelector<HTMLButtonElement>(\"[data-celebrate]\")!;\n let audio:AudioContext|null=null,previousFocus:HTMLElement|null=null,lastKey=\"\",state:Tournament|null=null,timer=0,celebration=0;\n const voices=new Set<OscillatorNode>();\n function stop(){celebration++;for(const v of voices){try{v.stop()}catch{}}voices.clear();clearTimeout(timer);confetti.replaceChildren()}\n function unlock(){if(document.body.classList.contains(\"na-remote-body\"))return;try{audio??=new AudioContext();if(audio.state===\"suspended\")void audio.resume().catch(()=>{})}catch{}}\n function fanfare(){\n  if(!audio||audio.state!==\"running\"||readHostSoundEffectsVolume()===0||document.hidden)return;\n  const now=audio.currentTime+.025;\n  const chords=[[0,[48,60,64,67]],[.24,[53,65,69,72]],[.48,[55,62,67,71]],[.78,[48,60,64,67,72,76]] ] as const;\n  for(const [at,notes] of chords)for(const midi of notes){\n   const osc=audio.createOscillator(),gain=audio.createGain(),t=now+at,d=at>.7?.72:.22;\n   osc.type=\"triangle\";osc.frequency.value=440*2**((midi-69)/12);\n   gain.gain.setValueAtTime(.0001,t);gain.gain.linearRampToValueAtTime(.038,t+.025);gain.gain.exponentialRampToValueAtTime(.0001,t+d);\n   osc.connect(gain);gain.connect(audio.destination);voices.add(osc);\n   osc.onended=()=>{voices.delete(osc);osc.disconnect();gain.disconnect()};osc.start(t);osc.stop(t+d+.02);\n  }\n }\n function celebrate(){\n  stop();if(document.hidden)return;\n  if(!matchMedia(\"(prefers-reduced-motion: reduce)\").matches){\n   const palette=[\"#f5ce81\",\"#79d6bc\",\"#ec8f90\",\"#91b6ed\",\"#fff5dc\"];\n   for(let i=0;i<56;i++){const n=document.createElement(\"i\");n.style.setProperty(\"--x\",((i*37)%100)+\"%\");n.style.setProperty(\"--w\",(6+i%7)+\"px\");n.style.setProperty(\"--c\",palette[i%palette.length]);n.style.setProperty(\"--d\",(2.4+(i%7)*.18)+\"s\");n.style.setProperty(\"--delay\",(i%11)*.055+\"s\");n.style.setProperty(\"--dx\",((i%2?1:-1)*(25+i%6*12))+\"px\");n.style.setProperty(\"--spin\",(i%2?720:-720)+\"deg\");confetti.append(n)}\n   timer=window.setTimeout(()=>confetti.replaceChildren(),4500);\n  }\n  const token=celebration;\n  if(audio?.state===\"suspended\")void audio.resume().then(()=>{if(token===celebration&&!overlay.hidden&&!document.hidden)fanfare()}).catch(()=>{});\n  else fanfare();\n }\n function el(tag:string,txt:string,cls=\"\"){const n=document.createElement(tag);n.textContent=txt;n.className=cls;return n}\n function render(next:Tournament|null){\n  state=next;\n  if(overlay.hidden)return;\n  const key=JSON.stringify(next);\n  if(key===lastKey)return;lastKey=key;content.replaceChildren();\n  replay.hidden=!next?.champion;\n  if(!next?.champion)stop();\n  if(!next){content.append(el(\"h1\",\"토너먼트 준비 중\"));return}\n  const latest=next.stages[next.stages.length-1],current=latest.matches.find(m=>!m.winner);\n  const done=next.stages.reduce((n,s)=>n+s.matches.filter(m=>!!m.winner).length,0);\n  const total=next.stages.reduce((n,s)=>n+s.matches.length,0);\n  content.append(el(\"p\",\"NANGMAN ARCADE  /  \"+next.game,\"na-ceremony-kicker\"));\n  if(next.champion){\n   content.append(el(\"div\",\"🏆\",\"na-ceremony-trophy\"),el(\"p\",\"CHAMPION · 최종 우승\",\"na-ceremony-kicker\"),el(\"div\",next.champion.name,\"na-ceremony-name\"),el(\"p\",\"축하합니다!\",\"na-ceremony-sub\"));\n   const grid=el(\"div\",\"\",\"na-ceremony-grid\");\n   for(const p of latest.matches.flatMap(m=>m.players)){const card=el(\"article\",p.name+(p.id===next.champion.id?\" · 우승\":\" · 결승 진출\"));if(p.id===next.champion.id)card.dataset.winner=\"true\";grid.append(card)}content.append(grid);celebrate();return;\n  }\n  content.append(el(\"h1\",latest.matches.length===1?\"FINAL · 결승전\":latest.number===1?\"QUALIFIER · 예선\":\"ROUND \"+latest.number+\" · 진출전\"),el(\"p\",\"완료 \"+done+\" / \"+total+\"경기 · 현재 대진 \"+(current?.id??\"준비\"),\"na-ceremony-sub\"));\n  const grid=el(\"div\",\"\",\"na-ceremony-grid\");\n  for(const m of latest.matches){\n   const card=el(\"article\",\"\");if(m===current)card.dataset.winner=\"true\";\n   card.append(el(\"h3\",(m===current?\"▶ 현재 경기\":m.winner?\"✓ 경기 완료\":\"대기\")+\" · \"+m.id));\n   for(const p of m.players)card.append(el(\"p\",p.name+(m.winner===p.id?\" ✓ 진출\":\"\")));\n   grid.append(card);\n  }content.append(grid);\n }\n function hide(){overlay.hidden=true;stop();previousFocus?.focus();previousFocus=null}\n close.addEventListener(\"click\",hide);replay.addEventListener(\"click\",()=>{unlock();celebrate()});\n document.addEventListener(\"keydown\",e=>{if(!overlay.hidden&&e.key===\"Escape\"){e.preventDefault();hide()}});\n document.addEventListener(\"visibilitychange\",()=>{if(document.hidden)stop()});\n return {show(){if(!overlay.hidden)return;previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;unlock();overlay.hidden=false;lastKey=\"\";render(state);close.focus()},render,isOpen:()=>!overlay.hidden};\n}\n");
patch(catalogPath,'import type {HostSocketClient}','import {mountCeremony} from "./nangmanCeremony.js";\nimport type {HostSocketClient}');
patch(catalogPath,' parent.append(details);',' parent.append(details);');
patch(catalogPath,' let data:State|null=null,roomCode="",busy=false,loaded=false,paintKey="",serial=0;',` const ceremony=mountCeremony();
 const showCeremony=document.createElement("button");showCeremony.type="button";showCeremony.textContent="대형 화면 · 결승전 / 시상식";showCeremony.dataset.showCeremony="true";showCeremony.hidden=true;
 details.insertBefore(showCeremony,bracket);showCeremony.addEventListener("click",()=>ceremony.show());
 let data:State|null=null,roomCode="",busy=false,loaded=false,paintKey="",serial=0;`);
patch(catalogPath,'  const key=JSON.stringify([data,online,busy,loaded]);',`  showCeremony.hidden=!data;showCeremony.disabled=!online||!loaded;
  ceremony.render(online?data:null);
  const key=JSON.stringify([data,online,busy,loaded]);`);
patch(catalogPath,'if(details.open&&!document.hidden)void request()','if((details.open||ceremony.isOpen())&&!document.hidden)void request()');

// P13: final rankings on TV. External engines still report results via the administrator.
patch("apps/host/src/app/nangmanCeremony.ts",'winner:string|null;bye:boolean};','winner:string|null;bye:boolean;ranking:string[]};');
patch("apps/host/src/app/nangmanCeremony.ts",'champion:Person|null};','champion:Person|null;standings:{player:Person;rank:number;stage:number;place:number}[]};');
patch("apps/host/src/app/nangmanCeremony.ts",'content.append(grid);celebrate();return;',`content.append(grid);const ranks=el("div","","na-ceremony-grid");ranks.dataset.overallRanking="true";for(const row of next.standings){const card=el("article",row.rank+"위 · "+row.player.name);if(row.rank===1)card.dataset.winner="true";ranks.append(card)}content.append(el("h2","종합 순위"),ranks,el("p","같은 단계·같은 조 순위는 공동 순위","na-ceremony-sub"));celebrate();return;`);

 // P13: support dense 10–15-person ladder displays without changing race rules.
 // The capacity patch already supplies fifteen distinct lane colors.
 const tapHost="local-games/tap-race/src/host/index.ts";
 patch(tapHost,'      ids = racers.map(({ id }) => id);','      ids = racers.map(({ id }) => id);\n      view.dataset.laneCount=String(ids.length);\n      view.dataset.dense=String(ids.length>=9);');
 patch(tapHost,'        const name = element("strong", "");','        const name = element("strong", "");\n        label.setAttribute("data-lane-index",String(index+1));');
 patch(tapHost,'      setText(lane.name, names.get(id) ?? id);','      setText(lane.name, names.get(id) ?? id);\n      lane.label.title=(names.get(id)??id)+" · "+count+" / "+target;');
 const tapStyle="local-games/tap-race/src/host/hostStyle.ts";
 patch(tapStyle,'@media (prefers-reduced-motion: reduce) { .tr-fallback-racer { transition: none; } }',`@media (prefers-reduced-motion: reduce) { .tr-fallback-racer { transition: none; } }
 .tr-stage[data-dense="true"] .tr-label{width:calc(100% - 4px);max-width:calc(100% - 4px);flex-wrap:wrap;gap:3px;padding:4px 2px;font-size:clamp(9px,1vw,17px);border-radius:7px}
 .tr-stage[data-dense="true"] .tr-label strong{max-width:calc(100% - 12px);min-width:0}
 .tr-stage[data-dense="true"] .tr-count{width:100%;text-align:center;font-size:clamp(9px,.9vw,15px)}
 .tr-stage[data-dense="true"] .tr-label::before{width:7px;height:7px}
 .tr-stage[data-dense="true"] .tr-heading h1{font-size:clamp(30px,4.5vw,75px)}
 .tr-stage[data-dense="true"] .tr-fallback-racer{max-width:90%}
 `);
 
// P20: a separate ducking gain preserves the administrator's music volume setting.
patch(music,'  private masterGain: GainNode | null = null;',`  private masterGain: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private duckUntil = 0;
  private duckTimer = 0;
  private readonly duckHandler = (event: Event) => {
    const duration = (event as CustomEvent<number>).detail;
    if(!this.duckGain||!this.audioContext||document.hidden||!Number.isFinite(duration)||duration<=0)return;
    this.duckUntil=Math.max(this.duckUntil,performance.now()+Math.min(1800,duration));
    const now=this.audioContext.currentTime;
    this.duckGain.gain.cancelScheduledValues(now);
    this.duckGain.gain.setTargetAtTime(.38,now,.025);
    window.clearTimeout(this.duckTimer);
    const restore=()=>{
      const remaining=this.duckUntil-performance.now();
      if(remaining>0){this.duckTimer=window.setTimeout(restore,remaining);return}
      if(this.duckGain&&this.audioContext)this.duckGain.gain.setTargetAtTime(1,this.audioContext.currentTime,.12);
    };
    this.duckTimer=window.setTimeout(restore,Math.max(0,this.duckUntil-performance.now()));
  };`);
patch(music,'    document.addEventListener("visibilitychange", this.visibilityHandler);','    document.addEventListener("visibilitychange", this.visibilityHandler);\n    window.addEventListener("nangman-music-duck",this.duckHandler);');
patch(music,'    document.removeEventListener("visibilitychange", this.visibilityHandler);','    document.removeEventListener("visibilitychange", this.visibilityHandler);\n    window.removeEventListener("nangman-music-duck",this.duckHandler);\n    window.clearTimeout(this.duckTimer);');
patch(music,'    this.masterGain.connect(this.audioContext.destination);','    this.duckGain=this.audioContext.createGain();\n    this.duckGain.gain.value=1;\n    this.masterGain.connect(this.duckGain);\n    this.duckGain.connect(this.audioContext.destination);');
patch(music,'    this.masterGain?.disconnect();','    this.masterGain?.disconnect();\n    this.duckGain?.disconnect();\n    this.duckGain=null;');

// P26: optional local TV theme; no shared game rules or network load.
writeFileSync("apps/host/src/app/nangmanChristmas.ts","import type {HostSocketClient} from \"./hostSocketClient.js\";\nconst key=\"nangman.host.christmas\";\nexport function christmasEnabled():boolean{\n try{return localStorage.getItem(key)===\"1\"}catch{return false}\n}\nexport function mountNangmanChristmas(client:HostSocketClient){\n const shell=document.querySelector<HTMLElement>(\".opl-shell\");\n const button=shell?.querySelector<HTMLButtonElement>(\"[data-na-christmas]\");\n if(!shell||!button)return;\n let enabled=christmasEnabled();\n const snow=document.createElement(\"div\");snow.className=\"na-christmas-snow\";snow.setAttribute(\"aria-hidden\",\"true\");snow.hidden=true;\n for(let i=0;i<24;i++){\n  const flake=document.createElement(\"i\");\n  flake.style.setProperty(\"--x\",((i*37+11)%100)+\"%\");\n  flake.style.setProperty(\"--s\",(2+i%4)+\"px\");\n  flake.style.setProperty(\"--d\",(9+i%7)+\"s\");\n  flake.style.setProperty(\"--delay\",(-i*.73)+\"s\");snow.append(flake);\n }\n shell.append(snow);\n const sign=document.createElement(\"span\");sign.className=\"na-christmas-sign\";sign.textContent=\"MERRY CHRISTMAS · 낭만오락실\";sign.hidden=true;button.after(sign);\n function sync(){\n  const room=client.getState().room;\n  document.documentElement.dataset.naChristmas=enabled?\"on\":\"off\";\n  button!.setAttribute(\"aria-pressed\",String(enabled));\n  button!.textContent=enabled?\"🎄 크리스마스 ON\":\"🎄 크리스마스\";\n  sign.hidden=!enabled;\n  snow.hidden=!enabled||!room||!!room.selectedGameId||document.hidden;\n }\n button.addEventListener(\"click\",()=>{\n  enabled=!enabled;try{localStorage.setItem(key,enabled?\"1\":\"0\")}catch{}\n  sync();window.dispatchEvent(new Event(\"nangman-christmas-change\"));\n });\n client.subscribe(sync);document.addEventListener(\"visibilitychange\",sync);sync();\n}\n");
patch(shell,'<span class="opl-dock-spacer"></span>','<button type="button" class="na-christmas-toggle" data-na-christmas aria-pressed="false">🎄 크리스마스</button><span class="opl-dock-spacer"></span>');
patch(bootstrap,'import { mountNangmanCues }','import { mountNangmanChristmas } from "./nangmanChristmas.js";\nimport { mountNangmanCues }');
patch(bootstrap,'  mountHostShell(hostClient);','  mountHostShell(hostClient);\n  mountNangmanChristmas(hostClient);');
patch(music,'import { chordVoicing,','import { christmasEnabled } from "./nangmanChristmas.js";\nimport { chordVoicing,');
patch(music,'  "na-silent": {...createProfile',`  "na-xmas-lobby": partyProfile({...musicTemplates.gentle,leadWave:"sine",bassWave:"triangle",padWave:"sine",drumGain:.09}, 108, 55, .17, [0,null,4,7,null,12,9,null,7,null,4,7,9,null,7,null, 0,4,7,12,11,null,9,7,5,null,7,9,7,4,2,null], [0,5,0,7,0,5,9,7], groove, backbeat),
  "na-xmas-result": partyProfile({...musicTemplates.sports,leadWave:"triangle",bassWave:"sine",drumGain:.13}, 126, 55, .18, [0,4,7,12,null,9,12,null,7,9,12,16,null,12,7,null], [0,5,0,7,0,5,7,0], groove, backbeat),
  "na-silent": {...createProfile`);
patch(music,'function resolveDesiredTrackId(state: HostAppState): string {','function resolveDesiredTrackId(state: HostAppState, festive=false): string {');
patch(music,'    return LOBBY_TRACK_ID;','    return festive ? "na-xmas-lobby" : LOBBY_TRACK_ID;');
patch(music,'return "na-result";','return festive ? "na-xmas-result" : "na-result";');
patch(music,'if (phase !== "playing") return "na-ready";','if (phase !== "playing") return festive ? "na-xmas-lobby" : "na-ready";');
patch(music,'this.desiredTrackId = resolveDesiredTrackId(client.getState());','this.desiredTrackId = resolveDesiredTrackId(client.getState(),christmasEnabled());');
patch(music,'this.desiredTrackId = resolveDesiredTrackId(state);','this.desiredTrackId = resolveDesiredTrackId(state,christmasEnabled());');
patch(music,'  private duckTimer = 0;',`  private duckTimer = 0;
  private readonly festiveHandler=()=>{this.desiredTrackId=resolveDesiredTrackId(this.client.getState(),christmasEnabled());void this.syncTrack()};`);
patch(music,'window.addEventListener("nangman-music-duck",this.duckHandler);','window.addEventListener("nangman-music-duck",this.duckHandler);\n    window.addEventListener("nangman-christmas-change",this.festiveHandler);');
patch(music,'window.removeEventListener("nangman-music-duck",this.duckHandler);','window.removeEventListener("nangman-music-duck",this.duckHandler);\n    window.removeEventListener("nangman-christmas-change",this.festiveHandler);');

// P27: event-wide awards and export, separate from individual tournament ceremony.
writeFileSync("apps/host/src/app/nangmanEventResults.ts","import type {HostSocketClient} from \"./hostSocketClient.js\";\ntype Row={id:string;name:string;rank:number;gold:number;silver:number;bronze:number;points:number;rounds:number;tournaments:number};\ntype Result={version:number;roomCode:string;exportedAt:number;omitted:number;records:{id:string;kind:string;game:string;completedAt:number;rows:{id:string;name:string;rank:number;points?:number}[]}[];standings:Row[]};\nexport function mountEventResults(parent:HTMLElement,client:HostSocketClient){\n const open=document.createElement(\"button\");open.type=\"button\";open.dataset.eventResults=\"true\";open.textContent=\"종합 시상식 · 결과 저장\";\n parent.append(open);\n const dialog=document.createElement(\"dialog\");dialog.className=\"na-event-results\";dialog.setAttribute(\"aria-label\",\"종합 시상식 및 결과 저장\");\n dialog.innerHTML='<header><div><p>NANGMAN ARCADE · FINAL AWARDS</p><h1>낭만오락실 종합 시상식</h1></div><button type=\"button\" data-event-close>닫기</button></header><p data-event-status role=\"status\"></p><div class=\"na-event-podium\"></div><p class=\"na-event-rule\">금·은·동은 완료된 토너먼트 최종 순위 기준, 일반 게임은 확정된 경기 점수 합산. 금 → 은 → 동 → 점수 순으로 정렬하며 모두 같으면 공동 순위입니다.</p><div class=\"na-event-table\"><table><thead><tr><th>순위</th><th>참가자</th><th>금</th><th>은</th><th>동</th><th>점수</th></tr></thead><tbody></tbody></table></div><p data-event-count></p><footer><button type=\"button\" data-event-refresh>새로고침</button><button type=\"button\" data-event-json disabled>전체 기록 JSON 저장</button><button type=\"button\" data-event-csv disabled>종합 순위 CSV 저장</button></footer><p class=\"na-event-rule\">서버 재시작 전 저장하세요. 기록은 서버 메모리에 보관되며 영구 저장되지 않습니다.</p>';\n document.body.append(dialog);\n const style=document.createElement(\"style\");style.textContent=`\n .na-event-results{box-sizing:border-box;width:min(1120px,94vw);max-height:91dvh;overflow:auto;background:#17372c;color:#fff5dc;border:1px solid #d0ac6a;border-radius:22px;padding:clamp(16px,3vw,38px);font:600 15px system-ui;box-shadow:0 12px 60px #0009}\n .na-event-results::backdrop{background:#061711dd}\n .na-event-results header,.na-event-results footer{display:flex;gap:12px;justify-content:space-between;align-items:center;flex-wrap:wrap}\n .na-event-results h1{font-size:clamp(24px,4vw,46px);margin:6px 0;color:#ffe0a0}\n .na-event-results header p{font-size:11px;letter-spacing:.12em;color:#e1c785;margin:0}\n .na-event-results button{min-height:44px;background:#2c5141;border:1px solid #c3ab76;border-radius:9px;color:#fff5dc;padding:10px 15px;font:700 14px system-ui;cursor:pointer}\n .na-event-results button:disabled{opacity:.4;cursor:default}\n .na-event-podium{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:12px}\n .na-event-podium article{background:#244b3c;border:1px solid #d1ad65;border-radius:14px;padding:18px;text-align:center;overflow-wrap:anywhere}\n .na-event-podium article[data-rank=\"1\"]{background:linear-gradient(145deg,#75572d,#30472f);border:2px solid #f8d88e}\n .na-event-podium article strong{display:block;font-size:clamp(18px,3vw,32px);margin:8px 0}\n .na-event-table{overflow:auto}.na-event-results table{border-collapse:collapse;width:100%;text-align:center}\n .na-event-results td,.na-event-results th{padding:10px 8px;border-bottom:1px solid #ffffff24;overflow-wrap:anywhere}\n .na-event-results th{color:#f0d493}.na-event-results td:nth-child(2){text-align:left}\n .na-event-rule{font-size:12px;color:#c9dacd;line-height:1.6}\n html[data-na-christmas=on] .na-event-results{background:linear-gradient(145deg,#653e3b,#18392c 58%)}\n `;document.head.append(style);\n const get=<T extends HTMLElement>(s:string)=>dialog.querySelector<T>(s)!;\n const status=get(\"[data-event-status]\"),podium=get(\".na-event-podium\"),body=get(\"tbody\"),count=get(\"[data-event-count]\");\n const json=get<HTMLButtonElement>(\"[data-event-json]\"),csv=get<HTMLButtonElement>(\"[data-event-csv]\");\n let data:Result|null=null,serial=0;\n function el(tag:string,text:string){const n=document.createElement(tag);n.textContent=text;return n}\n function render(result:Result|null){\n  data=result;podium.replaceChildren();body.replaceChildren();\n  json.disabled=csv.disabled=!result||!result.records.length;\n  if(!result){count.textContent=\"\";return}\n  for(const row of result.standings){\n   if(row.rank<=3){const card=el(\"article\",\"\");card.dataset.rank=String(row.rank);card.append(el(\"div\",row.rank+\"위\"),el(\"strong\",row.name),el(\"div\",\"금 \"+row.gold+\" · 은 \"+row.silver+\" · 동 \"+row.bronze+\" · \"+row.points+\"점\"));podium.append(card)}\n   const tr=el(\"tr\",\"\");for(const value of [row.rank,row.name,row.gold,row.silver,row.bronze,row.points])tr.append(el(\"td\",String(value)));body.append(tr);\n  }\n  count.textContent=\"일반 경기 \"+result.records.filter(r=>r.kind===\"round\").length+\"회 · 토너먼트 \"+result.records.filter(r=>r.kind===\"tournament\").length+\"회\"+(result.omitted?\" · 보관 한도 초과 \"+result.omitted+\"건 누락\":\"\");\n }\n async function refresh(){\n  const code=client.getState().room?.code,id=++serial;\n  render(null);if(!code){status.textContent=\"게임방에 먼저 접속하세요.\";return}\n  status.textContent=\"결과 불러오는 중…\";\n  try{const response=await fetch(\"/nangman-tournament/\"+encodeURIComponent(code)+\"?results=1\",{cache:\"no-store\"});\n   if(!response.ok)throw Error(\"결과 조회 실패\");\n   const value=await response.json() as {results:Result};\n   if(id!==serial||client.getState().room?.code!==code||!dialog.open)return;\n   render(value.results);status.textContent=value.results.records.length?\"확정된 경기 결과\":\"아직 확정된 경기 결과가 없습니다.\";\n  }catch{if(id===serial)status.textContent=\"연결 또는 관리자 로그인을 확인하세요.\"}\n }\n function download(text:string,mime:string,extension:string){\n  if(!data)return;const url=URL.createObjectURL(new Blob([text],{type:mime})),a=document.createElement(\"a\");\n  a.href=url;a.download=\"nangman-\"+data.roomCode+\"-\"+new Date(data.exportedAt).toISOString().replace(/[:.]/g,\"-\")+\".\"+extension;\n  document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);\n }\n const cell=(v:string|number)=>{let s=String(v);if(typeof v===\"string\"&&/^[\\s]*[=+@-]/.test(s))s=\"'\"+s;return '\"'+s.replaceAll('\"','\"\"')+'\"'};\n json.addEventListener(\"click\",()=>{if(data)download(JSON.stringify(data,null,2),\"application/json;charset=utf-8\",\"json\")});\n csv.addEventListener(\"click\",()=>{if(data)download(\"\\uFEFF\"+[[\"순위\",\"참가자\",\"금\",\"은\",\"동\",\"점수\",\"일반 경기\",\"토너먼트\"].map(cell).join(\",\"),...data.standings.map(r=>[r.rank,r.name,r.gold,r.silver,r.bronze,r.points,r.rounds,r.tournaments].map(cell).join(\",\"))].join(\"\\r\\n\"),\"text/csv;charset=utf-8\",\"csv\")});\n open.addEventListener(\"click\",()=>{if(!dialog.open){dialog.showModal();void refresh()}});\n get(\"[data-event-close]\").addEventListener(\"click\",()=>dialog.close());\n get(\"[data-event-refresh]\").addEventListener(\"click\",()=>void refresh());\n dialog.addEventListener(\"close\",()=>{serial++;render(null)});\n client.subscribe(s=>{open.disabled=!s.connected||!s.room;if(dialog.open&&data&&s.room?.code!==data.roomCode)dialog.close()});\n}\n");
patch(catalogPath,'import type {HostSocketClient}','import {mountEventResults} from "./nangmanEventResults.js";\nimport type {HostSocketClient}');
patch(catalogPath,' parent.append(details);',' parent.append(details);\n mountEventResults(details,client);');

// P29: dense race graphics budget and an operator-controlled smooth view.
// Both renderers use the same server-authoritative progress and identical labels.
const raceStage="local-games/tap-race/src/host/RaceStage.ts";
patch(raceStage,'  private live = false;',`  private live = false;
  private smooth = false;
  private dense = false;
  private width = 0;
  private height = 0;
  setSmooth(enabled:boolean):void {
    this.smooth=enabled;
    if(enabled){
      cancelAnimationFrame(this.frameId);this.frameId=0;this.lastFrame=0;
      this.root.dataset.renderer="fallback";
    }else this.requestFrame();
  }
  private applyRenderBudget():void {
    const ratio=Math.min(window.devicePixelRatio||1,this.dense ? .85 : 1.5);
    // Dense courses contain many animated meshes. Limit framebuffer area and omit dynamic shadow passes.
    const pixelBudget=this.dense?1280*720:2560*1440;
    const scale=Math.min(ratio,Math.sqrt(pixelBudget/Math.max(1,this.width*this.height)));
    this.renderer.setPixelRatio(scale);
    this.renderer.shadowMap.enabled=!this.dense;
    this.root.dataset.quality=this.dense?"balanced":"full";
    if(this.width&&this.height)this.renderer.setSize(this.width,this.height,false);
  }`);
patch(raceStage,'    this.renderer.setSize(width, height, false);','    this.width=width;this.height=height;\n    this.applyRenderBudget();');
patch(raceStage,'    if (rosterChanged || !this.course) {','    const dense=racers.length>=9;\n    if(dense!==this.dense){this.dense=dense;this.applyRenderBudget()}\n    if (rosterChanged || !this.course) {');
patch(raceStage,'    if (this.live && !this.frameId && !this.contextLost)','    if (this.live && !this.smooth && !document.hidden && !this.frameId && !this.contextLost)');
patch(raceStage,'    this.frameId = 0;\n    const delta','    this.frameId = 0;\n    if(this.smooth||document.hidden)return;\n    const delta');
patch(raceStage,'    this.motion.addEventListener("change", this.requestFrame);','    this.motion.addEventListener("change", this.requestFrame);\n    document.addEventListener("visibilitychange",this.requestFrame);');
patch(raceStage,'    this.motion.removeEventListener("change", this.requestFrame);','    this.motion.removeEventListener("change", this.requestFrame);\n    document.removeEventListener("visibilitychange",this.requestFrame);');
patch(tapHost,'  const stage = RaceStage.mount(view);',`  const stage = RaceStage.mount(view);
  const graphics=element("button","tr-graphics","3D · 부드러운 화면 전환");
  graphics.type="button";graphics.setAttribute("aria-label","사다리 그래픽 전환");graphics.setAttribute("aria-pressed","false");
  graphics.hidden=!stage;view.append(graphics);
  let smooth=false;
  try{smooth=localStorage.getItem("nangman.race.smooth")==="1"}catch{}
  function applyGraphics(){
    stage?.setSmooth(smooth);
    graphics.textContent=smooth?"2D · 3D로 전환":"3D · 부드러운 화면 전환";
    graphics.setAttribute("aria-pressed",String(smooth));
  }
  graphics.addEventListener("click",()=>{smooth=!smooth;try{localStorage.setItem("nangman.race.smooth",smooth?"1":"0")}catch{}applyGraphics()});
  applyGraphics();`);
patch(tapHost,'    heading.hidden = showResult;','    heading.hidden = showResult;\n    graphics.hidden=showResult||!stage;');
patch(tapStyle,'.tr-stage[data-dense="true"] .tr-fallback-racer{max-width:90%}',`.tr-stage[data-dense="true"] .tr-fallback-racer{max-width:90%}
 .tr-graphics{position:absolute;z-index:5;left:12px;top:12px;max-width:35%;font:800 12px system-ui;padding:9px 13px;border:1px solid #f7e3b5;border-radius:9px;background:#243c36e8;color:#fff3d7;cursor:pointer}
 .tr-graphics[aria-pressed=true]{background:#496a4b}
 .tr-graphics:focus-visible{outline:3px solid #f5ce81;outline-offset:2px}
 .tr-stage[data-renderer="fallback"] .tr-fallback-racer{border-color:#fff6df;box-shadow:0 3px 0 #243b35,0 0 8px var(--tr-color)}
 .tr-stage[data-renderer="fallback"] .tr-fallback-lane{background:repeating-linear-gradient(transparent 0 7%,#f0be79 7% 9%);border-color:#bc8246}
 @media(max-width:700px){.tr-graphics{top:auto;bottom:1px;left:6px;font-size:10px;padding:4px 6px}}
 `);

// P37-UI: one right-side operator drawer; preserve the existing settings engine and mobile remote.
const controls="apps/host/src/app/hostControlsOverlay.ts";
patch(controls,'  let isOpen = readStoredBoolean(openPreferenceKey, false);','  let isOpen = readStoredBoolean(openPreferenceKey, false);');
patch(controls,'  const overlay = document.createElement("aside");','  const overlay = document.createElement("aside");\n  const unified=document.querySelector<HTMLDetailsElement>("#na-remote.na-remote-dock > details");\n  if(unified)isOpen=false;');
patch(controls,'  overlay.insertBefore(card, toggleButton);',`  overlay.insertBefore(card, toggleButton);
  let settingsButton:HTMLButtonElement|undefined;
  if(unified){
    settingsButton=document.createElement("button");settingsButton.type="button";settingsButton.dataset.naSettings="true";settingsButton.textContent="음악 · 효과음 · 화면 설정";
    settingsButton.setAttribute("aria-expanded","false");
    settingsButton.style.cssText="width:100%;margin-top:10px";
    card.dataset.naUnifiedSettings="true";card.style.width="100%";card.style.maxHeight="none";card.style.overflowY="visible";card.style.boxSizing="border-box";
    unified.append(settingsButton,card);
    settingsButton.addEventListener("click",()=>{isOpen=!isOpen;syncView();if(isOpen)card.scrollIntoView({block:"nearest"})});
    unified.addEventListener("toggle",()=>{if(!unified.open){isOpen=false;syncView()}});
  }`);
patch(controls,'    card.style.display = isOpen ? "grid" : "none";','    card.style.display = isOpen ? "grid" : "none";\n    settingsButton?.setAttribute("aria-expanded",String(isOpen));');
patch(controls,'  const handleOpenRequest = (): void => {\n    isOpen = !isOpen;','  const handleOpenRequest = (): void => {\n    if(unified){unified.open=true;isOpen=true;syncView();card.scrollIntoView({block:"nearest"});return}\n    isOpen = !isOpen;');
patch(controls,'  document.body.appendChild(overlay);','  if(!unified)document.body.appendChild(overlay);');
patch(controls,'    overlay.remove();','    overlay.remove();\n    if(unified){settingsButton?.remove();card.remove()}');
patch(controls,'  subtitle.textContent = text.hostControlsSubtitle;','  subtitle.textContent = unified ? "음향 · 화면 · 참가자 관리" : text.hostControlsSubtitle;');
const unifiedRemote="apps/host/src/app/nangmanRemote.ts";
patch(unifiedRemote,'bottom:12px;left:12px;z-index:10000;max-width:min(380px,calc(100% - 24px));max-height:calc(100% - 24px);','bottom:12px;right:12px;left:auto;z-index:10000;width:min(390px,calc(100% - 24px));max-height:min(78dvh,820px);');
patch(unifiedRemote,'<summary>게임 진행자 조작</summary>','<summary>진행자 메뉴 · 설정</summary>');
patch(unifiedRemote,'    #na-remote summary{cursor:pointer','    #na-remote.na-remote-dock:has(>details:not([open])){width:auto;max-width:calc(100% - 24px)}\n    #na-remote summary{cursor:pointer');
// P37-E1: punchy original arcade arrangement, retained finite offline buffers and quiet routes.
patch(music,'const raceGames = new Set(',`// Eight bars, distinct opening, response, build and final fill. No extra cached tracks.
const arcadeBass=[0,null,0,7,0,null,7,null,0,null,0,7,0,7,null,7];
const arcadeHats=[.18,.08,.48,.12,.2,.1,.55,.18,.19,.08,.5,.12,.2,.18,.65,.23];
for(const [id,bpm] of Object.entries({lobby:132,"na-ready":144,"na-race":166,"na-action":152,"na-puzzle":130,"na-result":148,"na-kart":172,"na-hockey":150,"na-trails":160,"na-xmas-lobby":124,"na-xmas-result":146})){
 const p=musicProfiles[id];if(!p)continue;
 Object.assign(p,{bpm,masterGain:Math.min(.28,p.masterGain*1.24),bassPattern:arcadeBass,hatPattern:arcadeHats,
  bassGain:.17,drumGain:.26,leadGain:.105,lowpassHz:Math.max(3400,p.lowpassHz),arcadeDrive:true});
}
const raceGames = new Set(`);
patch(music,'  harmony?: HarmonyMode;','  harmony?: HarmonyMode;\n  arcadeDrive?: boolean;');
patch(music,'        if (isVariationSection) for (const beat of [1,3]) {','        if (isVariationSection||profile.arcadeDrive) for (const beat of (profile.arcadeDrive?[.5,1.5,3]:[1,3])) {');
patch(music,'wave:"sawtooth",gain:.014,lowpassHz:1550','wave:"sawtooth",gain:profile.arcadeDrive ? .038 : .014,lowpassHz:profile.arcadeDrive?2800:1550');
patch(music,'    const leadOffset = profile.leadPattern[stepIndex % profile.leadPattern.length];',`    const phraseStep=profile.arcadeDrive&&barIndex%4===2?stepIndex+8:stepIndex;
    const leadOffset = profile.leadPattern[phraseStep % profile.leadPattern.length];`);
patch(music,'    const kick = profile.kickPattern[stepInBar] ?? 0;','    const kick = profile.arcadeDrive && stepInBar%4===0 ? 1 : profile.kickPattern[stepInBar] ?? 0;');
patch(music,'    const snare = profile.snarePattern[stepInBar] ?? 0;','    const snare = profile.arcadeDrive&&barIndex%4===3&&stepInBar>=12 ? .5+(stepInBar-12)*.12 : profile.snarePattern[stepInBar] ?? 0;');
patch(music,'    if (kick > 0) {',`    if(profile.arcadeDrive){
      if(stepInBar%4===0||stepInBar===10){
        scheduleTone(context,masterGain,{time,duration:stepDuration*2.2,frequency:midiToFrequency(profile.rootMidi-24+barOffset),wave:"sine",gain:.10,lowpassHz:420,pan:0,attack:.006,release:.09});
      }
      if(leadOffset!==null&&leadOffset!==undefined&&barIndex%4>=2&&stepInBar%2===0){
        const note=profile.rootMidi+24+barOffset+scaleLead(profile.harmony??"major",barOffset,leadOffset);
        scheduleTone(context,masterGain,{time,duration:stepDuration*1.5,frequency:midiToFrequency(note),wave:"square",gain:.025,lowpassHz:4200,pan:stepInBar%4===0?-.48:.48,attack:.006,release:.065});
      }
    }
    if (kick > 0) {`);

// P37-E2: every non-sensitive game has a distinct original arrangement.
// Keep the same audio engine and output controls. No external music requests.
patch(music,'const raceGames = new Set(',`const individualTracks = {"nangman-mole":"na-mole","nangman-numbers":"na-numbers","nangman-odd":"na-odd","nangman-stack":"na-stack","nangman-lemon":"na-lemon","nangman-lines":"na-lines","nangman-rps":"na-rps","nangman-parity":"na-parity","nangman-direction":"na-direction","nangman-color":"na-color"} as Record<string,string>;
function gameArrangement(id:string,base:string,options:Partial<MusicProfile>){
 musicProfiles[id]={...musicProfiles[base],...options};
}
// Each game has its own tempo, key, melodic motif, rhythm and instrument color.
gameArrangement("na-mole","na-race",{bpm:158,rootMidi:52,harmony:"major",leadWave:"square",bassWave:"triangle",leadPattern:[0,null,7,12,null,9,7,null,4,null,7,14,12,null,9,7,0,4,null,7,12,null,16,12,9,null,7,4,null,2,7,null],barProgression:[0,5,0,7,0,5,2,7],kickPattern:[1,0,.35,0,1,0,0,.5,1,0,.4,0,1,0,.45,0]});
gameArrangement("na-numbers","na-action",{bpm:142,rootMidi:55,harmony:"major",leadWave:"triangle",bassWave:"square",leadPattern:[0,4,7,null,9,7,4,null,2,5,9,null,12,9,5,null,4,7,11,14,null,11,7,null,5,9,12,null,7,5,2,null],barProgression:[0,2,5,7,0,5,2,7]});
gameArrangement("na-odd","na-puzzle",{bpm:124,rootMidi:57,harmony:"minor",leadWave:"sine",bassWave:"triangle",leadPattern:[0,null,null,3,7,null,10,null,12,null,7,5,null,3,null,7,0,null,3,null,8,7,null,5,10,null,12,null,7,null,3,null],barProgression:[0,3,5,7,0,3,0,7],arcadeDrive:false,drumGain:.18,bassGain:.13});
gameArrangement("na-stack","na-action",{bpm:148,rootMidi:48,harmony:"minor",leadWave:"sawtooth",bassWave:"triangle",leadPattern:[0,null,7,null,10,12,null,7,0,3,null,7,15,null,12,null,0,7,10,12,null,15,12,10,7,null,5,3,0,null,7,null],barProgression:[0,5,3,7,0,5,3,7]});
gameArrangement("na-lemon","na-puzzle",{bpm:138,rootMidi:55,harmony:"major",leadWave:"triangle",bassWave:"triangle",leadPattern:[0,4,null,7,9,null,12,9,null,7,4,null,5,7,null,9,12,null,9,7,null,4,2,null,5,9,null,12,14,12,7,null],barProgression:[0,5,0,7,0,2,5,7],arcadeDrive:false,kickPattern:[1,0,0,.45,0,0,.8,0,1,0,.3,0,0,0,.7,0],bassGain:.145,drumGain:.22});
gameArrangement("na-lines","na-action",{bpm:150,rootMidi:45,harmony:"minor",leadWave:"square",bassWave:"sawtooth",leadPattern:[0,3,7,10,null,12,10,7,3,7,10,15,12,null,10,7,0,7,12,15,12,7,3,7,5,8,12,17,12,8,5,null],barProgression:[0,3,5,7,0,3,5,0]});
gameArrangement("na-rps","na-puzzle",{bpm:140,rootMidi:50,harmony:"major",leadWave:"square",bassWave:"triangle",leadPattern:[0,null,0,7,null,12,null,7,4,null,4,9,null,12,null,9,5,null,5,12,null,14,null,12,7,7,null,12,16,null,12,null],barProgression:[0,5,0,7,0,5,2,7]});
gameArrangement("na-parity","na-puzzle",{bpm:126,rootMidi:52,harmony:"major",leadWave:"sine",bassWave:"square",leadPattern:[0,null,4,null,7,null,11,null,9,7,null,4,2,null,7,null,0,4,null,7,12,null,11,null,9,7,4,null,2,5,7,null],barProgression:[0,2,5,7,0,2,5,0],arcadeDrive:false,drumGain:.17,bassGain:.13});
gameArrangement("na-direction","na-action",{bpm:156,rootMidi:47,harmony:"minor",leadWave:"sawtooth",bassWave:"square",leadPattern:[0,7,null,0,10,null,7,null,12,5,null,12,3,null,5,null,0,7,12,null,7,3,null,10,12,null,15,12,10,7,3,null],barProgression:[0,5,0,7,0,3,5,7]});
gameArrangement("na-color","na-puzzle",{bpm:134,rootMidi:60,harmony:"major",leadWave:"triangle",bassWave:"sine",leadPattern:[0,null,7,12,16,null,12,7,9,null,12,16,19,null,16,12,4,7,null,12,9,null,7,4,5,null,9,14,12,9,7,null],barProgression:[0,5,2,7,0,5,7,0],arcadeDrive:false,drumGain:.21,bassGain:.14});
const raceGames = new Set(`);
patch(music,'  return raceGames.has(id) ? "na-race" : actionGames.has(id) ? "na-action" : "na-puzzle";','  return individualTracks[id] ?? (raceGames.has(id) ? "na-race" : actionGames.has(id) ? "na-action" : "na-puzzle");');
// Bound offline stereo-buffer retention now that there are more themes.
patch(music,'    if (cached) {\n      return cached;\n    }','    if (cached) {\n      this.bufferCache.delete(trackId);this.bufferCache.set(trackId,cached);\n      return cached;\n    }');
patch(music,'    this.bufferCache.set(trackId, promise);','    this.bufferCache.set(trackId, promise);\n    while(this.bufferCache.size>8){const oldest=this.bufferCache.keys().next().value;if(oldest===undefined)break;this.bufferCache.delete(oldest)}\n    void promise.catch(()=>{if(this.bufferCache.get(trackId)===promise)this.bufferCache.delete(trackId)});');

// P37-E3: restore yesterday's chord-first balance, retain independent game motifs.
// Warm stereo ensemble rather than exposed square-wave MIDI-like melody.
patch(music,'const raceGames = new Set(',`for(const [id,p] of Object.entries(musicProfiles)){
 if(!p.harmony||id==="na-silent")continue;
 const race=["na-race","na-kart","na-trails","na-hockey","na-lines","na-direction"].includes(id);
 const calm=["na-drawing","na-odd","na-parity","na-lemon","na-color"].includes(id);
 p.bpm=id==="lobby"?112:id==="na-ready"?124:id==="na-result"?132:id==="na-kart"?164:Math.round(p.bpm*(race?.96:calm?.94:.91));
 p.masterGain=Math.min(.25,p.masterGain);
 p.leadWave=calm?"sine":"triangle";
 p.bassWave="triangle";p.leadGain=calm?.038:.051;p.bassGain=race?.15:.115;p.drumGain=calm?.105:race?.20:.16;
 p.lowpassHz=calm?2350:race?3100:2750;
 p.arcadeDrive=false;p.warmEnsemble=true;
}
const raceGames = new Set(`.replaceAll("race?.","race ? .").replaceAll("calm?.","calm ? ."));
patch(music,'  arcadeDrive?: boolean;','  arcadeDrive?: boolean;\n  warmEnsemble?: boolean;');
// Use full sustained seventh/ninth chords, octave support, independent stereo voices and softened attacks.
patch(music,'wave:"triangle",gain:.031,lowpassHz:2200,pan:(i-1.5)*.30,attack:.08,release:.19','wave:"triangle",gain:profile.warmEnsemble ? .065 : .031,lowpassHz:1900,pan:(i-1.5)*.34,attack:.12,release:.26');
patch(music,'        if (isVariationSection||profile.arcadeDrive) for',`        if(profile.warmEnsemble){
          const time=barIndex*4*beatDuration;
          scheduleTone(context,masterGain,{time:time+.012,duration:beatDuration*3.84,frequency:midiToFrequency(note)*Math.pow(2,(i%2?5:-5)/1200),wave:"sine",gain:.032,lowpassHz:1600,pan:(1.5-i)*.39,attack:.18,release:.30});
          if(i===0||i===3)scheduleTone(context,masterGain,{time:time+beatDuration*1.5,duration:beatDuration*2.35,frequency:midiToFrequency(note-12),wave:"triangle",gain:.025,lowpassHz:1300,pan:i===0?-.28:.28,attack:.10,release:.20});
        }
        if (isVariationSection||profile.arcadeDrive) for`);
patch(music,'wave:"sawtooth",gain:profile.arcadeDrive ? .038 : .014,lowpassHz:profile.arcadeDrive?2800:1550','wave:profile.warmEnsemble?"triangle":"sawtooth",gain:profile.warmEnsemble ? .023 : profile.arcadeDrive ? .038 : .014,lowpassHz:profile.arcadeDrive?2800:1550');
patch(music,'    const leadLift = !profile.legato && isVariationSection','    const leadLift = !profile.warmEnsemble && !profile.legato && isVariationSection');
patch(music,'        attack: profile.legato ? .035 : 0.008,','        attack: profile.warmEnsemble ? .035 : profile.legato ? .035 : 0.008,');
patch(music,'        release: profile.legato ? .45 : 0.1','        release: profile.warmEnsemble ? .16 : profile.legato ? .45 : 0.1');
patch(music,'      scheduleTone(context, masterGain, {\n        time,\n        duration: stepDuration * (profile.legato ? 5',`      if(profile.warmEnsemble&&stepInBar%2===0){
        const melody=profile.rootMidi+12+barOffset+scaleLead(profile.harmony??"major",barOffset,leadOffset);
        scheduleTone(context,masterGain,{time:time+.014,duration:stepDuration*2.2,frequency:midiToFrequency(melody)*Math.pow(2,-6/1200),wave:"sine",gain:.022,lowpassHz:2000,pan:-.40,attack:.04,release:.14});
        if(isVariationSection)scheduleTone(context,masterGain,{time:time+.018,duration:stepDuration*2.1,frequency:midiToFrequency(melody-12),wave:"triangle",gain:.017,lowpassHz:1400,pan:.40,attack:.04,release:.14});
      }
      scheduleTone(context, masterGain, {
        time,
        duration: stepDuration * (profile.legato ? 5`);
// Short low-level stereo ambience on the chord/music bus, folded at loop boundary.
patch(music,'  const tailSeconds = profile.legato ? 3 : 0;','  const tailSeconds = profile.legato ? 3 : profile.warmEnsemble ? .65 : 0;');
patch(music,'  masterGain.connect(lowpass);',`  masterGain.connect(lowpass);
  if(profile.warmEnsemble){
    for(const [seconds,pan,amount] of [[.084,-.7,.12],[.147,.7,.085],[.226,-.32,.045]]){
      const delay=context.createDelay(.3),wet=context.createGain(),roomPan=context.createStereoPanner(),damp=context.createBiquadFilter();
      delay.delayTime.value=seconds;wet.gain.value=amount;roomPan.pan.value=pan;damp.type="lowpass";damp.frequency.value=1750;
      masterGain.connect(delay);delay.connect(damp);damp.connect(wet);wet.connect(roomPan);roomPan.connect(lowpass);
    }
  }`);
// A collapsed drawer must not sit on top of the start action at bottom right.
// Move the collapsed launcher into the header area; open drawer remains on the right.
patch(unifiedRemote,'#na-remote.na-remote-dock:has(>details:not([open])){width:auto;max-width:calc(100% - 24px)}','#na-remote.na-remote-dock:has(>details:not([open])){width:auto;max-width:calc(100% - 24px);bottom:auto;top:12px;right:12px}');

// P37-E4: 32-voice harmonic ensemble (8 sections x 4 chord tones).
// It is rendered once into the existing stereo offline loop, not 32 live streams.
patch(music,'      // Stereo chord bed, two brass-like accents, and light arpeggio. Bass stays centered.',`      if(profile.warmEnsemble){
        const time=barIndex*4*beatDuration;
        // Eight independent sections, each carrying a four-note seventh/ninth voicing.
        // Lower strings, body, stereo strings, brass, and airy upper harmony.
        const sections: Array<{wave:OscillatorType;octave:number;gain:number;pan:number;cents:number;cutoff:number;attack:number;release:number;offset:number}>=[
          {wave:"triangle",octave:-12,gain:.021,pan:-.20,cents:0,cutoff:950,attack:.14,release:.24,offset:0},
          {wave:"sine",octave:-12,gain:.015,pan:.20,cents:2,cutoff:1050,attack:.19,release:.29,offset:.012},
          {wave:"triangle",octave:0,gain:.028,pan:-.45,cents:-4,cutoff:1700,attack:.11,release:.24,offset:.006},
          {wave:"triangle",octave:0,gain:.028,pan:.45,cents:4,cutoff:1700,attack:.12,release:.25,offset:.015},
          {wave:"sine",octave:0,gain:.024,pan:-.72,cents:-7,cutoff:1500,attack:.19,release:.33,offset:.022},
          {wave:"sine",octave:0,gain:.024,pan:.72,cents:7,cutoff:1500,attack:.20,release:.34,offset:.028},
          {wave:"sawtooth",octave:0,gain:.010,pan:-.27,cents:-2,cutoff:1150,attack:.22,release:.32,offset:.018},
          {wave:"sine",octave:12,gain:.009,pan:.27,cents:3,cutoff:2200,attack:.25,release:.35,offset:.035}
        ];
        // Keep gain spread across voices, leave headroom for rhythm and game cues.
        for(const section of sections)for(let voice=0;voice<voicing.length;voice++){
          const midi=profile.rootMidi+barOffset+voicing[voice]+section.octave;
          const variation=isVariationSection&&voice===3?1.08:1;
          scheduleTone(context,masterGain,{time:time+section.offset,duration:beatDuration*3.96-section.offset,frequency:midiToFrequency(midi)*Math.pow(2,section.cents/1200),wave:section.wave,gain:section.gain*variation,lowpassHz:section.cutoff,pan:Math.max(-.9,Math.min(.9,section.pan+(voice-1.5)*.09)),attack:section.attack,release:section.release});
        }
        // Rhythm section and melody are scheduled in the separate step loop below.
        // The sustained chord bank replaces rather than stacks on top of the old warm bed.
        continue;
      }
      // Stereo chord bed, two brass-like accents, and light arpeggio. Bass stays centered.`);
// Keep the melody in the background and retain game-specific tempo/rhythm.
patch(music,'p.leadWave=calm?"sine":"triangle";','p.leadWave=calm?"sine":"triangle";');
patch(music,'p.bassWave="triangle";p.leadGain=calm ? .038:.051;','p.bassWave="triangle";p.leadGain=calm ? .028:.036;');

// P37-E5: preserve the 32-note ensemble, but arrange every game as its own band.
// Weights follow the eight sections in the harmonic bank, not volume presets.
patch(music,'  warmEnsemble?: boolean;','  warmEnsemble?: boolean;\n  ensembleColor?: {weights:number[];brightness:number;attack:number;spread:number;bassLength:number};');
patch(music,'const raceGames = new Set(',`const gameOrchestration: Record<string,[number[],number,number,number,number,string,string,string,string]> = {
 // weights, brightness, attack, stereo width, bass length, kick/snare/hat/bass 16-step patterns
 "na-race": [[1.4,1.1,.9,.9,.7,.7,2.2,.7],1.12,.75,1.05,1.65,"9030905090309050","0000800000008060","3030304030303040","r-fr--f-r-fr--f-"],
 "na-kart": [[1.6,1.4,.8,.8,.6,.6,2.5,.5],1.09,.68,.94,1.45,"9060906090609060","0000900000009060","4232423242324232","rr-fr-fr-rrfr-f-"],
 "na-hockey": [[1.2,1.1,1.3,1.3,.7,.7,1.8,.7],1.04,.80,1.0,2.15,"9000609090306000","0000900000009007","2020502020205070","r--f-r--r-f--f--"],
 "na-trails": [[1.0,1.4,.9,.9,1.7,1.7,.6,1.3],.94,1.15,1.17,2.6,"9000900090009030","0000700000007000","2040206020402060","r---f---r---f-f-"],
 "na-mole": [[.8,.7,1.4,1.4,1,1,.9,1.8],1.1,.65,1.12,1.55,"9000500390005060","0000700200007040","3020403030204050","r--fr-f-r--fr-f-"],
 "na-numbers": [[.8,.8,1.2,1.2,1.3,1.3,.6,1.7],1.04,.8,1.08,1.9,"9000300090603000","0000600000006020","2020304020203040","r-f--f--r-f-f---"],
 "na-odd": [[.7,1.3,.9,.9,1.8,1.8,.4,1.2],.78,1.25,1.2,3.2,"8000005080003000","0000400000003000","1000201010002010","r-------f---r---"],
 "na-stack": [[1.8,1.4,1.3,1.3,.8,.8,1.4,.5],.91,.95,.95,2.5,"9000400090006000","0000800000008003","2030302020303030","r---r-f-r---f---"],
 "na-lemon": [[.7,.8,1.5,1.5,.9,.9,.7,1.6],1.06,.7,1.13,1.8,"9004006090300060","0000700200007000","2040305020403050","r--f--r-r-f---f-"],
 "na-lines": [[1.5,1.2,.9,.9,1,1,1.5,.6],1.02,.78,1.0,1.75,"9030900090609030","0000800000008070","3030503030305050","r-frr-f-r-frf-r-"],
 "na-rps": [[1.0,.9,1.4,1.4,.8,.8,1.6,1],1.0,.72,1.07,1.7,"9000009090009030","0000800300008040","3020305030203050","r---f-r-r--f--r-"],
 "na-parity": [[.8,1.1,1.1,1.1,1.6,1.6,.4,1.1],.83,1.05,1.14,2.75,"8000400080004000","0000500000005000","1020201010202010","r---f---r-----f-"],
 "na-direction": [[1.3,1.1,1,1,.8,.8,2.1,.7],1.08,.7,1.08,1.5,"9060009090309060","0000800000008050","3040306030403060","rf--rf--r-frr-f-"],
 "na-color": [[.6,.7,1.3,1.3,1.3,1.3,.7,2.1],1.10,1.08,1.18,2.2,"8000400080300040","0000600000006000","2020402020204030","r---f-r-r---f-f-"],
 "na-drawing": [[.8,1.2,1.1,1.1,1.9,1.9,.3,.9],.76,1.3,1.15,3.4,"7000000040000000","0000300000003000","1000100010001000","r-------f-------"]
};
for(const [id,[weights,brightness,attack,spread,bassLength,kick,snare,hat,bass]] of Object.entries(gameOrchestration)){
 const p=musicProfiles[id];
 const percussion=(pattern:string)=>Array.from(pattern,n=>Number(n)/9);
 p.ensembleColor={weights,brightness,attack,spread,bassLength};
 p.kickPattern=percussion(kick);p.snarePattern=percussion(snare);p.hatPattern=percussion(hat);
 p.bassPattern=Array.from(bass,n=>n==="r"?0:n==="f"?7:null);
}
const raceGames = new Set(`);
patch(music,'        for(const section of sections)for(let voice=0;voice<voicing.length;voice++){',`        const color=profile.ensembleColor;
        const weighted=sections.reduce((sum,section,i)=>sum+section.gain*(color?.weights[i]??1),0);
        const budget=.15/weighted;
        for(const [sectionIndex,section] of sections.entries())for(let voice=0;voice<voicing.length;voice++){`);
patch(music,'gain:section.gain*variation,lowpassHz:section.cutoff,pan:Math.max(-.9,Math.min(.9,section.pan+(voice-1.5)*.09)),attack:section.attack,release:section.release','gain:section.gain*(color?.weights[sectionIndex]??1)*budget*variation,lowpassHz:section.cutoff*(color?.brightness??1),pan:Math.max(-.9,Math.min(.9,(section.pan+(voice-1.5)*.09)*(color?.spread??1))),attack:Math.min(beatDuration*.72,section.attack*(color?.attack??1)),release:section.release');
patch(music,'duration: stepDuration * (profile.legato ? 7 : 2.6),','duration: stepDuration * (profile.ensembleColor?.bassLength ?? (profile.legato ? 7 : 2.6)),');

// P37-E6: soundtrack follows the authoritative phase rather than looping lobby music over countdown.
// Native games retain their built-in countdown/GO sound; our games use nangmanCues.
patch(music,'  if (phase !== "playing") return festive ? "na-xmas-lobby" : "na-ready";','  if (phase === "round_intro" || phase === "countdown") return "na-silent";\n  if (phase !== "playing") return festive ? "na-xmas-lobby" : "na-ready";');
patch(music,'    if (this.currentTrackId === this.desiredTrackId && this.currentSource) {',`    const state=this.client.getState();
    const room=state.room,round=room?.currentRound;
    // Render the next game loop before GO, while countdown stingers are audible.
    if(room&&round&&(round.phase==="round_intro"||round.phase==="countdown")){
      const next=resolveDesiredTrackId({...state,room:{...room,currentRound:{...round,phase:"playing"}}},christmasEnabled());
      if(next!=="na-silent"&&!this.bufferCache.has(next))void this.getTrackBuffer(next).catch(()=>{});
    }
    if (this.currentTrackId === this.desiredTrackId && this.currentSource) {`);
patch(music,'    const buffer = await this.getTrackBuffer(nextTrackId);','    const buffer = await this.getTrackBuffer(nextTrackId);');

// P37-E7: a distinct final-sprint composition, not merely louder or faster playback.
patch(music,'const raceGames = new Set(',`musicProfiles["na-race-final"]={...musicProfiles["na-race"],bpm:176,leadPattern:[0,7,12,15,19,15,12,7,3,10,15,19,15,10,7,3,0,7,12,19,24,19,12,7,5,12,17,21,17,12,7,0],barProgression:[0,5,3,7,0,3,5,7],kickPattern:[1,0,.55,0,1,0,.6,0,1,0,.55,0,1,.45,.65,0],snarePattern:[0,0,0,.2,.9,0,0,0,0,0,0,.25,.9,.3,.5,.7],hatPattern:[.3,.18,.5,.2,.3,.2,.6,.3,.3,.18,.5,.2,.3,.4,.65,.5],bassPattern:[0,0,7,null,0,7,0,null,0,0,7,null,0,7,7,null],crossfadeSeconds:.16};
const raceGames = new Set(`);
patch(music,'  if (id === "drift-racer") return "na-kart";',`  // Tap totals are monotonic within a round. Only current-round public progress can select the final theme.
  if(id==="tap-race"&&state.game?.gameId===id&&state.game.roundNumber===state.room.currentRound?.roundNumber){
    const progress=state.game.state as {tapsByPlayer?:Record<string,number>;targetTaps?:number}|null;
    const target=progress?.targetTaps??0;
    if(target>0&&Math.max(0,...Object.values(progress?.tapsByPlayer??{}))>=Math.ceil(target*.78))return "na-race-final";
  }
  if (id === "drift-racer") return "na-kart";`);
patch(music,'      if(next!=="na-silent"&&!this.bufferCache.has(next))void this.getTrackBuffer(next).catch(()=>{});',`      if(next!=="na-silent"&&!this.bufferCache.has(next))void this.getTrackBuffer(next).catch(()=>{});
      if(room.selectedGameId==="tap-race"&&!this.bufferCache.has("na-race-final"))void this.getTrackBuffer("na-race-final").catch(()=>{});`);

// P37-E8: an actual final-lap theme for native kart, selected by the public race stage.
patch(music,'const raceGames = new Set(',`musicProfiles["na-kart-final"]={...musicProfiles["na-kart"],bpm:180,leadPattern:[0,7,12,15,19,15,12,10,3,7,15,19,22,19,15,10,5,12,17,20,17,12,10,5,7,14,19,22,24,19,14,7],barProgression:[0,3,5,7,0,5,3,7],kickPattern:[1,0,.6,0,1,0,.45,.2,1,0,.65,0,1,.3,.65,.2],snarePattern:[0,0,.1,0,.9,0,0,.2,0,0,.2,0,.9,.3,.5,.65],hatPattern:[.3,.2,.55,.2,.3,.2,.55,.3,.3,.2,.55,.2,.3,.3,.6,.55],bassPattern:[0,7,0,null,0,7,7,null,0,0,7,null,0,7,0,7],crossfadeSeconds:.18};
const raceGames = new Set(`);
patch(music,'  if (id === "drift-racer") return "na-kart";',`  if(id==="drift-racer"){
    const stage=state.game?.gameId===id&&state.game.roundNumber===state.room.currentRound?.roundNumber?(state.game.state as {stage?:string}|null)?.stage:undefined;
    return stage==="final_lap"?"na-kart-final":"na-kart";
  }`);
patch(music,'      if(room.selectedGameId==="tap-race"&&!this.bufferCache.has("na-race-final"))void this.getTrackBuffer("na-race-final").catch(()=>{});',`      if(room.selectedGameId==="tap-race"&&!this.bufferCache.has("na-race-final"))void this.getTrackBuffer("na-race-final").catch(()=>{});
      if(room.selectedGameId==="drift-racer"&&!this.bufferCache.has("na-kart-final"))void this.getTrackBuffer("na-kart-final").catch(()=>{});`);

// P39/P40: keep their original effects and give each new native game a dedicated 32-voice score.
patch(music,'const raceGames = new Set(',`musicProfiles["na-target"]={...musicProfiles["na-lemon"],bpm:108,rootMidi:50,leadPattern:[0,4,7,null,9,7,4,null,0,4,7,12,9,null,7,null,5,9,12,null,14,12,9,null,7,11,14,12,7,4,2,null],barProgression:[0,5,0,7,0,5,2,7],kickPattern:[1,0,0,0,.5,0,.25,0,1,0,0,.25,.5,0,0,0],bassPattern:[0,null,null,7,0,null,7,null,0,null,null,7,0,null,7,null]};
musicProfiles["na-crater"]={...musicProfiles["na-stack"],bpm:118,rootMidi:48,leadPattern:[0,null,7,null,3,7,10,null,0,null,7,12,10,null,7,null,5,8,12,null,15,12,8,null,7,10,14,null,12,7,3,null],barProgression:[0,3,5,7,0,5,3,7],kickPattern:[1,0,.4,0,0,0,.6,0,1,0,.45,0,0,.3,.65,0],bassPattern:[0,null,0,7,null,7,0,null,0,null,7,null,0,7,null,null]};
const raceGames = new Set(`);
patch(music,'  return individualTracks[id] ?? (raceGames.has(id) ? "na-race" : actionGames.has(id) ? "na-action" : "na-puzzle");','  if(id==="flatterfluff")return "na-target";\n  if(id==="chaos-kommando")return "na-crater";\n  return individualTracks[id] ?? (raceGames.has(id) ? "na-race" : actionGames.has(id) ? "na-action" : "na-puzzle");');

// P56: authoritative committed round result, same-room next round, and one compact operator drawer.
patch("packages/protocol/src/dto/room.ts","  message?: string;\n}","  message?: string;\n  nangmanResult?: {winners:{id:string;name:string;points:number}[]};\n}");
patch("apps/server/src/rooms/roomLifecycle.ts","          message: room.currentRound.message","          message: room.currentRound.message,\n          ...(room.currentRound.scoreCommittedAt!==null?{nangmanResult:{winners:roundWinners(room)}}:{})");
patch("apps/server/src/rooms/roomLifecycle.ts","export function toRoomSnapshot(","function roundWinners(room:RoomRecord):{id:string;name:string;points:number}[]{\n const round=room.currentRound;if(!round)return [];\n const scores=new Map<string,number>();\n for(const e of round.scoreEntries){if(room.players.has(e.playerId)&&Number.isFinite(e.delta))scores.set(e.playerId,(scores.get(e.playerId)??0)+e.delta)}\n if(!scores.size)return [];\n const best=Math.max(...scores.values());\n if(best===0)return [];\n return [...scores].filter(([,v])=>v===best).map(([id,points])=>({id,name:room.players.get(id)!.name,points}));\n}\nexport function toRoomSnapshot(");
patch("packages/protocol/src/events/clientToServer.ts","interface RoundStartRequest {\n  roomCode: string;\n}","interface RoundStartRequest {\n  roomCode: string;\n  nextRoundNumber?: number;\n}");
patch("apps/host/src/app/hostSocketClient.ts","  startRound(): void {","  nangmanNextRound(): void {\n    const room=this.state.room,r=room?.currentRound;\n    if(!room||!r?.nangmanResult||!this.state.connected||!this.socket.connected)return;\n    this.updateState({sceneOverride:null,error:null});\n    this.socket.emit(\"round:start\",{roomCode:room.code,nextRoundNumber:r.roundNumber});\n  }\n  startRound(): void {");
patch("apps/server/src/network/socket/registerSocketHandlers.ts","      const selectedGame = getSelectedGame(room);\n\n      if (selectedGame?.roundCompletionMode === \"wait_for_ready\") {\n        stateBroadcaster.emitError(\n          socket,","      const selectedGame = getSelectedGame(room);\n      if(payload.nextRoundNumber!==undefined){\n        const round=room.currentRound;\n        // A stale double tap, active game, or uncommitted result must never skip a round.\n        if(!round||round.roundNumber!==payload.nextRoundNumber||round.scoreCommittedAt===null||![\"locked\",\"result\",\"scoreboard\",\"finished\"].includes(round.phase))return;\n        roomManager.clearPause(room);\n        if(round.phase!==\"finished\"){\n          const t=now();\n          round.phase=\"finished\";round.phaseEndsAt=null;round.phaseStartedAt=t;round.updatedAt=t;\n          round.state={...(round.state as object),phase:\"finished\",phaseEndsAt:null,phaseStartedAt:t,updatedAt:t};\n          stateBroadcaster.broadcastRoomState(room);stateBroadcaster.broadcastGameState(room,{reliable:true});\n        }\n        if(selectedGame?.roundCompletionMode===\"wait_for_ready\"){\n          // Keep the previous drawing/turn context when another round belongs to the same run.\n          if(gameRuntime.shouldContinueRun(room)===false){\n            gameRuntime.abortRound(room);stateBroadcaster.clearGameStateCache(room.code);\n            playerManager.setAllReady(room,false);stateBroadcaster.broadcastRoomState(room);\n          }else if(canStartRound(room,selectedGame))startReadyLockedRound(room);\n          return;\n        }\n        if(canStartRound(room,selectedGame))startReadyLockedRound(room);\n        else stateBroadcaster.emitError(socket,\"round/not-ready\",explainCannotStartRound(room,selectedGame)??text.notReadyFallback);\n        return;\n      }\n\n      if (selectedGame?.roundCompletionMode === \"wait_for_ready\") {\n        stateBroadcaster.emitError(\n          socket,");
patch("apps/host/src/app/nangmanRemote.ts","import { hasActiveRound }","import { renderOpenGame } from \"../shell/shellCatalog.js\";\nimport { hasActiveRound }");
patch("apps/host/src/app/nangmanRemote.ts","<button data-op=\"start\">게임 시작</button>","<button data-op=\"start\">게임 시작</button><button data-op=\"next-round\" hidden>🏆 다음 라운드</button>");
patch("apps/host/src/app/nangmanRemote.ts","<div class=\"na-remote-roster\"></div>","<details class=\"na-phone-setup\"><summary>게임 세부 설정</summary><div class=\"na-phone-fields\"></div></details><details class=\"na-phone-roster\"><summary>참가자 관리</summary><div class=\"na-remote-roster\"></div></details>");
patch("apps/host/src/app/nangmanRemote.ts","  let signature=\"\",pending=false;","  let signature=\"\",pending=false,settingsSig=\"\",rosterSig=\"\",roundSig=\"\";\n  const drawer=panel.querySelector<HTMLDetailsElement>(\":scope > details\")!,fields=panel.querySelector<HTMLElement>(\".na-phone-fields\")!;\n  const setup=panel.querySelector<HTMLDetailsElement>(\".na-phone-setup\")!,rosterBox=panel.querySelector<HTMLDetailsElement>(\".na-phone-roster\")!;");
patch("apps/host/src/app/nangmanRemote.ts","    roster.textContent=(room?.players??[]).map(p=>p.name+\" \"+p.score+\"점\"+(p.connected?\"\":\" (연결 끊김)\")).join(\" · \");","    const roundKey=room?.currentRound?room.code+\":\"+room.currentRound.roundNumber:\"\";\n    if(!standalone&&roundKey&&roundKey!==roundSig)drawer.open=false;\n    roundSig=roundKey;\n    const result=room?.currentRound?.nangmanResult;\n    if(result)status.textContent+=\" · \"+(result.winners.length?\"🏆 \"+result.winners.map(w=>w.name).join(\" · \"):\"승자 없음\");\n    const ready=(room?.players??[]).filter(p=>p.isReady).length;\n    rosterBox.querySelector(\"summary\")!.textContent=\"참가자 관리 · \"+ready+\"/\"+(room?.players.length??0)+\"명 준비\";\n    const rk=JSON.stringify([online,active,room?.players.map(p=>[p.id,p.name,p.score,p.connected,p.isReady])]);\n    if(rk!==rosterSig){rosterSig=rk;roster.replaceChildren();for(const p of room?.players??[]){\n      const row=document.createElement(\"div\"),name=document.createElement(\"span\"),kick=document.createElement(\"button\");\n      row.className=\"na-player-row\";name.textContent=p.name+\" · \"+p.score+\"점 · \"+(p.connected?(p.isReady?\"준비\":\"대기\"):\"연결 끊김\");\n      kick.textContent=\"퇴장\";kick.disabled=!online||active;kick.type=\"button\";kick.dataset.kickId=p.id;\n      row.append(name,kick);roster.append(row);\n    }}\n    const sk=JSON.stringify([game?.id,room?.selectedGameSettings,active,online]);\n    setup.hidden=!game||!standalone;\n    if(sk!==settingsSig){settingsSig=sk;fields.innerHTML=room&&game?renderOpenGame(game,room.selectedGameSettings??{},room.language,active||!online):\"\";}\n    const nr=panel.querySelector<HTMLButtonElement>('[data-op=\"next-round\"]')!;nr.hidden=!result;");
patch("apps/host/src/app/nangmanRemote.ts","op===\"start\"?active||!canStart:","op===\"next-round\"?!room?.currentRound?.nangmanResult:op===\"start\"?active||!canStart:");
patch("apps/host/src/app/nangmanRemote.ts","    const b=(e.target as HTMLElement).closest<HTMLButtonElement>(\"button[data-op]\");","    const target=e.target as HTMLElement;\n    const kick=target.closest<HTMLButtonElement>(\"button[data-kick-id]\");\n    if(kick&&!kick.disabled&&kick.dataset.kickId&&allowed()){if(confirm(\"이 참가자를 퇴장시킬까요?\"))command(()=>client.kickPlayer(kick.dataset.kickId!));return}\n    const setting=target.closest<HTMLButtonElement>(\".na-phone-fields button[data-action]\");\n    if(setting&&!setting.disabled&&allowed()){\n      const id=client.getState().room?.selectedGameId;if(!id)return;\n      const action=setting.dataset.action,key=setting.dataset.actionKey,raw=setting.dataset.value;\n      if(action===\"back\")command(()=>client.returnToGameSelection());\n      else if(action===\"setup-confirm\"&&setting.dataset.actionType)command(()=>client.sendGameHostAction(id,{type:setting.dataset.actionType}));\n      else if(key&&raw!==undefined)command(()=>client.sendGameHostAction(id,{type:\"configure-lobby\",[key]:action===\"setup-number\"?Number(raw):raw}));\n      return;\n    }\n    const b=target.closest<HTMLButtonElement>(\"button[data-op]\");");
patch("apps/host/src/app/nangmanRemote.ts","      if(op===\"start\")client.startRound();","      if(op===\"start\")client.startRound();\n      if(op===\"next-round\")client.nangmanNextRound();");
patch("apps/host/src/app/nangmanRemote.ts","    #na-remote [hidden]{display:none!important}","    #na-remote details details{border:1px solid #82998455;border-radius:9px;margin:8px 0;padding:5px}\n    #na-remote .na-player-row{display:flex;align-items:center;justify-content:space-between;gap:5px;margin:4px 0}\n    #na-remote .na-player-row button{min-height:34px;padding:4px 8px;font-size:12px;flex:none}\n    #na-remote .na-phone-fields .opl-setup-head{display:none}\n    #na-remote .na-phone-fields .opl-option{margin:3px;min-height:44px}\n    #na-remote .na-phone-fields button[aria-pressed=true]{background:#f5ce81;color:#152c23}\n    #na-remote.na-remote-dock:has(>details[open]){max-height:min(54dvh,550px);top:12px;bottom:auto}\n    #na-remote.na-remote-page{max-width:min(620px,100%);margin:0 auto;padding:12px}\n    #na-remote [hidden]{display:none!important}");
writeFileSync("apps/host/src/app/nangmanRoundResult.ts","import type {HostSocketClient} from \"./hostSocketClient.js\";\nexport function mountNangmanRoundResult(client:HostSocketClient){\n const box=document.createElement(\"section\");box.id=\"na-round-result\";box.hidden=true;box.setAttribute(\"aria-live\",\"polite\");\n const title=document.createElement(\"div\"),name=document.createElement(\"strong\"),button=document.createElement(\"button\"),close=document.createElement(\"button\");\n title.className=\"na-result-title\";name.className=\"na-result-name\";button.textContent=\"다음 라운드 ▶\";close.textContent=\"접기\";close.type=button.type=\"button\";\n box.append(title,name,button,close);document.body.append(box);\n const style=document.createElement(\"style\");style.textContent=`\n #na-round-result[hidden]{display:none!important}\n #na-round-result{position:fixed;z-index:9995;left:50%;bottom:clamp(12px,3vh,35px);transform:translateX(-50%);max-width:min(780px,95vw);width:max-content;box-sizing:border-box;padding:14px 24px;border:2px solid #f5ce81;border-radius:16px;background:linear-gradient(130deg,#253c32f7,#172a2df7);color:#fff5dc;text-align:center;box-shadow:0 8px 36px #0008;font:700 16px system-ui;display:flex;align-items:center;justify-content:center;gap:12px;flex-wrap:wrap}\n #na-round-result .na-result-title{color:#f5ce81}\n #na-round-result .na-result-name{font-size:clamp(22px,3vw,44px);line-height:1.15;overflow-wrap:anywhere;max-width:100%;color:#f8d995}\n #na-round-result button{padding:10px 15px;border:1px solid #f5ce81;border-radius:9px;font:800 15px system-ui;min-height:44px;background:#f5ce81;color:#183527;cursor:pointer}\n #na-round-result button:last-child{background:transparent;color:#fff5dc}\n #na-round-result[data-folded] .na-result-title,#na-round-result[data-folded] .na-result-name{display:none}\n `;document.head.append(style);\n let key=\"\",pressed=false;\n close.onclick=()=>{box.toggleAttribute(\"data-folded\");close.textContent=box.hasAttribute(\"data-folded\")?\"승자 보기\":\"접기\"};\n button.onclick=()=>{if(pressed)return;pressed=true;const parent=new URLSearchParams(location.search).get(\"heatParent\");if(parent&&/^[A-Z0-9]{4}$/.test(parent)){location.assign(\"/host?room=\"+parent+\"&menu=1\");return}client.nangmanNextRound();window.setTimeout(()=>{pressed=false},800)};\n client.subscribe(s=>{\n   const r=s.room?.currentRound,result=r?.nangmanResult;\n   if(!s.connected||!r||!result){box.hidden=true;key=\"\";return}\n   box.hidden=false;const k=s.room!.code+\":\"+r.roundNumber;\n   if(k!==key){key=k;pressed=false;box.removeAttribute(\"data-folded\");close.textContent=\"접기\";\n    const winners=result.winners;title.textContent=\"라운드 \"+r.roundNumber+\" · \"+(winners.length>1?\"공동 승리\":winners.length?\"🏆 승자\":\"경기 종료\");\n    name.textContent=winners.length?winners.map(w=>w.name).join(\" · \"):\"승자 없음\";\n    if(!matchMedia(\"(prefers-reduced-motion: reduce)\").matches)box.animate([{opacity:0,transform:\"translateX(-50%) scale(.85)\"},{opacity:1,transform:\"translateX(-50%) scale(1)\"}],{duration:320});\n   }\n   const game=s.room?.availableGames.find(g=>g.id===r.gameId);\n   const ready=s.room?.players.filter(p=>p.isReady).length??0,total=s.room?.players.length??0;\n   button.textContent=new URLSearchParams(location.search).has(\"heatParent\")?\"다음 조 경기 준비 ▶\":game?.roundCompletionMode===\"wait_for_ready\"?\"다음 라운드 준비 ▶\":ready<total?\"다음 라운드 · 준비 \"+ready+\"/\"+total:\"다음 라운드 ▶\";\n });\n}\n");
patch(bootstrap,'import { mountNangmanRemote }','import { mountNangmanRoundResult } from "./nangmanRoundResult.js";\nimport { mountNangmanRemote }');
patch(bootstrap,'  mountNangmanRemote(hostClient);','  mountNangmanRemote(hostClient);\n  mountNangmanRoundResult(hostClient);');
patch("apps/host/src/app/nangmanTournament.ts"," function draw(){"," const matchAudio=createEventAudio();\n const isTv=!document.body.classList.contains(\"na-remote-body\");\n if(isTv)window.addEventListener(\"pointerdown\",()=>{void matchAudio.enable()},{passive:true});\n const matchResult=document.createElement(\"section\");matchResult.id=\"na-match-result\";matchResult.hidden=true;matchResult.setAttribute(\"aria-live\",\"polite\");\n matchResult.style.cssText=isTv?\"position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:9989;max-width:90vw;background:#213d32f5;color:#ffe3a2;border:2px solid #f5ce81;border-radius:14px;box-shadow:0 6px 26px #0008;padding:16px 22px;text-align:center;font:800 clamp(18px,2vw,30px) system-ui\":\"background:#29463a;color:#ffe3a2;padding:12px;border-radius:10px;margin:8px 0\";\n const matchWinner=document.createElement(\"div\"),matchNext=document.createElement(\"button\"),matchClose=document.createElement(\"button\");\n matchNext.textContent=\"다음 조 경기 ▶\";matchClose.textContent=\"닫기\";matchNext.type=matchClose.type=\"button\";\n for(const b of [matchNext,matchClose])b.style.cssText=\"margin:8px 4px 0;padding:10px 14px;border:1px solid #f5ce81;background:#f5ce81;color:#182e27;border-radius:8px;font:800 14px system-ui;cursor:pointer\";\n matchResult.append(matchWinner,matchNext,matchClose);\n if(isTv)document.body.append(matchResult);else details.before(matchResult);\n let lastMatchKey=\"\";\n function dismissMatch(){matchResult.hidden=true;try{sessionStorage.setItem(\"na.last-match.\"+roomCode,lastMatchKey)}catch{}}\n matchClose.onclick=dismissMatch;\n matchNext.onclick=()=>{\n  dismissMatch();const current=bracket.querySelector<HTMLElement>(\"[data-current=true]\");\n  const link=current?.querySelector<HTMLAnchorElement>(\"a[href]\");if(isTv&&link){link.click();return}\n  details.open=true;const outer=details.closest(\"#na-remote > details\");if(outer instanceof HTMLDetailsElement)outer.open=true;\n  if(current)current.scrollIntoView({block:\"center\"});else details.scrollIntoView({block:\"start\"});\n };\n function updateMatchResult(){\n  if(!data){matchResult.hidden=true;lastMatchKey=\"\";return}\n  const match=data.stages.flatMap(st=>st.matches).filter(m=>m.winner&&!m.bye).at(-1);\n  const winner=match?.players.find(p=>p.id===match?.winner);if(!winner||!match)return;\n  const k=roomCode+\":\"+((data as State&{instance?:string}).instance??data.game)+\":\"+match.id+\":\"+winner.id;\n  if(k===lastMatchKey)return;lastMatchKey=k;\n  try{if(sessionStorage.getItem(\"na.last-match.\"+roomCode)===k)return}catch{}\n  matchWinner.textContent=(data.champion?\"🏆 최종 우승 · \":\"🏆 \"+match.id+\" 경기 승자 · \")+winner.name;\n  matchNext.textContent=data.champion?\"다음 종목 준비 ▶\":\"다음 조 경기 ▶\";matchResult.hidden=false;\n  if(isTv){matchAudio.play(\"fanfare\");if(!matchMedia(\"(prefers-reduced-motion: reduce)\").matches)matchResult.animate([{opacity:0,transform:\"translateX(-50%) scale(.85)\"},{opacity:1,transform:\"translateX(-50%) scale(1)\"}],{duration:300})}\n }\n function draw(){");
patch("apps/host/src/app/nangmanTournament.ts","  if(!data)return;\n  bracket.append(el(\"h3\",data.game","  updateMatchResult();\n  if(!data)return;\n  bracket.append(el(\"h3\",data.game");
patch("apps/host/src/app/nangmanTournament.ts","if(details.open&&s.connected)void request()","if(s.connected)void request()");
patch("apps/host/src/app/nangmanTournament.ts","if((details.open||ceremony.isOpen())&&!document.hidden)void request()","if(!document.hidden&&client.getState().connected)void request()");
