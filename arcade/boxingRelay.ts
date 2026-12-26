// P43-B: isolated one-phone AI and two-phone local versus rooms.
import {randomBytes} from "node:crypto";
import {createRequire} from "node:module";
import type {Namespace,Socket} from "socket.io";
import {ownsParents,allowBrowserOrigin,allowAdmission,prepareExternalHeat,externalHeatCurrent,commitExternalHeat,prepareExternalPractice,accessForHeat,accessSlot,publishExternalInvitation,type ExternalAccess,type ExternalHeat} from "./nangmanAdmin.js";
import type {RoomRecord} from "../../rooms/roomStore.js";
const qr=createRequire(import.meta.url)("qrcode") as {toDataURL(s:string,o:{width:number;margin:number}):Promise<string>};
const keys=new Set(["KeyJ","KeyK","KeyU","KeyI","KeyN","KeyM","Space","KeyA","KeyD","KeyS"]);
export function boxingInput(v:unknown):{code:string;down:boolean}|null{
 if(!v||typeof v!=="object")return null;
 const m=v as Record<string,unknown>;
 return typeof m.code==="string"&&keys.has(m.code)&&typeof m.down==="boolean"?{code:m.code,down:m.down}:null;
}
type Room={token:string;host:Socket;phones:(Socket|null)[];started:boolean;ended:boolean;heat?:ExternalHeat;access?:ExternalAccess;unpublish?:()=>void;startedAt:number;roundMs:number;rounds:number;timer:ReturnType<typeof setTimeout>};
export function installBoxingRelay(ns:Namespace,controllerOrigin:string,lookup:(code:string)=>RoomRecord|undefined){
 const origin=new URL(controllerOrigin).origin,rooms=new Map<string,Room>();
 const resolve=(a:Record<string,unknown>)=>{const h=a.heat as Record<string,unknown>|undefined;return a.mode==="versus"&&h&&typeof h.parent==="string"?prepareExternalHeat(lookup(h.parent),h,"boxing"):undefined};
 const current=(h:ExternalHeat)=>lookup(h.parent.code)===h.parent&&externalHeatCurrent(h);
 const practice=(a:Record<string,unknown>)=>typeof a.practiceParent==="string"?prepareExternalPractice(lookup(a.practiceParent),"boxing",a.mode==="versus"?"2":"1",lookup):undefined;
 const allowedSlot=(r:Room,a:Record<string,unknown>)=>r.access?accessSlot(r.access,a.deviceId,a.reconnectToken):r.phones.indexOf(null);
 const admin=(s:Socket)=>ownsParents(s.handshake.headers.cookie,s.handshake.auth)&&allowBrowserOrigin(s.handshake.headers.origin);
 const close=(r:Room)=>{if(rooms.get(r.token)!==r)return;rooms.delete(r.token);r.unpublish?.();clearTimeout(r.timer);for(const p of r.phones){p?.emit("closed");p?.disconnect()}r.host.disconnect()};
 ns.use((s,next)=>{
  if(!allowBrowserOrigin(s.handshake.headers.origin)||!allowAdmission(s.handshake.address))return next(new Error("접속 제한"));
  const a=s.handshake.auth;
  if(a.role==="host"&&admin(s)&&rooms.size<4&&(!a.heat||resolve(a))&&(!a.practiceParent||practice(a)))return next();
  const r=typeof a.token==="string"?rooms.get(a.token):undefined;
  if(a.role==="phone"&&r&&!r.started&&!r.ended){const slot=allowedSlot(r,a);if(slot>=0&&r.phones[slot]===null)return next()}
  next(new Error("QR 또는 참가 권한을 확인하세요"));
 });
 ns.on("connection",s=>{
  if(s.recovered){s.disconnect();return}
  const a=s.handshake.auth;
  if(a.role==="host"){
   if(!admin(s)||rooms.size>=4){s.disconnect();return}
   const heat=resolve(a),access=heat?accessForHeat(heat,lookup):practice(a);if(a.heat&&!heat||a.practiceParent&&!access){s.disconnect();return}
   const token=randomBytes(24).toString("hex");
   const r:Room={token,host:s,phones:a.mode==='versus'?[null,null]:[null],started:false,ended:false,heat,access,startedAt:0,roundMs:0,rounds:0,timer:setTimeout(()=>close(r),2*60*60*1000)};
   r.timer.unref();rooms.set(token,r);
   const url=origin+"/boxing/controller.html"+(access?"?parent="+access.parent.code:"")+"#"+token;
   if(access)r.unpublish=publishExternalInvitation(access,url,()=>rooms.get(token)===r&&!r.started&&!r.ended);
   void qr.toDataURL(url,{width:240,margin:2}).then(image=>{if(rooms.get(token)===r&&s.connected)s.emit("pairing",{url,qr:image})}).catch(()=>{if(s.connected)s.emit("pairing",{url,qr:null})});
   const begin=(roundMs:number,rounds:number,ack:unknown)=>{
    if(typeof ack!=="function")return;
    if(rooms.get(token)!==r||!admin(s)||!r.phones.every(p=>p?.connected)||r.started||r.ended||r.access&&!r.access.valid()||![30000,45000,60000].includes(roundMs)||![1,2,3].includes(rounds)){ack(false);return}
    r.started=true;r.startedAt=Date.now();r.roundMs=roundMs;r.rounds=rounds;ack(true);for(const p of r.phones)p?.emit("playing");
   };
   s.on("start",(ack:unknown)=>{if(r.heat){if(typeof ack==="function")ack(false);return}begin(60000,3,ack)});
   s.on("boxing-start",(v:unknown,ack:unknown)=>{const x=v as {roundMs:number;rounds:number}|null;begin(x?.roundMs??0,x?.rounds??0,ack)});
   s.on("boxing-result",(v:unknown,ack:unknown)=>{
    if(typeof ack!=="function")return;
    const x=v as {kind:string;winner:number;round:number}|null,elapsed=Date.now()-r.startedAt;
    // The authenticated TV reports the original Match result; the relay does not simulate combat.
    if(!r.heat||!current(r.heat)||rooms.get(token)!==r||!admin(s)||!r.started||r.ended||!r.phones.every(p=>p?.connected)||!x||![0,1].includes(x.winner)||!Number.isInteger(x.round)||x.round<1||x.round>r.rounds||!["ko","tko","decision"].includes(x.kind)||elapsed<3000||(x.kind==="decision"&&(x.round!==r.rounds||elapsed<3000+r.roundMs*r.rounds+8000*(r.rounds-1)))){ack(false);return}
    const ok=commitExternalHeat(r.heat,[x.winner,1-x.winner]);if(ok){r.ended=true;for(const p of r.phones)p?.emit("ended")}ack(ok);
   });
   s.on("end",()=>{if(rooms.get(token)===r&&admin(s)){r.ended=true;for(const p of r.phones)p?.emit("ended")}});
   s.on("disconnect",()=>close(r));
   return;
  }
  const r=typeof a.token==="string"?rooms.get(a.token):undefined;
  if(!r||!r.phones.includes(null)||r.started||r.ended||!allowBrowserOrigin(s.handshake.headers.origin)){s.disconnect();return}
  const slot=allowedSlot(r,a);if(slot<0||r.phones[slot]!==null){s.disconnect();return}r.phones[slot]=s;
  const presence=()=>r.host.emit("phone",r.phones.filter(Boolean).length);
  presence();s.emit("joined",{slot,total:r.phones.length});
  let tokens=24,at=Date.now();const held=new Set<string>();
  const live=()=>rooms.get(r.token)===r&&r.phones[slot]===s&&r.started&&!r.ended;
  const release=()=>{if(held.size){held.clear();r.host.emit("release",{slot})}};
  s.on("input",(v:unknown)=>{
   if(!live())return;const now=Date.now();tokens=Math.min(24,tokens+(now-at)*.025);at=now;
   const m=boxingInput(v);if(!m)return;
   if(m.down){if(held.has(m.code)||tokens<1)return;tokens--;held.add(m.code)}
   else if(!held.delete(m.code))return;
   r.host.emit("input",{...m,slot});
  });
  s.on("release",()=>{if(live())release()});
  s.on("disconnect",()=>{
   if(rooms.get(r.token)!==r||r.phones[slot]!==s)return;
   release();r.phones[slot]=null;
   if(r.started){r.ended=true;for(const p of r.phones)p?.emit("ended")}
   presence();
  });
 });
}
