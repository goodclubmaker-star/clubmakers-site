// P43-B: isolated one-phone AI and two-phone local versus rooms.
import {randomBytes} from "node:crypto";
import {createRequire} from "node:module";
import type {Namespace,Socket} from "socket.io";
import {isAdmin,allowBrowserOrigin,allowAdmission} from "./nangmanAdmin.js";
const qr=createRequire(import.meta.url)("qrcode") as {toDataURL(s:string,o:{width:number;margin:number}):Promise<string>};
const keys=new Set(["KeyJ","KeyK","KeyU","KeyI","KeyN","KeyM","Space","KeyA","KeyD","KeyS"]);
export function boxingInput(v:unknown):{code:string;down:boolean}|null{
 if(!v||typeof v!=="object")return null;
 const m=v as Record<string,unknown>;
 return typeof m.code==="string"&&keys.has(m.code)&&typeof m.down==="boolean"?{code:m.code,down:m.down}:null;
}
type Room={token:string;host:Socket;phones:(Socket|null)[];started:boolean;ended:boolean;timer:ReturnType<typeof setTimeout>};
export function installBoxingRelay(ns:Namespace,controllerOrigin:string){
 const origin=new URL(controllerOrigin).origin,rooms=new Map<string,Room>();
 const admin=(s:Socket)=>isAdmin(s.handshake.headers.cookie)&&allowBrowserOrigin(s.handshake.headers.origin);
 const close=(r:Room)=>{if(rooms.get(r.token)!==r)return;rooms.delete(r.token);clearTimeout(r.timer);for(const p of r.phones){p?.emit("closed");p?.disconnect()}r.host.disconnect()};
 ns.use((s,next)=>{
  if(!allowBrowserOrigin(s.handshake.headers.origin)||!allowAdmission(s.handshake.address))return next(new Error("접속 제한"));
  const a=s.handshake.auth;
  if(a.role==="host"&&admin(s)&&rooms.size<4)return next();
  const r=typeof a.token==="string"?rooms.get(a.token):undefined;
  if(a.role==="phone"&&r&&r.phones.includes(null)&&!r.started&&!r.ended)return next();
  next(new Error("QR 또는 참가 권한을 확인하세요"));
 });
 ns.on("connection",s=>{
  if(s.recovered){s.disconnect();return}
  const a=s.handshake.auth;
  if(a.role==="host"){
   if(!admin(s)||rooms.size>=4){s.disconnect();return}
   const token=randomBytes(24).toString("hex");
   const r:Room={token,host:s,phones:a.mode==='versus'?[null,null]:[null],started:false,ended:false,timer:setTimeout(()=>close(r),2*60*60*1000)};
   r.timer.unref();rooms.set(token,r);
   const url=origin+"/boxing/controller.html#"+token;
   void qr.toDataURL(url,{width:240,margin:2}).then(image=>{if(rooms.get(token)===r&&s.connected)s.emit("pairing",{url,qr:image})}).catch(()=>{if(s.connected)s.emit("pairing",{url,qr:null})});
   s.on("start",(ack:unknown)=>{if(typeof ack!=="function")return;if(rooms.get(token)!==r||!admin(s)||!r.phones.every(p=>p?.connected)||r.started||r.ended){ack(false);return}r.started=true;ack(true);for(const p of r.phones)p?.emit("playing")});
   s.on("end",()=>{if(rooms.get(token)===r&&admin(s)){r.ended=true;for(const p of r.phones)p?.emit("ended")}});
   s.on("disconnect",()=>close(r));
   return;
  }
  const r=typeof a.token==="string"?rooms.get(a.token):undefined;
  if(!r||!r.phones.includes(null)||r.started||r.ended||!allowBrowserOrigin(s.handshake.headers.origin)){s.disconnect();return}
  const slot=r.phones.indexOf(null);r.phones[slot]=s;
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
