// P43-A experimental boxing relay: exactly one phone versus the original practice bot.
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
type Room={token:string;host:Socket;phone:Socket|null;started:boolean;ended:boolean;timer:ReturnType<typeof setTimeout>};
export function installBoxingRelay(ns:Namespace,controllerOrigin:string){
 const origin=new URL(controllerOrigin).origin,rooms=new Map<string,Room>();
 const admin=(s:Socket)=>isAdmin(s.handshake.headers.cookie)&&allowBrowserOrigin(s.handshake.headers.origin);
 const close=(r:Room)=>{if(rooms.get(r.token)!==r)return;rooms.delete(r.token);clearTimeout(r.timer);r.phone?.emit("closed");r.phone?.disconnect();r.host.disconnect()};
 ns.use((s,next)=>{
  if(!allowBrowserOrigin(s.handshake.headers.origin)||!allowAdmission(s.handshake.address))return next(new Error("접속 제한"));
  const a=s.handshake.auth;
  if(a.role==="host"&&admin(s)&&rooms.size<4)return next();
  const r=typeof a.token==="string"?rooms.get(a.token):undefined;
  if(a.role==="phone"&&r&&!r.phone&&!r.started&&!r.ended)return next();
  next(new Error("QR 또는 참가 권한을 확인하세요"));
 });
 ns.on("connection",s=>{
  if(s.recovered){s.disconnect();return}
  const a=s.handshake.auth;
  if(a.role==="host"){
   if(!admin(s)||rooms.size>=4){s.disconnect();return}
   const token=randomBytes(24).toString("hex");
   const r:Room={token,host:s,phone:null,started:false,ended:false,timer:setTimeout(()=>close(r),2*60*60*1000)};
   r.timer.unref();rooms.set(token,r);
   const url=origin+"/boxing/controller.html#"+token;
   void qr.toDataURL(url,{width:240,margin:2}).then(image=>{if(rooms.get(token)===r&&s.connected)s.emit("pairing",{url,qr:image})}).catch(()=>{if(s.connected)s.emit("pairing",{url,qr:null})});
   s.on("start",(ack:unknown)=>{if(typeof ack!=="function")return;if(rooms.get(token)!==r||!admin(s)||!r.phone?.connected||r.started||r.ended){ack(false);return}r.started=true;r.phone.emit("playing");ack(true)});
   s.on("end",()=>{if(rooms.get(token)===r&&admin(s)){r.ended=true;r.phone?.emit("ended")}});
   s.on("disconnect",()=>close(r));
   return;
  }
  const r=typeof a.token==="string"?rooms.get(a.token):undefined;
  if(!r||r.phone||r.started||r.ended||!allowBrowserOrigin(s.handshake.headers.origin)){s.disconnect();return}
  r.phone=s;r.host.emit("phone",true);s.emit("joined");
  let tokens=24,at=Date.now();
  const live=()=>rooms.get(r.token)===r&&r.phone===s&&r.started&&!r.ended;
  s.on("input",(v:unknown)=>{if(!live())return;const now=Date.now();tokens=Math.min(24,tokens+(now-at)*.025);at=now;const m=boxingInput(v);if(!m)return;if(m.down){if(tokens<1)return;tokens--}r.host.emit("input",m)});
  s.on("release",()=>{if(live())r.host.emit("release")});
  s.on("disconnect",()=>{if(rooms.get(r.token)!==r||r.phone!==s)return;r.phone=null;if(r.started)r.ended=true;r.host.emit("release");r.host.emit("phone",false)});
 });
}
