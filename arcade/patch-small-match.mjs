// P17: isolate native small-match games without altering original engines/caps.
import {readFileSync,writeFileSync} from "node:fs";
function patch(p,a,b){const s=readFileSync(p,"utf8");if(s.split(a).length!==2)throw Error("Small-match anchor "+p+" "+a.slice(0,80));writeFileSync(p,s.replace(a,b))}
const root="apps/server/src/";
writeFileSync(root+"rooms/nangmanSmallMatch.ts",`import type {RoomRecord} from "./roomStore.js";
export type SmallGame="air-hockey"|"drift-racer";
const modes=new WeakMap<RoomRecord,SmallGame>();
export function parseSmallMode(name:string):SmallGame|undefined{
 return name==="NANGMAN HEAT:air-hockey"?"air-hockey":name==="NANGMAN HEAT:drift-racer"?"drift-racer":undefined;
}
export function setSmallMode(room:RoomRecord,id:SmallGame){modes.set(room,id)}
export function smallMode(room:RoomRecord){return modes.get(room)}
export function roomLimit(room:RoomRecord){return smallMode(room)==="air-hockey"?2:smallMode(room)==="drift-racer"?4:15}
export function allowsGame(room:RoomRecord,id:string|null){const mode=smallMode(room);return id===null|| (mode?id===mode:id!=="air-hockey"&&id!=="drift-racer")}
`);
const socket=root+"network/socket/registerSocketHandlers.ts";
patch(socket,'import { now } from "../../core/time/now.js";','import { now } from "../../core/time/now.js";\nimport {parseSmallMode,setSmallMode,roomLimit,allowsGame} from "../../rooms/nangmanSmallMatch.js";');
patch(socket,'      const hostName = payload.hostName?.trim() || "Host";','      const requestedName = payload.hostName?.trim() || "Host";\n      const heatMode=parseSmallMode(requestedName);\n      const hostName=heatMode?"낭만오락실 경기 진행자":requestedName;');
patch(socket,'      leavePreviousIdentity(socket, "host", room.code);','      if(heatMode&&!requestedRoomCode){setSmallMode(room,heatMode);gameRuntime.selectGame(room,heatMode)}\n      leavePreviousIdentity(socket, "host", room.code);');
patch(socket,'room.players.size >= 15 &&','room.players.size >= roomLimit(room) &&');
patch(socket,'게임방은 최대 15명입니다.','게임방 정원을 확인하세요.');
patch(socket,'        gameRuntime.selectGame(room, payload.gameId);','        if(!allowsGame(room,payload.gameId))throw Error("Game unavailable in this room");\n        gameRuntime.selectGame(room, payload.gameId);');
const broadcaster=root+"game-engine/stateBroadcaster.ts";
patch(broadcaster,'import type { RoomRecord } from "../rooms/roomStore.js";','import type { RoomRecord } from "../rooms/roomStore.js";\nimport {allowsGame} from "../rooms/nangmanSmallMatch.js";');
patch(broadcaster,'this.gameRegistry.listAvailableGames(room.language, room.gameSettingsByGameId));','this.gameRegistry.listAvailableGames(room.language, room.gameSettingsByGameId).filter(game=>allowsGame(room,game.id)));');
// Landing explicitly creates a separate room only on administrator click.
const landing="apps/host/src/app/hostedLanding.ts";
patch(landing,'  const createButton = app.querySelector<HTMLButtonElement>(".hosted-create");','  const requestedHeat=new URLSearchParams(window.location.search).get("small");\n  const heatMode=requestedHeat==="air-hockey"||requestedHeat==="drift-racer"?requestedHeat:null;\n  const createButton = app.querySelector<HTMLButtonElement>(".hosted-create");');
patch(landing,'    socket.emit("room:create", { hostName: "Hosted Screen", language },','    socket.emit("room:create", { hostName: heatMode?"NANGMAN HEAT:"+heatMode:"Hosted Screen", language },');
patch(landing,'  renderLanguage();\n}',`  renderLanguage();
  if(heatMode&&createButton){
    const name=heatMode==="air-hockey"?"3D 에어하키 · 2인":"3D 드리프트 레이서 · 최대 4인 (시험)";
    createButton.replaceChildren();
    const title=document.createElement("span");title.textContent=name+" 경기방 만들기";
    const hint=document.createElement("small");hint.textContent="기존 대기실과 별도의 QR 경기방 · 이번 조만 입장";
    createButton.append(title,hint);
  }
}`);
const shell="apps/host/src/shell/hostShell.ts";
patch(shell,'room.availableGames.length + "개 게임 · 최대 15명"','room.availableGames.length + "개 게임 · 최대 "+Math.max(0,...room.availableGames.map(g=>g.maxPlayers))+"명"');
patch(shell,'} / 15</span>','} / ${Math.max(0,...room.availableGames.map(g=>g.maxPlayers))}</span>');
// P17 native presets and active match link. No automatic transfer or name mapping.
const tournament="apps/host/src/app/nangmanTournament.ts";
patch(tournament,' parent.append(details);',` parent.append(details);
 const native=document.createElement("section");native.style.cssText="padding:10px;background:#254b48;border-radius:10px;margin:8px 0";
 native.innerHTML='<strong>원본 3D 게임 · 시험 경기</strong><p>현재 조만 별도 QR로 입장합니다. 기존 대기실은 그대로 둡니다.</p><button type="button" data-native-preset="air-hockey">에어하키 · 2인</button><button type="button" data-native-preset="drift-racer">드리프트 레이서 · 4인</button>';
 details.insertBefore(native,details.querySelector("form"));
 native.querySelectorAll<HTMLButtonElement>("[data-native-preset]").forEach(button=>button.addEventListener("click",()=>{
   const hockey=button.dataset.nativePreset==="air-hockey";
   details.querySelector<HTMLInputElement>('[name="game"]')!.value=hockey?"3D 에어하키":"3D 드리프트 레이서";
   details.querySelector<HTMLSelectElement>('[name="size"]')!.value=hockey?"2":"4";
 }));
`);
patch(tournament,'    if(active)card.append(el("small","재경기는 결과를 확정하지 않고 원본 게임을 다시 실행하세요."));',`    if(active){
     const id=data.game==="3D 에어하키"?"air-hockey":data.game==="3D 드리프트 레이서"?"drift-racer":null;
     if(id){
      const link=document.createElement("a");link.href="/?small="+id;link.target="_self";
      link.textContent="현재 조 전용 경기방 열기";link.style.cssText="display:block;color:#f5ce81;padding:12px 0;font-weight:800";
      card.append(link,el("small","이번 조 "+match.players.map(p=>p.name).join(", ")+"만 새 QR로 입장. 원래 대기실은 기존 탭에서 유지합니다. 결과는 대진표에 직접 입력하세요."));
     }
     card.append(el("small","재경기는 결과를 확정하지 않고 원본 게임을 다시 실행하세요."));
    }`);

 // P18: native heat bindings and server-authoritative results; no client-supplied ranks.
 const nativePath=root+"rooms/nangmanSmallMatch.ts";
 patch(nativePath,'import type {RoomRecord} from "./roomStore.js";',`import type {RoomRecord} from "./roomStore.js";
 import {getNativeHeat,nativeHeatCurrent,commitNativeHeat,publishExternalInvitation,type NativeHeat} from "../network/socket/nangmanAdmin.js";
 type Binding={parent:RoomRecord;heat:NativeHeat;devices:Map<string,string>};
 const bindings=new WeakMap<RoomRecord,Binding>();
 const roomsByMatch=new WeakMap<NativeHeat["match"],RoomRecord>();
 export function parseBoundHeat(name:string){
  const m=/^NANGMAN HEAT:(air-hockey|drift-racer|flatterfluff|chaos-kommando):([A-Z0-9]{4}):(\\d+):(\\d+-\\d+):([a-f0-9-]{36})$/.exec(name);
  if(!m)return undefined;
  return {game:m[1] as "air-hockey"|"drift-racer"|"flatterfluff"|"chaos-kommando",code:m[2],revision:Number(m[3]),match:m[4],instance:m[5]};
 }
 export function prepareBinding(parent:RoomRecord,request:NonNullable<ReturnType<typeof parseBoundHeat>>):Binding|undefined{
  const heat=getNativeHeat(parent.code,request.revision,request.match,request.game,request.instance);
  if(!heat)return;
  const devices=new Map<string,string>();
  for(const member of heat.match.players){const player=parent.players.get(member.id);if(!player||devices.has(player.deviceId))return;devices.set(player.deviceId,player.id)}
  return {parent,heat,devices};
 }
 export function existingHeat(binding:Binding){return roomsByMatch.get(binding.heat.match)}
 export function bindHeat(room:RoomRecord,binding:Binding){
  bindings.set(room,binding);roomsByMatch.set(binding.heat.match,room);
  const url=new URL(room.joinUrl);url.searchParams.set("heatParent",binding.parent.code);
  publishExternalInvitation({parent:binding.parent,ids:binding.heat.match.players.map(p=>p.id),game:binding.heat.game,valid:()=>nativeHeatCurrent(binding.parent.code,binding.heat)&&binding.heat.match.players.every(p=>binding.parent.players.has(p.id))},url.href,()=>room.hostSocketIds.size>0&&!room.currentRound);
 }
 export function canJoinHeat(room:RoomRecord,deviceId:string){const b=bindings.get(room);return !b||(nativeHeatCurrent(b.parent.code,b.heat)&&b.devices.has(deviceId))}
 export function canStartHeat(room:RoomRecord){
  const b=bindings.get(room);if(!b)return true;
  return nativeHeatCurrent(b.parent.code,b.heat)&&room.players.size===b.devices.size&&[...room.players.values()].every(p=>p.connected&&b.devices.has(p.deviceId));
 }
 export function collectHeat(room:RoomRecord){
  const b=bindings.get(room),round=room.currentRound;
  if(!b||!round||round.phase!=="finished"||round.gameId!==b.heat.game||round.scoreCommittedAt===null||!nativeHeatCurrent(b.parent.code,b.heat))return false;
  const byId=new Map([...room.players.values()].map(p=>[p.id,b.devices.get(p.deviceId)]));
  if(byId.size!==b.devices.size||[...byId.values()].some(id=>!id))return false;
  const state=round.state as {winnerPlayerId?:string;racers?:{playerId:string;rank:number;isBot:boolean}[]};
  let ids:string[];
  if(b.heat.game==="air-hockey"){
   if(!state.winnerPlayerId||!byId.has(state.winnerPlayerId))return false;
   ids=[state.winnerPlayerId,...[...byId.keys()].filter(id=>id!==state.winnerPlayerId)];
  }else if(b.heat.game==="flatterfluff"||b.heat.game==="chaos-kommando"){
   // Only completed, server-authoritative state. Raw target points avoid rounded medal deltas.
   const score=new Map<string,number>();
   if(b.heat.game==="flatterfluff"){
    const players=(round.state as {mode?:string;remainingMs?:number;players?:{playerId:string;score:number}[]});
    if(players.mode!=="timed"||players.remainingMs!==0||!Array.isArray(players.players)||players.players.length!==byId.size)return false;
    for(const p of players.players){if(!byId.has(p.playerId)||score.has(p.playerId)||!Number.isFinite(p.score)||p.score<0)return false;score.set(p.playerId,p.score)}
   }else{
    // Original elimination winner takes precedence; remaining places use committed game points.
    if(!state.winnerPlayerId||!byId.has(state.winnerPlayerId))return false;
    for(const e of round.scoreEntries){if(!byId.has(e.playerId)||score.has(e.playerId)||!Number.isFinite(e.delta)||e.delta<0)return false;score.set(e.playerId,e.delta)}
   }
   if(score.size!==byId.size)return false;
   const winner=b.heat.game==="chaos-kommando"?state.winnerPlayerId:undefined;
   const rest=[...score].filter(([id])=>id!==winner).sort((a,b)=>b[1]-a[1]);
   // Equal points or a draw require replay or explicit administrator resolution.
   if(new Set(rest.map(([,v])=>v)).size!==rest.length)return false;
   ids=[...(winner?[winner]:[]),...rest.map(([id])=>id)];
  }else{
   const racers=(state.racers??[]).filter(r=>!r.isBot);
   if(racers.length!==byId.size||racers.some(r=>!byId.has(r.playerId)||!Number.isInteger(r.rank)||r.rank<1)||new Set(racers.map(r=>r.rank)).size!==racers.length)return false;
   ids=[...racers].sort((a,b)=>a.rank-b.rank).map(r=>r.playerId);
  }
  return commitNativeHeat(b.parent.code,b.heat,ids.map(id=>byId.get(id)!));
 }`);
 patch(nativePath,'return smallMode(room)==="air-hockey"?2:smallMode(room)==="drift-racer"?4:15','return bindings.get(room)?.devices.size??(smallMode(room)==="air-hockey"?2:smallMode(room)==="drift-racer"?4:15)');
 patch(socket,'parseSmallMode,setSmallMode,roomLimit,allowsGame','parseSmallMode,setSmallMode,roomLimit,allowsGame,parseBoundHeat,prepareBinding,existingHeat,bindHeat,canJoinHeat,canStartHeat');
 patch(socket,'      const heatMode=parseSmallMode(requestedName);','      const boundRequest=parseBoundHeat(requestedName);\n      const heatMode=boundRequest?.game??parseSmallMode(requestedName);\n      if(requestedName.startsWith("NANGMAN HEAT:")&&!heatMode){ack(ackError("경기방 링크를 다시 열어 주세요."));return;}');
 patch(socket,'      const existingRoom = requestedRoomCode ? roomManager.getRoom(requestedRoomCode) : undefined;',`      const parent=boundRequest?roomManager.getRoom(boundRequest.code):undefined;
      if((requestedRoomCode&&!canHost(socket.handshake.headers.cookie,requestedRoomCode))||(boundRequest&&!canHost(socket.handshake.headers.cookie,boundRequest.code))){ack(ackError("진행자 전용 링크가 필요합니다."));return;}
      const binding=parent&&boundRequest?prepareBinding(parent,boundRequest):undefined;
      if(boundRequest&&(!binding||requestedRoomCode)){ack(ackError("현재 조와 참가 명단을 확인하세요."));return;}
      const previousHeat=binding?existingHeat(binding):undefined;
      const reusableHeat=previousHeat&&roomManager.getRoom(previousHeat.code)===previousHeat?previousHeat:undefined;
      const existingRoom = requestedRoomCode ? roomManager.getRoom(requestedRoomCode) : undefined;`);
 patch(socket,'      if (!requestedRoomCode || createLocalPrimaryRoom) {','      if ((!requestedRoomCode || createLocalPrimaryRoom)&&!reusableHeat) {');
 patch(socket,'      const room = requestedRoomCode && !createLocalPrimaryRoom\n        ? existingRoom\n        : roomManager.createRoom(hostName, normalizeLanguage(payload.language));','      const room = reusableHeat??(requestedRoomCode && !createLocalPrimaryRoom\n        ? existingRoom\n        : roomManager.createRoom(hostName, normalizeLanguage(payload.language)));');
 patch(socket,'      if(heatMode&&!requestedRoomCode){setSmallMode(room,heatMode);gameRuntime.selectGame(room,heatMode)}','      if(heatMode&&!requestedRoomCode&&!reusableHeat){setSmallMode(room,heatMode);if(binding)bindHeat(room,binding);gameRuntime.selectGame(room,heatMode)}');
 patch(socket,'      const existingPlayer = [...room.players.values()].find((player) => player.deviceId === payload.deviceId);',`      if(!canJoinHeat(room,payload.deviceId)||socket.data.role==="controller"&&socket.data.roomCode!==room.code&&parseSmallMode(room.hostName)!==undefined){ack(ackError("이번 조 참가자만 새 탭에서 입장하세요."));return;}
      const existingPlayer = [...room.players.values()].find((player) => player.deviceId === payload.deviceId);`);
 // Do not move a participant's existing main-room socket into a heat.
 patch(socket,'parseSmallMode(room.hostName)!==undefined','roomLimit(room)<15');
 patch(socket,'    roomManager.clearPause(room);\n    const startedState = gameRuntime.startRound(room);','    if(!canStartHeat(room))return false;\n    roomManager.clearPause(room);\n    const startedState = gameRuntime.startRound(room);');
 patch(broadcaster,'import {allowsGame} from "../rooms/nangmanSmallMatch.js";','import {allowsGame,collectHeat} from "../rooms/nangmanSmallMatch.js";');
 patch(broadcaster,'  createRoomSnapshot(room: RoomRecord) {','  createRoomSnapshot(room: RoomRecord) {\n    collectHeat(room);');
 patch(landing,'  const requestedHeat=new URLSearchParams(window.location.search).get("small");','  const heatParams=new URLSearchParams(window.location.search);\n  const requestedHeat=heatParams.get("small");');
 patch(landing,'hostName: heatMode?"NANGMAN HEAT:"+heatMode:"Hosted Screen"','hostName: heatMode?"NANGMAN HEAT:"+heatMode+(heatParams.has("parent")?":"+heatParams.get("parent")+":"+heatParams.get("revision")+":"+heatParams.get("match")+":"+heatParams.get("instance"):""):"Hosted Screen"');
 patch(tournament,'link.href="/?small="+id;','link.href="/?"+new URLSearchParams({small:id,parent:roomCode,revision:String(data.revision),match:match.id,instance:data.instance}).toString();');
 patch(tournament,'결과는 대진표에 직접 입력하세요.','기존 휴대폰의 경기 참가 버튼으로 입장하면 종료 결과가 자동 반영됩니다. 수동 확정은 예외용입니다.');

