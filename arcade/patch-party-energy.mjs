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
writeFileSync("apps/host/src/app/nangmanRemote.ts","import { hasActiveRound } from \"@open-party-lab/protocol\";\nimport { resolveGameMinPlayers } from \"@open-party-lab/game-core\";\nimport { HostSocketClient, type HostAppState } from \"./hostSocketClient.js\";\nimport { requiresReadyAutoStart } from \"./roundStartPolicy.js\";\n\nexport function mountNangmanRemote(client: HostSocketClient, standalone=false): void {\n  const panel=document.createElement(\"section\");\n  panel.id=\"na-remote\";\n  panel.className=standalone?\"na-remote-page\":\"na-remote-dock\";\n  const style=document.createElement(\"style\");\n  style.textContent=`\n    #na-remote{font:600 15px system-ui;color:#fff5dc;box-sizing:border-box;background:#142d24;border:1px solid #829984;border-radius:14px;padding:12px}\n    #na-remote.na-remote-page{max-width:620px;margin:18px auto;padding:20px;min-height:0}\n    body.na-remote-body{background:#0e211b;overflow:auto;height:auto;min-height:100%}\n    #na-remote.na-remote-dock{position:fixed;bottom:12px;left:12px;z-index:10000;max-width:min(380px,calc(100% - 24px));max-height:calc(100% - 24px);overflow:auto;box-shadow:0 4px 20px #0006}\n    #na-remote summary{cursor:pointer;color:#f5ce81;font-weight:800;padding:5px}\n    #na-remote button,#na-remote select,#na-remote a{font:700 15px system-ui;box-sizing:border-box;min-height:44px;border-radius:8px;padding:10px;color:#fff5dc;background:#294b3c;border:1px solid #829984}\n    #na-remote button:disabled,#na-remote select:disabled{opacity:.46;cursor:default}\n    #na-remote button:enabled{cursor:pointer}\n    #na-remote button[data-op=\"start\"]{background:#f5ce81;color:#152c23}\n    #na-remote .na-remote-actions{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}\n    #na-remote select{width:100%;margin:8px 0}\n    #na-remote a{display:block;text-align:center;overflow-wrap:anywhere}\n    #na-remote [hidden]{display:none!important}\n    #na-remote .na-remote-status{line-height:1.6;overflow-wrap:anywhere}\n    #na-remote .na-remote-roster{margin:10px 0;font-size:13px;line-height:1.6;max-height:180px;overflow:auto}\n  `;\n  document.head.append(style);\n  panel.innerHTML='<details><summary>게임 진행자 조작</summary><div class=\"na-remote-status\" role=\"status\"></div><label>게임 선택<select aria-label=\"게임 선택\"></select></label><div class=\"na-remote-actions\"><button data-op=\"start\">게임 시작</button><button data-op=\"pause\">일시정지</button><button data-op=\"again\">다시 하기</button><button data-op=\"menu\">메뉴로 돌아가기</button><button data-op=\"abort\">경기 중단</button><button data-op=\"next\">다음 게임</button></div><div class=\"na-remote-roster\"></div><a class=\"na-remote-link\">휴대폰 관리자 접속</a><a class=\"na-remote-login\" hidden>관리자 로그인</a><p class=\"na-remote-status\">다시 하기는 같은 게임의 준비 단계로 돌아갑니다. 완료된 점수는 유지합니다.</p></details>';\n  if(standalone){document.body.classList.add(\"na-remote-body\");document.querySelector(\"#app\")?.remove();panel.querySelector(\"details\")!.open=true}\n  document.body.append(panel);\n  const status=panel.querySelector<HTMLElement>(\".na-remote-status\")!;\n  const roster=panel.querySelector<HTMLElement>(\".na-remote-roster\")!;\n  const select=panel.querySelector<HTMLSelectElement>(\"select\")!;\n  const link=panel.querySelector<HTMLAnchorElement>(\".na-remote-link\")!;\n  const login=panel.querySelector<HTMLAnchorElement>(\".na-remote-login\")!;\n  const requested=new URLSearchParams(location.search).get(\"room\")??\"\";\n  login.href=\"/nangman-admin?room=\"+encodeURIComponent(requested);\n  link.hidden=standalone;\n  let signature=\"\",pending=false;\n  function render(s:HostAppState){\n    const room=s.room,game=room?.availableGames.find(g=>g.id===room.selectedGameId);\n    const online=s.connected&&!!room,active=hasActiveRound(room),paused=!!room?.pausedBy;\n    status.textContent=(online?\"● 연결됨\":\"○ 연결 대기\")+\" · \"+(room?.code??requested)+\" · \"+(game?.displayName??\"게임 선택\")+\" · \"+(room?.players.length??0)+\"명\"+(paused?\" · 일시정지\":\"\")+(s.error?\" / \"+s.error:\"\");\n    login.hidden=online||!standalone;\n    if(room)link.href=\"/host?room=\"+encodeURIComponent(room.code)+\"&remote=1\";\n    const key=JSON.stringify(room?.availableGames.map(g=>[g.id,g.displayName,g.minPlayers,g.maxPlayers])??[]);\n    if(signature!==key){signature=key;select.replaceChildren(new Option(\"게임을 선택하세요\",\"\"),...(room?.availableGames??[]).map(g=>new Option(g.displayName+\" · \"+g.minPlayers+\"~\"+g.maxPlayers+\"명\",g.id)))}\n    select.value=room?.selectedGameId??\"\";\n    select.disabled=!online||active||pending;\n    roster.textContent=(room?.players??[]).map(p=>p.name+\" \"+p.score+\"점\"+(p.connected?\"\":\" (연결 끊김)\")).join(\" · \");\n    const canStart=!!game&&!!room&&room.players.length>=resolveGameMinPlayers(game,room.selectedGameSettings)&&!requiresReadyAutoStart(game);\n    for(const b of panel.querySelectorAll<HTMLButtonElement>(\"button[data-op]\")){\n      const op=b.dataset.op;\n      b.disabled=!online||pending||(op===\"start\"?active||!canStart:op===\"pause\"||op===\"abort\"?!active:op===\"again\"?!room?.currentRound||!game:op===\"next\"?active||!game||!room?.availableGames.length:op===\"menu\"?!game:false);\n      if(op===\"pause\")b.textContent=paused?\"이어하기\":\"일시정지\";\n    }\n  }\n  function allowed(){return !pending&&client.getState().connected}\n  function command(f:()=>void|Promise<void>){if(!allowed())return;pending=true;render(client.getState());Promise.resolve().then(f).catch(()=>{}).finally(()=>{pending=false;render(client.getState())})}\n  select.addEventListener(\"change\",()=>{const id=select.value;if(id)command(()=>client.selectGame(id))});\n  panel.addEventListener(\"click\",e=>{\n    const b=(e.target as HTMLElement).closest<HTMLButtonElement>(\"button[data-op]\");\n    if(!b||b.disabled||!allowed())return;\n    const s=client.getState(),room=s.room;if(!room)return;\n    const active=hasActiveRound(room),op=b.dataset.op;\n    if((op===\"abort\"||((op===\"menu\"||op===\"again\")&&active))&&!window.confirm(\"현재 경기를 중단할까요? 완료된 점수와 참가자는 유지됩니다.\"))return;\n    command(()=>{\n      if(op===\"start\")client.startRound();\n      if(op===\"pause\")client.nangmanPause(!room.pausedBy);\n      if(op===\"abort\"||op===\"again\")return client.nangmanReplay();\n      if(op===\"menu\")client.returnToGameSelection();\n      if(op===\"next\"){const i=room.availableGames.findIndex(g=>g.id===room.selectedGameId);const next=room.availableGames[(i+1)%room.availableGames.length];if(next)client.selectGame(next.id)}\n    });\n  });\n  client.subscribe(render);\n}\nexport function bootstrapNangmanRemote(code:string):void {\n const client=new HostSocketClient(location.origin,code);\n mountNangmanRemote(client,true);client.connect();\n}\n");
patch("apps/host/src/app/hostSocketClient.ts","  startRound(): void {","  nangmanPause(paused: boolean): void {\n    const room = this.state.room;\n    if (!room || !this.state.connected || !this.socket.connected || !hasActiveRound(room)) return;\n    this.socket.emit(\"round:pause\", { roomCode: room.code, paused });\n  }\n\n  async nangmanReplay(): Promise<void> {\n    const room = this.state.room;\n    if (!room?.selectedGameId || !room.currentRound || !this.state.connected || !this.socket.connected) return;\n    const gameId = room.selectedGameId;\n    await new Promise<void>((resolve) => {\n      this.socket.timeout(8000).emit(\"round:abort\", { roomCode: room.code }, (error, result) => {\n        if (error || !result?.ok) { this.updateState({error: error ? \"경기 중단 응답 시간 초과\" : result?.error ?? \"경기 중단 실패\"}); resolve(); return; }\n        if (result.data.room.selectedGameId !== gameId) { resolve(); return; }\n        this.updateState({room:result.data.room,game:null,sceneOverride:null,preferredLobbyScreen:\"catalog\",error:null});\n        resolve();\n      });\n    });\n  }\n\n  startRound(): void {");
patch("apps/host/src/main.ts",'import { bootstrapHostApp }', 'import { bootstrapNangmanRemote } from "./app/nangmanRemote.js";\nimport { bootstrapHostApp }');
patch("apps/host/src/main.ts",'    bootstrapHostApp(roomCode);','    if (hostedBuild && roomCode && /^[A-Z0-9]{4}$/.test(roomCode) && new URLSearchParams(location.search).get("remote") === "1") bootstrapNangmanRemote(roomCode);\n    else bootstrapHostApp(roomCode);');
patch(bootstrap,'import { mountNangmanCues }','import { mountNangmanRemote } from "./nangmanRemote.js";\nimport { mountNangmanCues }');
patch(bootstrap,'  mountHostShell(hostClient);','  mountHostShell(hostClient);\n  mountNangmanRemote(hostClient);');

