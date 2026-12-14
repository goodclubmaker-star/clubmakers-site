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