patch(tournament,'type State={revision:number;','type State={instance:string;revision:number;');

// P22: QR room sessions are separate across tabs, while device identity is shared.
// Keep the upstream legacy session for direct /controller visits and migrate only matching QR rooms.
const deviceSession="apps/controller/src/app/deviceSession.ts";
patch(deviceSession,'const reconnectTokenKey = "open-party-lab.reconnect-session";',`const reconnectTokenKey = "open-party-lab.reconnect-session";
const qrRoom = readPrefilledRoomCode();
let roomScope = /^[A-Z0-9]{4}$/.test(qrRoom) ? qrRoom : "";
const sessionKey = () => roomScope ? reconnectTokenKey + ":" + roomScope : reconnectTokenKey;`);
patch(deviceSession,'  const rawValue = window.localStorage.getItem(reconnectTokenKey);',`  const rawValue = window.localStorage.getItem(sessionKey()) ?? (roomScope ? window.localStorage.getItem(reconnectTokenKey) : null);`);
patch(deviceSession,'    return JSON.parse(rawValue) as StoredControllerSession;',`    const session = JSON.parse(rawValue) as StoredControllerSession;
    return session && (!roomScope || session.roomCode === roomScope) ? session : null;`);
patch(deviceSession,'  window.localStorage.setItem(reconnectTokenKey, JSON.stringify(session));',`  if(roomScope)roomScope=session.roomCode;
  window.localStorage.setItem(sessionKey(), JSON.stringify(session));`);
