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
      const link=document.createElement("a");link.href="/?small="+id;link.target="_blank";link.rel="noopener noreferrer";
      link.textContent="현재 조 전용 경기방 열기";link.style.cssText="display:block;color:#f5ce81;padding:12px 0;font-weight:800";
      card.append(link,el("small","이번 조 "+match.players.map(p=>p.name).join(", ")+"만 새 QR로 입장. 원래 대기실은 기존 탭에서 유지합니다. 결과는 대진표에 직접 입력하세요."));
     }
     card.append(el("small","재경기는 결과를 확정하지 않고 원본 게임을 다시 실행하세요."));
    }`);

 // P18: native heat bindings and server-authoritative results; no client-supplied ranks.
 const nativePath=root+"rooms/nangmanSmallMatch.ts";
 patch(nativePath,'import type {RoomRecord} from "./roomStore.js";',`import type {RoomRecord} from "./roomStore.js";
 import {getNativeHeat,nativeHeatCurrent,commitNativeHeat,type NativeHeat} from "../network/socket/nangmanAdmin.js";
 type Binding={parent:RoomRecord;heat:NativeHeat;devices:Map<string,string>};
 const bindings=new WeakMap<RoomRecord,Binding>();
 const roomsByMatch=new WeakMap<NativeHeat["match"],RoomRecord>();
 export function parseBoundHeat(name:string){
  const m=/^NANGMAN HEAT:(air-hockey|drift-racer):([A-Z0-9]{4}):(\\d+):(\\d+-\\d+):([a-f0-9-]{36})$/.exec(name);
  if(!m)return undefined;
  return {game:m[1] as SmallGame,code:m[2],revision:Number(m[3]),match:m[4],instance:m[5]};
 }
 export function prepareBinding(parent:RoomRecord,request:NonNullable<ReturnType<typeof parseBoundHeat>>):Binding|undefined{
  const heat=getNativeHeat(parent.code,request.revision,request.match,request.game,request.instance);
  if(!heat)return;
  const devices=new Map<string,string>();
  for(const member of heat.match.players){const player=parent.players.get(member.id);if(!player||devices.has(player.deviceId))return;devices.set(player.deviceId,player.id)}
  return {parent,heat,devices};
 }
 export function existingHeat(binding:Binding){return roomsByMatch.get(binding.heat.match)}
 export function bindHeat(room:RoomRecord,binding:Binding){bindings.set(room,binding);roomsByMatch.set(binding.heat.match,room)}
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
 patch(tournament,'결과는 대진표에 직접 입력하세요.','기존 참가 기기의 새 탭으로 입장하면 종료 결과가 자동 반영됩니다. 수동 확정은 예외용입니다.');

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
patch(hostClient,'      if (!result.ok) {\n        this.updateState({ error: result.error });\n        return;\n      }\n\n      writeStoredHostLanguage(result.data.room.language);',`      if (!result.ok) {
        if(result.error==="NANGMAN_ROOM_GONE"){
          this.updateState({connected:false,roomUnavailable:true,room:null,game:null,scoreboard:null,error:"기존 게임방이 종료되었거나 서버가 재시작되었습니다."});
        }else this.updateState({connected:false,error:result.error});
        return;
      }

      writeStoredHostLanguage(result.data.room.language);`);
patch(hostClient,'        connected: true,\n        room: result.data.room,','        connected: true,\n        roomUnavailable:false,\n        room: result.data.room,');