// P6: shared tournament UI on the existing host remote; no game engine modification.
writeFileSync("apps/host/src/app/nangmanTournament.ts","import type {HostSocketClient} from \"./hostSocketClient.js\";\ntype Entrant={id:string;name:string};\ntype Match={id:string;players:Entrant[];winner:string|null;bye:boolean};\ntype State={revision:number;size:number;game:string;stages:{number:number;matches:Match[]}[];champion:Entrant|null};\nexport function mountNangmanTournament(parent:HTMLElement,client:HostSocketClient):void{\n const details=document.createElement(\"details\");details.id=\"na-tournament\";\n details.style.cssText=\"margin-top:12px;border-top:1px solid #829984;padding-top:10px\";\n details.innerHTML='<summary>토너먼트 · 2~4인</summary><p style=\"font-size:12px;line-height:1.6\">원본 게임에서 경기한 뒤 진행자가 승자를 확정합니다. 관전자는 기존 게임방에 남습니다. 외부 게임의 자동 연결·결과 수집은 아직 지원하지 않습니다.</p><form><label>경기 이름<input name=\"game\" maxlength=\"80\" required placeholder=\"예: 3D 카트 경주\"></label><label>한 경기 최대 인원<select name=\"size\"><option value=\"2\">2명</option><option value=\"3\">3명</option><option value=\"4\" selected>4명</option></select></label><p data-roster></p><button type=\"submit\">자동 조 편성</button></form><div role=\"status\" data-t-status></div><div data-bracket></div><button type=\"button\" data-reset hidden>토너먼트 초기화</button>';\n parent.append(details);\n const style=document.createElement(\"style\");style.textContent=\"#na-tournament input{box-sizing:border-box;width:100%;min-height:44px;border:1px solid #829984;background:#203b30;color:#fff5dc;border-radius:8px;padding:8px;font:inherit}#na-tournament [data-bracket]{max-height:min(65vh,640px);overflow:auto}#na-tournament article{border:1px solid #82998466;background:linear-gradient(135deg,#294b3c,#1b3329);border-radius:10px;padding:10px;margin:8px 0}#na-tournament article[data-current]{border:2px solid #f5ce81}#na-tournament article button{display:block;width:100%;margin-top:6px;text-align:left}#na-tournament h3{color:#f5ce81;margin:10px 0 4px}#na-tournament [data-champion]{font-size:22px;padding:16px;color:#f5ce81;border:2px solid #f5ce81;text-align:center;border-radius:12px}#na-tournament [data-t-status]{font-size:12px;margin:8px 0;min-height:16px}#na-tournament form label{display:block;margin:8px 0}\";document.head.append(style);\n const form=details.querySelector<HTMLFormElement>(\"form\")!,status=details.querySelector<HTMLElement>(\"[data-t-status]\")!,bracket=details.querySelector<HTMLElement>(\"[data-bracket]\")!,reset=details.querySelector<HTMLButtonElement>(\"[data-reset]\")!,roster=details.querySelector<HTMLElement>(\"[data-roster]\")!;\n let data:State|null=null,roomCode=\"\",busy=false,loaded=false,paintKey=\"\",serial=0;\n function el(tag:string,value:string){const n=document.createElement(tag);n.textContent=value;return n}\n function draw(){\n  const room=client.getState().room;\n  const online=client.getState().connected&&!!room&&room.code===roomCode;\n  roster.textContent=\"접속 참가자 \"+(room?.players.filter(p=>p.connected).length??0)+\"명 · 현재 연결된 참가자로 편성\";\n  form.hidden=!!data&&!data.champion;\n  form.querySelector<HTMLButtonElement>(\"button\")!.disabled=!online||!loaded||busy||(room?.players.filter(p=>p.connected).length??0)<2;\n  reset.hidden=!data;reset.disabled=busy||!online||!loaded;\n  const key=JSON.stringify([data,online,busy,loaded]);\n  if(key===paintKey)return;paintKey=key;bracket.replaceChildren();\n  if(!data)return;\n  bracket.append(el(\"h3\",data.game+\" · 최대 \"+data.size+\"명\"));\n  if(data.champion){const winner=el(\"div\",\"🏆 우승 · \"+data.champion.name);winner.dataset.champion=\"true\";bracket.append(winner)}\n  const latest=data.stages[data.stages.length-1];\n  const current=latest.matches.find(m=>m.winner===null);\n  for(const stage of data.stages){\n   const final=stage.matches.length===1;\n   bracket.append(el(\"h3\",final?\"결승전\":stage.number===1?\"예선\":\"진출 \"+stage.number+\"라운드\"));\n   for(const match of stage.matches){\n    const card=el(\"article\",\"\");card.dataset.matchId=match.id;\n    const active=stage===latest&&match===current&&!data.champion;\n    if(active)card.dataset.current=\"true\";\n    card.append(el(\"strong\",(active?\"▶ 현재 경기 · \":\"\")+match.id+\" · \"+match.players.length+\"명\"+(match.bye?\" · 부전승\":\"\")));\n    for(const p of match.players){\n     if(active){const b=document.createElement(\"button\");b.type=\"button\";b.textContent=p.name+\" · 승자 확정\";b.disabled=busy||!online||!loaded;b.addEventListener(\"click\",()=>{if(confirm(p.name+\" 님을 승자로 확정할까요?\"))void request({action:\"winner\",match:match.id,winner:p.id})});card.append(b)}\n     else card.append(el(\"p\",p.name+(match.winner===p.id?\" ✓ 진출\":\"\")));\n    }\n    if(active)card.append(el(\"small\",\"재경기는 결과를 확정하지 않고 원본 게임을 다시 실행하세요.\"));\n    bracket.append(card);\n   }\n  }\n }\n async function request(action?:Record<string,unknown>){\n  if(!roomCode||busy||!client.getState().connected)return;\n  const code=roomCode,id=++serial;busy=true;draw();\n  try{\n   const response=await fetch(\"/nangman-tournament/\"+encodeURIComponent(code),action?{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},body:JSON.stringify({...action,revision:data?.revision??0}),cache:\"no-store\"}:{cache:\"no-store\"});\n   const result=await response.json() as {tournament?:State|null;error?:string};\n   if(id!==serial||code!==roomCode)return;\n   if(!response.ok){status.textContent=result.error??\"토너먼트 요청 실패\";if(response.status===409)loaded=false;return}\n   data=result.tournament??null;loaded=true;status.textContent=\"\";\n  }catch{if(id===serial)status.textContent=\"연결을 확인하세요.\"}\n  finally{if(id===serial){busy=false;draw()}}\n }\n client.subscribe(s=>{\n  const code=s.room?.code??\"\";\n  if(code!==roomCode){roomCode=code;serial++;busy=false;data=null;loaded=false;paintKey=\"\";if(details.open&&s.connected)void request()}\n  draw();\n });\n details.addEventListener(\"toggle\",()=>{if(details.open)void request()});\n window.setInterval(()=>{if(details.open&&!document.hidden)void request()},3000);\n form.addEventListener(\"submit\",e=>{\n  e.preventDefault();const room=client.getState().room;if(!room||!loaded)return;\n  const values=new FormData(form);\n  const players=room.players.filter(p=>p.connected).map(p=>({id:p.id,name:p.name}));\n  void request({action:\"create\",size:Number(values.get(\"size\")),game:String(values.get(\"game\")??\"\"),players});\n });\n reset.addEventListener(\"click\",()=>{if(confirm(\"이 토너먼트의 모든 대진과 결과를 초기화할까요?\"))void request({action:\"reset\"})});\n draw();\n}\n");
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