patch(deviceSession,'  window.localStorage.removeItem(reconnectTokenKey);',`  if(roomScope){
    const legacy=window.localStorage.getItem(reconnectTokenKey);
    try{if(legacy&&JSON.parse(legacy)?.roomCode===roomScope)window.localStorage.removeItem(reconnectTokenKey)}catch{}
  }
  window.localStorage.removeItem(sessionKey());`);
patch(deviceSession,'  clearReconnectToken();\n  clearDeviceId();','  clearReconnectToken();\n  if(!roomScope)clearDeviceId();');
patch(deviceSession,'export function rotateDeviceId(): string {','export function rotateDeviceId(): string {\n  if(roomScope)return getOrCreateDeviceId();');

// P27: capture normal round results at the server's score-commit boundary, not browser events.
patch(socket,'import { isAdmin, allowAdmission } from "./nangmanAdmin.js";','import { isAdmin, allowAdmission, initializeEventHistory } from "./nangmanAdmin.js";');
patch(socket,'      leavePreviousIdentity(socket, "host", room.code);','      if(!reusableHeat&&(!requestedRoomCode||createLocalPrimaryRoom))initializeEventHistory(room);\n      leavePreviousIdentity(socket, "host", room.code);');
const transition=root+"game-engine/gameTransitionService.ts";
patch(transition,'import type { RoomRecord } from "../rooms/roomStore.js";','import type { RoomRecord } from "../rooms/roomStore.js";\nimport { archiveCommittedRound } from "../network/socket/nangmanAdmin.js";');
patch(transition,'        this.roundManager.commitScore(room, scoreEntries, now);','        this.roundManager.commitScore(room, scoreEntries, now);\n        archiveCommittedRound(room,context.selectedGame.displayName);');

// P30: distinguish an unavailable room from transport failure, without auto-creating a replacement.
patch(socket,"      if (!room) {\n        ack(ackError(socketText(normalizeLanguage(payload.language)).roomCodeNotFound));\n        return;\n      }\n\n      if(heatMode&&!requestedRoomCode&&!reusableHeat){setSmallMode(room,heatMode);if(binding)bindHeat(room,binding);gameRuntime.selectGame(room,heatMode)}","      if (!room) {\n        ack(ackError(\"NANGMAN_ROOM_GONE\"));\n        return;\n      }\n\n      if(heatMode&&!requestedRoomCode&&!reusableHeat){setSmallMode(room,heatMode);if(binding)bindHeat(room,binding);gameRuntime.selectGame(room,heatMode)}");
const hostClient="apps/host/src/app/hostSocketClient.ts";
patch(hostClient,'  connected: boolean;','  connected: boolean;\n  roomUnavailable?: boolean;');
patch(hostClient,'  private requestHostRoom(): void {','  retryHostRoom():void {\n    if(this.socket.connected)this.requestHostRoom();else this.socket.connect();\n  }\n\n  private requestHostRoom(): void {');
patch(hostClient,'      if (!result.ok) {\n        this.updateState({ error: result.error });\n        return;\n      }\n\n      writeStoredHostLanguage(result.data.room.language);\n      this.updateState({\n        connected: true,',`      if (!result.ok) {
        if(result.error==="NANGMAN_ROOM_GONE"){
          this.updateState({connected:false,roomUnavailable:true,room:null,game:null,scoreboard:null,error:"기존 게임방이 종료되었거나 서버가 재시작되었습니다."});
        }else this.updateState({connected:false,error:result.error});
        return;
      }

      writeStoredHostLanguage(result.data.room.language);
      this.updateState({
        connected: true,`);
patch(hostClient,'        connected: true,\n        room: result.data.room,','        connected: true,\n        roomUnavailable:false,\n        room: result.data.room,');

// P30: recovery display and local best-effort copy of server-confirmed results.
writeFileSync("apps/host/src/app/connectionOverlay.ts","import type {HostSocketClient} from \"./hostSocketClient.js\";\n// Local emergency copy of completed records only; not a game-state restore.\nconst backupKey=\"nangman.completed-results.backup\";\ntype Backup={roomCode:string;savedAt:number;results:{roomCode:string;records:unknown[]}};\nfunction readBackups():Backup[]{\n try{const a=JSON.parse(localStorage.getItem(backupKey)??\"[]\");return Array.isArray(a)?a.filter(b=>b&&typeof b.roomCode===\"string\"&&Number.isFinite(b.savedAt)&&Array.isArray(b.results?.records)&&b.results.roomCode===b.roomCode).slice(0,3):[]}catch{return []}\n}\nexport function mountConnectionOverlay(client:HostSocketClient):()=>void{\n const requested=new URLSearchParams(location.search).get(\"room\")??\"\";\n let knownCode=requested, busy=false,lastFetch=0,disposed=false;\n const overlay=document.createElement(\"section\");overlay.id=\"na-recovery\";overlay.hidden=true;\n overlay.style.cssText=\"position:fixed;inset:0;z-index:30000;display:grid;place-items:center;padding:20px;background:#10251feb;color:#fff5dc;font:600 16px system-ui;overflow:auto\";\n overlay.innerHTML='<style>#na-recovery[hidden],#na-recovery [hidden]{display:none!important}#na-recovery article{width:min(580px,100%);box-sizing:border-box;padding:clamp(20px,4vw,42px);background:#213f34;border:1px solid #d9b775;border-radius:20px;box-shadow:0 10px 35px #0008}#na-recovery h1{font-size:clamp(24px,4vw,40px);margin:12px 0;color:#f7db9e}#na-recovery p{line-height:1.6;overflow-wrap:anywhere}#na-recovery .na-recovery-buttons{display:flex;flex-wrap:wrap;gap:8px}#na-recovery button,#na-recovery a{min-height:44px;box-sizing:border-box;padding:12px 16px;border:1px solid #b9ac84;border-radius:9px;font:700 14px system-ui;background:#345849;color:#fff5dc;text-decoration:none;cursor:pointer}#na-recovery button:disabled{opacity:.5}#na-recovery [data-retry]{background:#f5ce81;color:#152c23}</style><article><p>낭만오락실 · 연결 복구</p><h1 data-recovery-title role=\"status\" aria-live=\"polite\"></h1><p data-recovery-detail></p><p data-recovery-backup></p><div class=\"na-recovery-buttons\"><button type=\"button\" data-retry>다시 연결</button><a href=\"/nangman-admin\" data-login hidden>관리자 다시 로그인</a><a href=\"/\" data-new-room>대기실로 돌아가기</a><button type=\"button\" data-save-backup hidden>최근 경기 기록 저장</button></div></article>';\n document.body.append(overlay);\n const get=<T extends HTMLElement>(s:string)=>overlay.querySelector<T>(s)!;\n const title=get(\"[data-recovery-title]\"),detail=get(\"[data-recovery-detail]\"),info=get(\"[data-recovery-backup]\"),retry=get<HTMLButtonElement>(\"[data-retry]\"),save=get<HTMLButtonElement>(\"[data-save-backup]\"),login=get<HTMLAnchorElement>(\"[data-login]\");\n let currentBackup:Backup|undefined;\n function render(){\n  const s=client.getState();if(s.room)knownCode=s.room.code;\n  overlay.hidden=s.connected&&!!s.room;\n  if(overlay.hidden)return;\n  const gone=!!s.roomUnavailable;\n  overlay.dataset.recovery=gone?\"room-gone\":\"reconnecting\";\n  title.textContent=gone?\"기존 게임방이 없습니다\":\"서버에 다시 연결 중\";\n  detail.textContent=gone?\"방 \"+knownCode+\"는 서버에서 더 이상 찾을 수 없습니다. 재시작 또는 방 만료 가능성이 있습니다. 기존 참가 QR은 복구되지 않습니다. 대기실로 돌아가 새 방을 만들면 참가자에게 새 QR을 안내해야 합니다.\":\"인터넷 연결을 확인하세요. 같은 게임방으로 자동 재접속을 시도합니다. 연결이 복구될 때까지 새 방을 만들거나 경기를 다시 시작하지 마세요.\"+(s.error?\" (\"+s.error+\")\":\"\");\n  login.hidden=!s.error||!s.error.includes(\"관리자\");\n  login.href=\"/nangman-admin?room=\"+encodeURIComponent(knownCode);\n  currentBackup=readBackups().find(b=>b.roomCode===knownCode);\n  save.hidden=!currentBackup;\n  info.textContent=currentBackup?\"이 기기의 최근 확정 경기 백업: \"+new Date(currentBackup.savedAt).toLocaleString(\"ko-KR\")+\" · \"+currentBackup.results.records.length+\"건. 서버에 자동 복원되지는 않습니다.\":\"이 기기에 저장된 해당 방의 경기 기록 백업이 없습니다.\";\n }\n async function backup(){\n  const s=client.getState(),code=s.room?.code;\n  if(disposed||busy||!s.connected||!code||document.hidden||s.room?.currentRound?.phase===\"playing\"||Date.now()-lastFetch<5000)return;\n  lastFetch=Date.now();busy=true;\n  try{\n   const response=await fetch(\"/nangman-tournament/\"+encodeURIComponent(code)+\"?results=1\",{cache:\"no-store\"});\n   if(!response.ok)return;\n   const value=await response.json();\n   if(disposed||!client.getState().connected||client.getState().room?.code!==code||value.results?.roomCode!==code||!Array.isArray(value.results?.records)||!value.results.records.length)return;\n   const record={roomCode:code,savedAt:Date.now(),results:value.results};\n   const next=[record,...readBackups().filter(b=>b.roomCode!==code)].slice(0,3);\n   const raw=JSON.stringify(next);\n   if(raw.length<=900000){try{localStorage.setItem(backupKey,raw)}catch{}}\n  }catch{}finally{busy=false}\n }\n retry.addEventListener(\"click\",()=>{client.retryHostRoom();retry.disabled=true;window.setTimeout(()=>{retry.disabled=false},1200)});\n get(\"[data-new-room]\").addEventListener(\"click\",e=>{if(!client.getState().roomUnavailable&&!confirm(\"기존 방으로 재접속 중입니다. 대기실로 돌아갈까요?\"))e.preventDefault()});\n save.addEventListener(\"click\",()=>{\n  if(!currentBackup)return;\n  const url=URL.createObjectURL(new Blob([JSON.stringify(currentBackup.results,null,2)],{type:\"application/json\"}));\n  const a=document.createElement(\"a\");a.href=url;a.download=\"nangman-recovery-\"+currentBackup.roomCode+\".json\";document.body.append(a);a.click();a.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000);\n });\n const unsubscribe=client.subscribe(()=>{render();void backup()});\n const timer=window.setInterval(()=>void backup(),5000);\n return()=>{disposed=true;unsubscribe();clearInterval(timer);overlay.remove()};\n}\n");
patch(hostClient,'      if (import.meta.env.VITE_OPEN_PARTY_LAB_HOSTED === "1") {\n        window.location.replace(`/?closed=${encodeURIComponent(reason)}`);\n      }','      if (import.meta.env.VITE_OPEN_PARTY_LAB_HOSTED === "1") {\n        this.updateState({connected:false,roomUnavailable:true,error:message});\n      }');
const recoveryRemote="apps/host/src/app/nangmanRemote.ts";
patch(recoveryRemote,'import { hasActiveRound }','import { mountConnectionOverlay } from "./connectionOverlay.js";\nimport { hasActiveRound }');
patch(recoveryRemote,' mountNangmanRemote(client,true);client.connect();',' mountNangmanRemote(client,true);mountConnectionOverlay(client);client.connect();');
patch(hostClient,'this.socket.on("room:closed", ({ reason, message }) => {','this.socket.on("room:closed", ({ message }) => {');

// P31: last-host disconnect freezes the server clock; only an authenticated host resumes.
patch(socket,'  // A socket has one identity in one room.',`  function pauseIfUnattended(room:NonNullable<ReturnType<RoomManager["getRoom"]>>):boolean{
    if(room.hostSocketIds.size!==0||!room.currentRound||!["round_intro","countdown","playing"].includes(room.currentRound.phase))return false;
    if(!roomManager.pauseRoom(room,null))return false;
    gameRuntime.clearHeldInputs(room);
    return true;
  }
  // A socket has one identity in one room.`);
patch(socket,'        roomManager.clearHostSocket(room, socket.id);','        roomManager.clearHostSocket(room, socket.id);\n        pauseIfUnattended(room);');
patch(socket,'        if (roomManager.clearHostSocket(room, socket.id)) {\n          stateBroadcaster.broadcastRoomState(room);','        if (roomManager.clearHostSocket(room, socket.id)) {\n          const paused=pauseIfUnattended(room);\n          stateBroadcaster.broadcastRoomState(room);\n          if(paused)stateBroadcaster.broadcastGameState(room,{reliable:true});');
patch(socket,'  function startReadyLockedRound(room: NonNullable<ReturnType<RoomManager["getRoom"]>>) {','  function startReadyLockedRound(room: NonNullable<ReturnType<RoomManager["getRoom"]>>) {\n    if(room.hostSocketIds.size===0)return false;');

// P32: opt-in encrypted checkpoint on an explicitly mounted durable directory.
writeFileSync(root+"persistence/nangmanCheckpoint.ts","import {createCipheriv,createDecipheriv,createHash,randomBytes} from \"node:crypto\";\nimport {readFileSync,writeFileSync,renameSync,existsSync,statSync,unlinkSync} from \"node:fs\";\nimport {join} from \"node:path\";\nimport type {RoomRecord,RoomStore,PlayerRecord} from \"../rooms/roomStore.js\";\nimport type {SocketSessionStore} from \"../network/socket/socketSessionStore.js\";\nimport {smallMode} from \"../rooms/nangmanSmallMatch.js\";\nimport {exportEventCheckpoint,restoreEventCheckpoint} from \"../network/socket/nangmanAdmin.js\";\ntype SavedRoom=Omit<RoomRecord,\"players\"|\"hostSocketIds\"|\"currentRound\"> & {players:PlayerRecord[];event:ReturnType<typeof exportEventCheckpoint>};\nconst magic=\"NANGMAN_CHECKPOINT_V1\";\nexport function installCheckpoint(store:RoomStore,sessions:SocketSessionStore,origin:string,maxRooms:number,joinUrl:(code:string,language:RoomRecord[\"language\"])=>string){\n const dir=process.env.NANGMAN_CHECKPOINT_DIR;\n if(!dir)return;\n const secret=process.env.NANGMAN_ADMIN_SECRET??\"\";\n if(secret.length<32||!statSync(dir).isDirectory())throw Error(\"Invalid checkpoint configuration\");\n const key=createHash(\"sha256\").update(\"nangman-checkpoint-v1:\"+secret).digest();\n const file=join(dir,\"arcade-checkpoint.enc\"),temp=file+\".tmp\";\n const aad=Buffer.from(magic+\":\"+origin);\n let last=\"\",lastWarning=0;\n function seal(text:string){\n  const iv=randomBytes(12),cipher=createCipheriv(\"aes-256-gcm\",key,iv);cipher.setAAD(aad);\n  const data=Buffer.concat([cipher.update(text,\"utf8\"),cipher.final()]);\n  return Buffer.concat([iv,cipher.getAuthTag(),data]);\n }\n if(existsSync(file)){\n  try{\n   if(statSync(file).size>32*1024*1024)throw Error();\n   const raw=readFileSync(file);\n   const decipher=createDecipheriv(\"aes-256-gcm\",key,raw.subarray(0,12));decipher.setAAD(aad);decipher.setAuthTag(raw.subarray(12,28));\n   const value=JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)),decipher.final()]).toString(\"utf8\")) as {version:number;rooms:SavedRoom[]};\n   if(value.version!==1||!Array.isArray(value.rooms)||value.rooms.length>maxRooms)throw Error();\n   // Validate the authenticated payload before creating any room.\n   for(const room of value.rooms){\n    if(!/^[A-Z0-9]{4}$/.test(room.code)||!Number.isFinite(room.createdAt)||!Array.isArray(room.players)||room.players.length>15||!room.event||!Number.isInteger(room.roundCounter))throw Error();\n    for(const p of room.players)if(!p.id||!p.deviceId||!p.reconnectToken||!Number.isFinite(p.score))throw Error();\n   }\n   let count=0;\n   for(const saved of value.rooms){\n    const wall=Date.now();\n    if(saved.expiresAt!==null&&saved.expiresAt<=wall)continue;\n    if(wall-saved.lastActivityAt>12*60*60*1000)continue;\n    const {players,event,...fields}=saved;\n    const room:RoomRecord={...fields,joinUrl:joinUrl(saved.code,saved.language),lastActivityAt:wall,hostSocketIds:new Set(),hostControl:{holderPlayerId:null,pendingRequest:null},clock:{pausedAt:null,pausedTotalMs:0,pausedByPlayerId:null},selectedGameId:null,gameSettingsByGameId:{},currentRound:null,players:new Map()};\n    for(const p of players){\n     const player:PlayerRecord={...p,connected:false,presence:\"offline\",socketId:null,isReady:false,reconnectGraceEndsAt:null,lastSeenAt:wall};\n     room.players.set(player.id,player);\n     sessions.upsert({reconnectToken:player.reconnectToken,roomCode:room.code,playerId:player.id,deviceId:player.deviceId,socketId:null,updatedAt:wall});\n    }\n    store.create(room);restoreEventCheckpoint(room.code,event);count++;\n   }\n   console.info(\"[nangman] restored checkpoint rooms:\",count);\n  }catch{throw Error(\"Checkpoint authentication/format failed; existing file retained. Verify secret and origin.\")}\n }\n function save(){\n  try{\n   const rooms:SavedRoom[]=store.values().filter(r=>!smallMode(r)).map(room=>{\n    const {players,hostSocketIds:_,currentRound:__,...fields}=room;\n    // No live round, held inputs, or socket connections are serialized.\n    return {...fields,players:[...players.values()].map(p=>({...p,socketId:null,connected:false,isReady:false})),event:exportEventCheckpoint(room.code)};\n   });\n   const payload=JSON.stringify({version:1,rooms});\n   if(payload===last)return;\n   if(Buffer.byteLength(payload)>30*1024*1024)throw Error(\"size limit\");\n   writeFileSync(temp,seal(payload),{mode:0o600,flush:true});\n   renameSync(temp,file);last=payload;\n  }catch{if(Date.now()-lastWarning>30000){lastWarning=Date.now();console.error(\"[nangman] checkpoint write failed; export results manually\");}}\n }\n // Do not silently enable persistence on ephemeral Render storage.\n // A configured directory must pass a real write test.\n const probe=join(dir,\".nangman-write-test-\"+randomBytes(8).toString(\"hex\"));\n writeFileSync(probe,\"ok\",{mode:0o600,flag:\"wx\"});unlinkSync(probe);\n save();\n setInterval(save,1000).unref();\n}\n");
const serverApp=root+"app.ts";
patch(serverApp,'import { RoomStore } from "./rooms/roomStore.js";','import { RoomStore } from "./rooms/roomStore.js";\nimport { installCheckpoint } from "./persistence/nangmanCheckpoint.js";');
patch(serverApp,'  registerSocketHandlers({','  installCheckpoint(roomStore,sessionStore,environment.publicControllerOrigin,environment.roomMaxCount,(code,language)=>buildJoinUrl(environment.publicControllerOrigin,code,language));\n  registerSocketHandlers({');

// P33: phone reconnection retains its scoped credential until the participant chooses a reset.
patch(socket,'ack(ackError(socketText(normalizeLanguage(payload.language)).sessionNotFound));','ack(ackError("NANGMAN_SESSION_GONE"));');
patch(socket,'ack(ackError(socketText(normalizeLanguage(payload.language)).sessionRoomGone));','ack(ackError("NANGMAN_SESSION_GONE"));');
const controllerSocket="apps/controller/src/app/controllerSocketClient.ts";
patch(controllerSocket,'        if (!result.ok) {\n          this.sessionTerminated = true;\n          this.sessionTerminationPending = false;\n          clearStoredControllerIdentity();',`        if (!result.ok) {
          if(result.error==="NANGMAN_SESSION_GONE"){
            this.updateState({connected:false,room:null,player:null,game:null,scoreboard:null,error:"기존 참가 정보를 서버에서 찾지 못했습니다. 진행자에게 복구 여부를 확인한 뒤 다시 연결하거나 새 QR로 입장하세요."});
            return;
          }
          this.sessionTerminated = true;
          this.sessionTerminationPending = false;
          clearStoredControllerIdentity();`);
const controllerApp="apps/controller/src/app/controllerBootstrap.tsx";
patch(controllerApp,'      {state.room && (!state.connected || !state.room.hostConnected) && <div className="connection-banner" role="status" aria-live="polite">{!state.connected ? connectionText.reconnecting : connectionText.hostOffline}</div>}',`      {(state.room||state.hasStoredSession)&&(!state.connected||state.room&&!state.room.hostConnected||!!state.room?.pausedBy)&&<div className="connection-banner" data-na-phone-recovery role="status" aria-live="polite">
        <strong>{!state.connected?"연결 복구 중":!state.room?.hostConnected?"진행자 연결 대기":"경기 일시정지"}</strong>
        <div>{!state.connected?(state.error||connectionText.reconnecting):!state.room?.hostConnected?"진행자가 돌아올 때까지 기다려 주세요.":"진행자가 이어하기를 누르면 경기가 재개됩니다."}</div>
        <div>{(state.room?.code??state.storedSession?.roomCode)?"방 "+(state.room?.code??state.storedSession?.roomCode):""}</div>
        {!state.connected&&state.hasStoredSession?<button type="button" data-na-phone-retry onClick={()=>controllerClient.resumeSession()} style={{minHeight:44,padding:"8px 14px",marginTop:6,borderRadius:8}}>다시 연결</button>:null}
      </div>}`);
patch(controllerApp,'onReset={() => controllerClient.clearStoredSession({ rotateDeviceId: true, disconnect: true })}','onReset={() => {if(window.confirm("기존 방의 재접속 정보를 지울까요? 진행자가 새 QR을 안내한 경우에만 초기화하세요."))controllerClient.clearStoredSession({ rotateDeviceId: true, disconnect: true })}}');
patch(deviceSession,'  if(roomScope)roomScope=session.roomCode;','  if(/^[A-Z0-9]{4}$/.test(session.roomCode)){roomScope=session.roomCode;const url=new URL(location.href);const params=new URLSearchParams(url.hash.split("?")[1]??"");params.set("room",roomScope);url.hash="join?"+params.toString();history.replaceState(history.state,"",url)}');

// P39: Flatterfluff experimental six-player room, with the original game engine unchanged.
// Keep bound automatic brackets limited to the existing two verified games for now.
patch(nativePath,'export type SmallGame="air-hockey"|"drift-racer";','export type SmallGame="air-hockey"|"drift-racer"|"flatterfluff";');
patch(nativePath,'return name==="NANGMAN HEAT:air-hockey"?','return name==="NANGMAN HEAT:flatterfluff"?"flatterfluff":name==="NANGMAN HEAT:air-hockey"?');
patch(nativePath,'smallMode(room)==="drift-racer"?4:15','smallMode(room)==="drift-racer"?4:smallMode(room)==="flatterfluff"?6:15');
patch(nativePath,'id!=="air-hockey"&&id!=="drift-racer"','id!=="air-hockey"&&id!=="drift-racer"&&id!=="flatterfluff"');
patch(landing,'requestedHeat==="air-hockey"||requestedHeat==="drift-racer"?requestedHeat:null','requestedHeat==="air-hockey"||requestedHeat==="drift-racer"||requestedHeat==="flatterfluff"?requestedHeat:null');
patch(landing,'const name=heatMode==="air-hockey"?','const name=heatMode==="flatterfluff"?"움직이는 표적 맞히기 · 최대 6인 (시험)":heatMode==="air-hockey"?');
patch(shell,'<span>조별 경기 → 자동 순위</span></div>','<span>조별 경기 → 자동 순위</span><a href="/?small=flatterfluff" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;padding:8px">표적 맞히기 · 6인 시험</a></div>');
// Only the Korean-facing strings are changed; original art, physics, audio and scoring remain.
const targetRoot="local-games/flatterfluff/src/";
patch(targetRoot+"catalogText.ts",'"displayName": "Flutterfluff"','"displayName": "움직이는 표적 맞히기"');
patch(targetRoot+"catalogText.ts",'"A fast-paced candy-prairie target shoot with winged marshmallows, reloading, ammo crates and up to six colourful crosshairs."','"날아다니는 마시멜로 표적을 조준하세요. 최대 6인, 자동 재장전, 연속 명중 보너스."');
patch(targetRoot+"controller/index.ts",'en: { aim: "AIM", wait: "WAIT", fire: "FIRE" }','en: { aim: "조준", wait: "재장전", fire: "발사" }');
patch(targetRoot+"manifest.ts",'defaultValue: 90','defaultValue: 60');
patch(targetRoot+"server/index.ts",': 90;',' : 60;');

// P40: original destructible-island artillery game, isolated in another six-player trial room.
patch(nativePath,'|"flatterfluff";','|"flatterfluff"|"chaos-kommando";');
patch(nativePath,'return name==="NANGMAN HEAT:flatterfluff"?','return name==="NANGMAN HEAT:chaos-kommando"?"chaos-kommando":name==="NANGMAN HEAT:flatterfluff"?');
patch(nativePath,'smallMode(room)==="flatterfluff"?6:15','smallMode(room)==="flatterfluff"||smallMode(room)==="chaos-kommando"?6:15');
patch(nativePath,'id!=="flatterfluff"','id!=="flatterfluff"&&id!=="chaos-kommando"');
patch(landing,'requestedHeat==="flatterfluff"?requestedHeat:null','requestedHeat==="flatterfluff"||requestedHeat==="chaos-kommando"?requestedHeat:null');
patch(landing,'const name=heatMode==="flatterfluff"?','const name=heatMode==="chaos-kommando"?"지형 파괴 대전 · 최대 6인 (시험)":heatMode==="flatterfluff"?');
patch(shell,'표적 맞히기 · 6인 시험</a></div>','표적 맞히기 · 6인 시험</a><a href="/?small=chaos-kommando" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;padding:8px">지형 파괴 · 6인 시험</a></div>');
const craterRoot="local-games/chaos-kommando/src/";
patch(craterRoot+"catalogText.ts",'displayName: "Chaos Squad"','displayName: "지형 파괴 대전"');
patch(craterRoot+"catalogText.ts",'"Turn-based Worms-style artillery with bouncy soft-body marshmallows (plus selectable steampunk critters), 16 weapons, grappling hooks, crates, mines, gravestones, and destructible islands."','"파괴되는 섬에서 조준하고 발사하는 턴제 대전. 최대 6인, 캐릭터 선택과 다양한 공격 도구."');
patch(craterRoot+"manifest.ts",'defaultValue: 35','defaultValue: 20');
patch(craterRoot+"manifest.ts",'defaultValue: 3','defaultValue: 2');
patch(craterRoot+"server/CraterBrigadeServerGame.ts",'Number(raw.squadSize ?? 3)','Number(raw.squadSize ?? 2)');
patch(craterRoot+"server/CraterBrigadeServerGame.ts",'clamp(Math.round(rawSquad), 2, 4) : 3','clamp(Math.round(rawSquad), 2, 4) : 2');
patch(craterRoot+"server/CraterBrigadeServerGame.ts",'Number(raw.turnSeconds ?? 35)','Number(raw.turnSeconds ?? 20)');
patch(craterRoot+"server/CraterBrigadeServerGame.ts",'clamp(Math.round(rawTurn), 20, 50) : 35','clamp(Math.round(rawTurn), 20, 50) : 20');
patch(craterRoot+"controller/CraterBrigadeController.ts",'title: "Chaos Squad"','title: "지형 파괴 대전"');
patch(craterRoot+"controller/CraterBrigadeController.ts",'yourTurn: "Your turn"','yourTurn: "내 차례"');
patch(craterRoot+"controller/CraterBrigadeController.ts",'watching: "Watching"','watching: "관전 중"');
patch(craterRoot+"controller/CraterBrigadeController.ts",'helper: "Left stick moves & swings, right stick aims. Aim at a ledge or ceiling and press HOOK to grapple."','helper: "왼쪽 스틱으로 이동, 오른쪽 스틱으로 조준. 갈고리로 이동할 수 있습니다."');

// P48-A: preserve the primary host room across navigation. A menu is not a new room.
patch(landing,'      window.location.assign(`/host?room=${encodeURIComponent(result.data.room.code)}`);',`      if(!heatMode)try{sessionStorage.setItem("nangman.primary-room",result.data.room.code)}catch{}
      const parent=heatMode?heatParams.get("parent"):null;
      window.location.assign(\`/host?room=\${encodeURIComponent(result.data.room.code)}\`+(parent&&/^[A-Z0-9]{4}$/.test(parent)?"&heatParent="+parent:""));`);
patch(landing,'  const createButton = app.querySelector<HTMLButtonElement>(".hosted-create");',`  const createButton = app.querySelector<HTMLButtonElement>(".hosted-create");
  if(!heatMode&&createButton){
   const resume=document.createElement("button");resume.type="button";resume.id="na-resume-host";resume.style.cssText="min-width:230px;padding:18px;border:1px solid #b9ac84;border-radius:12px;background:#254b38;color:#fff5dc;font:700 16px system-ui;cursor:pointer";resume.hidden=true;
   let lastRoom="";
   const refresh=()=>{try{lastRoom=sessionStorage.getItem("nangman.primary-room")??""}catch{}resume.hidden=!/^[A-Z0-9]{4}$/.test(lastRoom);resume.textContent="기존 게임방 "+lastRoom+" 메뉴로 돌아가기";createButton.textContent=resume.hidden?"새 게임방 만들기":"새 게임방 만들기 (새 QR)"};
   resume.onclick=()=>{if(/^[A-Z0-9]{4}$/.test(lastRoom))location.assign("/host?room="+lastRoom+"&menu=1")};
   createButton.before(resume);
   window.addEventListener("pageshow",refresh);
   createButton.addEventListener("click",e=>{if(!resume.hidden&&!confirm("기존 참가자는 기존 방에 남습니다. 새 QR이 필요한 새 방을 만들까요?")){e.preventDefault();e.stopImmediatePropagation()}},true);
   refresh();
  }`);
patch(shell,'  const unsubscribe = client.subscribe((state) => {',`  // The host shell is mounted even while a game owns the screen.
  const stayMenu=document.createElement("button");stayMenu.type="button";stayMenu.id="na-stay-menu";stayMenu.textContent="게임 메뉴로 돌아가기";stayMenu.hidden=true;
  stayMenu.style.cssText="position:fixed;left:12px;bottom:12px;z-index:10001;padding:9px 14px;border:1px solid #f5ce81;border-radius:9px;background:#203d32;color:#fff5dc;font:700 14px system-ui;cursor:pointer";
  document.body.append(stayMenu);
  const parentRoom=new URLSearchParams(location.search).get("heatParent")??"";
  const returnParent=/^[A-Z0-9]{4}$/.test(parentRoom)?()=>location.assign("/host?room="+parentRoom+"&menu=1"):null;
  if(returnParent)stayMenu.textContent="기존 대기실로 돌아가기";
  let guarded=false,menuPending=false,menuRequested=new URLSearchParams(location.search).get("menu")==="1";
  const goMenu=()=>{const r=client.getState().room;if(!r||!r.selectedGameId&&!r.currentRound)return;menuPending=true;client.returnToGameSelection()};
  stayMenu.onclick=()=>{const r=client.getState().room;if(r&&hasActiveRound(r)&&!confirm("현재 경기만 중단하고 기존 게임방 메뉴로 돌아갈까요?"))return;if(returnParent){returnParent();return}goMenu()};
  const backToMenu=()=>{if(!guarded)return;guarded=false;if(returnParent){returnParent();return}goMenu()};
  window.addEventListener("popstate",backToMenu);
  const unsubscribe = client.subscribe((state) => {
    const r=state.room,selected=!!(r?.selectedGameId||r?.currentRound);
    stayMenu.hidden=!state.connected||(!selected&&!returnParent);
    if(r&&state.connected&&menuRequested){menuRequested=false;const u=new URL(location.href);u.searchParams.delete("menu");history.replaceState(history.state,"",u);goMenu()}
    if(!selected)menuPending=false;
    if(state.connected&&selected&&!guarded&&!menuPending&&location.pathname==="/host"){
      // One same-URL history entry makes browser Back a game-menu action.
      history.pushState({...history.state,nangmanGameMenu:true},"",location.href);guarded=true;
    }
    `);
patch(shell,'    window.removeEventListener("keydown", handleKeyDown);','    window.removeEventListener("keydown", handleKeyDown);\n    window.removeEventListener("popstate",backToMenu);stayMenu.remove();');
// A small native game may run in the original lobby if all entrants fit.
// Keep the ordinary 16-game catalog; the selected small game is exposed during setup.
patch(nativePath,'id!=="air-hockey"&&id!=="drift-racer"&&id!=="flatterfluff"&&id!=="chaos-kommando"','id!=="air-hockey"&&id!=="drift-racer"&&(id!=="flatterfluff"&&id!=="chaos-kommando"||room.players.size<=6)');
patch(broadcaster,'filter(game=>allowsGame(room,game.id))','filter(game=>allowsGame(room,game.id)&&(smallMode(room)||game.id!=="flatterfluff"&&game.id!=="chaos-kommando"||game.id===room.selectedGameId))');
patch(broadcaster,'import {allowsGame,collectHeat}','import {allowsGame,collectHeat,smallMode}');

patch(nativePath,'return bindings.get(room)?.devices.size??(smallMode(room)==="air-hockey"?2:smallMode(room)==="drift-racer"?4:smallMode(room)==="flatterfluff"||smallMode(room)==="chaos-kommando"?6:15)','return bindings.get(room)?.devices.size??(smallMode(room)==="air-hockey"?2:smallMode(room)==="drift-racer"?4:smallMode(room)==="flatterfluff"||smallMode(room)==="chaos-kommando"||(!smallMode(room)&&(room.selectedGameId==="flatterfluff"||room.selectedGameId==="chaos-kommando"))?6:15)');

// P48-C: real controller lobby invitation, no QR or retyping for authenticated participants.
writeFileSync("apps/controller/src/app/ExternalInvitation.tsx","import {useEffect,useState} from \"react\";\ntype Invitation={url:string;game:keyof typeof titles};\nconst titles={fruit:\"과일 자르기\",derby:\"3D 홈런 더비\",boxing:\"3D 복싱\",\"air-hockey\":\"3D 에어하키\",\"drift-racer\":\"3D 드리프트 레이서\",flatterfluff:\"움직이는 표적 맞히기\",\"chaos-kommando\":\"지형 파괴 대전\"};\nexport function ExternalInvitation({room,token}:{room:string;token:string}){\n const [inv,setInv]=useState<Invitation|null>(null);\n useEffect(()=>{\n  setInv(null);if(!room||!token)return;\n  let alive=true,busy=false;const controller=new AbortController();\n  const poll=async()=>{if(!alive||busy||document.hidden)return;busy=true;\n   try{const deviceId=localStorage.getItem(\"open-party-lab.device-id\");\n    const r=await fetch(\"/nangman-tournament/\"+encodeURIComponent(room)+\"?handoff=1\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({deviceId,reconnectToken:token}),cache:\"no-store\",signal:controller.signal});\n    const value=r.ok?(await r.json()).invitation:null;\n    if(!alive)return;\n    if(value&&Object.hasOwn(titles,value.game)){const u=new URL(value.url,location.origin);const external=[\"/fruit/controller.html\",\"/derby/controller.html\",\"/boxing/controller.html\"].includes(u.pathname)&&u.searchParams.get(\"parent\")===room&&/^[a-f0-9]{48}$/.test(u.hash.slice(1));const native=u.pathname===\"/controller/\"&&u.searchParams.get(\"heatParent\")===room&&/^[A-Z0-9]{4}$/.test(new URLSearchParams(u.hash.split(\"?\")[1]??\"\").get(\"room\")??\"\");if(u.origin===location.origin&&(external||native)){setInv({url:u.href,game:value.game});return}}\n    setInv(null)\n   }catch{if(alive)setInv(null)}finally{busy=false}\n  };\n  void poll();const timer=setInterval(poll,2500);document.addEventListener(\"visibilitychange\",poll);window.addEventListener(\"pageshow\",poll);window.addEventListener(\"focus\",poll);\n  return()=>{alive=false;controller.abort();clearInterval(timer);document.removeEventListener(\"visibilitychange\",poll);window.removeEventListener(\"pageshow\",poll);window.removeEventListener(\"focus\",poll)}\n },[room,token]);\n if(!inv)return null;\n return <section data-na-invitation role=\"status\" style={{position:\"fixed\",top:\"max(8px, env(safe-area-inset-top))\",left:8,right:8,zIndex:11000,padding:16,borderRadius:12,background:\"#254b38\",color:\"#fff5dc\",border:\"2px solid #f5ce81\",boxShadow:\"0 6px 28px #0008\"}}><strong>이번 경기 · {titles[inv.game]}</strong><p>QR 재촬영 없이 기존 참가 정보로 연결합니다.</p><a data-na-join-external href={inv.url} target={new URL(inv.url).searchParams.has(\"heatParent\")?\"_blank\":undefined} rel=\"noopener noreferrer\" style={{display:\"block\",padding:14,background:\"#f5ce81\",color:\"#152c23\",fontWeight:800,borderRadius:8,textAlign:\"center\"}}>경기 참가하기</a><small>경기 종료 후 기존 대기실로 돌아가기 버튼을 누르세요.</small></section>\n}\n\nexport function NativeHeatEntry({connected,hasSession,onJoin}:{connected:boolean;hasSession:boolean;onJoin:(room:string,name:string)=>void}){\n const [ready,setReady]=useState<{room:string;name:string}|null>(null);\n const parent=new URLSearchParams(location.search).get(\"heatParent\")??\"\",room=new URLSearchParams(location.hash.split(\"?\")[1]??\"\").get(\"room\")??\"\";\n useEffect(()=>{\n  if(!connected||hasSession||!/^[A-Z0-9]{4}$/.test(parent)||!/^[A-Z0-9]{4}$/.test(room)||room===parent)return;\n  let live=true;const controller=new AbortController();\n  void (async()=>{try{\n   const session=JSON.parse(localStorage.getItem(\"open-party-lab.reconnect-session:\"+parent)??\"null\");\n   if(!session||session.roomCode!==parent||typeof session.playerName!==\"string\")return;\n   const r=await fetch(\"/nangman-tournament/\"+parent+\"?handoff=1\",{method:\"POST\",headers:{\"content-type\":\"application/json\"},body:JSON.stringify({deviceId:localStorage.getItem(\"open-party-lab.device-id\"),reconnectToken:session.reconnectToken}),cache:\"no-store\",signal:controller.signal});\n   const v=r.ok?(await r.json()).invitation:null;if(!live||!v)return;\n   const u=new URL(v.url,location.origin);if(u.origin!==location.origin||u.pathname!==\"/controller/\"||u.searchParams.get(\"heatParent\")!==parent||new URLSearchParams(u.hash.split(\"?\")[1]??\"\").get(\"room\")!==room)return;\n   setReady({room,name:session.playerName});\n  }catch{}})();\n  return()=>{live=false;controller.abort()}\n },[parent,room,connected,hasSession]);\n if(!/^[A-Z0-9]{4}$/.test(parent)||parent===room)return null;\n return <section data-na-native-entry style={{padding:12,margin:8,background:\"#254b38\",color:\"#fff5dc\",borderRadius:10}}>\n {ready&&!hasSession?<button data-na-native-join onClick={()=>{onJoin(ready.room,ready.name);setReady(null)}} style={{display:\"block\",padding:12,background:\"#f5ce81\",color:\"#152c23\",fontWeight:800,borderRadius:8}}>기존 이름으로 바로 참가 · {ready.name}</button>:null}\n <a data-na-native-return href={\"/controller/#join?room=\"+parent+\"&lang=en\"} onClick={e=>{if(window.opener){e.preventDefault();window.close()}}} style={{display:\"block\",padding:12,color:\"#fff5dc\"}}>기존 대기실로 돌아가기</a></section>\n}\n");
patch(controllerApp,'import { startTransition, useEffect, useState } from "react";','import { startTransition, useEffect, useState } from "react";\nimport {ExternalInvitation,NativeHeatEntry} from "./ExternalInvitation.js";');
patch(controllerApp,'    <SafeAreaLayout>','    <SafeAreaLayout>\n      {state.storedSession?<ExternalInvitation room={state.storedSession.roomCode} token={state.storedSession.reconnectToken}/>:null}\n      <NativeHeatEntry connected={state.connected} hasSession={state.hasStoredSession} onJoin={(room,name)=>controllerClient.joinRoom(room,name)}/>');

// P52-A: restore each original renderer at a new match; preserve game physics and assets.
patch("local-games/air-hockey/src/host/rink3d.ts","  private onRestored = (): void => {\n    this.lost = false;\n  };","  private onRestored = (): void => {\n    this.lost = false;\n    this.resetRoundGraphics();\n  };\n\n  resetRoundGraphics(): void {\n    if(this.lost)return;\n    const r=this.renderer,ratio=Math.min(window.devicePixelRatio||1,1.5);\n    if(r.getPixelRatio()!==ratio)r.setPixelRatio(ratio);\n    r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.04;\n    this.viewWidth=0;this.viewHeight=0;\n    const canvas=r.domElement;\n    canvas.dataset.naGraphicsGame='air-hockey';\n    canvas.dataset.naGraphicsReset=String(Number(canvas.dataset.naGraphicsReset||0)+1);\n    canvas.dataset.naRenderScale=String(r.getPixelRatio());\n  }");
patch("local-games/air-hockey/src/host/index.ts","    if (roundChanged) this.flash = undefined;","    if (!old || roundChanged) {this.flash = undefined;this.rink?.resetRoundGraphics();}");
patch("local-games/drift-racer/src/host/DriftRacerRenderer.ts","  setState(\n    state: DriftRacerState | null,","  /** Real race boundary only; keep pooled scenery, clear transient graphics and restore native scale. */\n  private resetRaceGraphics(): void {\n    const r=this.renderer;\n    if(r){\n      const ratio=Math.min(window.devicePixelRatio||1,2);\n      if(r.getPixelRatio()!==ratio)r.setPixelRatio(ratio);\n      r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;\n      r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.08;\n      this.lastWidth=0;this.lastHeight=0;\n      const canvas=r.domElement;\n      canvas.dataset.naGraphicsGame='drift-racer';\n      canvas.dataset.naGraphicsReset=String(Number(canvas.dataset.naGraphicsReset||0)+1);\n      canvas.dataset.naRenderScale=String(r.getPixelRatio());\n    }\n    for(const entry of this.skidPool){entry.mesh.visible=false;entry.born=0;}\n    for(const entry of this.explosionPool){entry.sprite.visible=false;entry.born=0;entry.active=false;}\n    this.skidCursor=0;this.explosionCursor=0;\n    this.skidRef=new WeakMap<KartView,{x:number;z:number}>();\n    for(const entry of this.viewportCams.values()){entry.initialized=false;entry.shake=0;}\n    this.rocketFlashUntilByPlayer.clear();\n    this.finalLapFlashUntil=0;this.lastStage='intro';\n  }\n\n  setState(\n    state: DriftRacerState | null,");
patch("local-games/drift-racer/src/host/DriftRacerRenderer.ts","    this.language = language;\n    this.phase = phase;\n    this.countdownStep = countdownStep;\n    this.state = state;","    const newRace=!!state&&(!this.state||state.tick<this.state.tick||(phase===\"round_intro\"&&this.phase!==\"round_intro\"));\n    this.language = language;\n    this.phase = phase;\n    this.countdownStep = countdownStep;\n    this.state = state;\n    if(newRace)this.resetRaceGraphics();");
