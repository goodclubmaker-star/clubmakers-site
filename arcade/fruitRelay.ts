// P41 — scoped transport adapter for OpenWii's original browser-side fruit engine.
// No global relay, no cross-room messages, no server-authoritative tournament claims.
import { randomBytes } from "node:crypto";
import {createRequire} from "node:module";
import type {Namespace,Socket} from "socket.io";
import {ownsParents,allowBrowserOrigin,allowAdmission,prepareExternalHeat,externalHeatCurrent,commitExternalHeat,prepareExternalPractice,accessForHeat,accessSlot,publishExternalInvitation,type ExternalAccess,type ExternalHeat} from "./nangmanAdmin.js";
import type {RoomRecord} from "../../rooms/roomStore.js";
const qr = createRequire(import.meta.url)("qrcode") as {toDataURL(value:string,opts:{width:number;margin:number}):Promise<string>};
type Room={token:string;host:string;slots:(string|null)[];locked:boolean;heat?:ExternalHeat;access?:ExternalAccess;unpublish?:()=>void;startedAt:number;duration:number;timer:ReturnType<typeof setTimeout>};
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const bounded=(v:unknown,min:number,max:number)=>finite(v)?Math.max(min,Math.min(max,v)):0;
export function sanitizeFruitSample(value:unknown){
 if(!value||typeof value!=="object")return null;
 const s=value as Record<string,unknown>;
 if(s.touch&&typeof s.touch==="object"){
  const p=s.touch as Record<string,unknown>;
  if(!finite(p.x)||!finite(p.y)||typeof p.active!=="boolean")return null;
  return {touch:{x:bounded(p.x,0,1),y:bounded(p.y,0,1),active:p.active},t:bounded(s.t,0,1e12)};
 }
 const q=s.quat;
 const quat=Array.isArray(q)&&q.length===4&&q.every(finite)&&Math.hypot(...q)>.5&&Math.hypot(...q)<1.5?q.map(n=>n/Math.hypot(...q)):undefined;
 if(!quat&&(!finite(s.alpha)||!finite(s.beta)||!finite(s.gamma)))return null;
 const m=s.motion&&typeof s.motion==="object"?s.motion as Record<string,unknown>:null;
 return {alpha:bounded(s.alpha,-360,360),beta:bounded(s.beta,-180,180),gamma:bounded(s.gamma,-90,90),heading:finite(s.heading)?bounded(s.heading,0,360):null,
  ...(quat?{quat}:{}),motion:m?{ax:bounded(m.ax,-100,100),ay:bounded(m.ay,-100,100),az:bounded(m.az,-100,100),rx:bounded(m.rx,-2500,2500),ry:bounded(m.ry,-2500,2500),rz:bounded(m.rz,-2500,2500)}:null,t:bounded(s.t,0,1e12)};
}
export function installFruitRelay(ns:Namespace,controllerOrigin:string,lookup:(code:string)=>RoomRecord|undefined){
 const origin=new URL(controllerOrigin).origin,rooms=new Map<string,Room>();
 const resolveHeat=(auth:Record<string,unknown>)=>{const h=auth.heat as Record<string,unknown>|undefined;return h&&typeof h.parent==="string"?prepareExternalHeat(lookup(h.parent),h,"fruit"):undefined};
 const practice=(a:Record<string,unknown>)=>typeof a.practiceParent==="string"?prepareExternalPractice(lookup(a.practiceParent),"fruit",a.expected,lookup):undefined;
 const allowedSlot=(room:Room,a:Record<string,unknown>)=>room.access?accessSlot(room.access,a.deviceId,a.reconnectToken):room.slots.indexOf(null);
 const validHost=(s:Socket)=>ownsParents(s.handshake.headers.cookie,s.handshake.auth)&&allowBrowserOrigin(s.handshake.headers.origin);
 const presence=(r:Room)=>{
  const data={game:1,controller:r.slots.filter(Boolean).length,slots:r.slots.map((id,slot)=>({slot,occupied:id!==null}))};
  ns.to(r.host).emit("presence",data);
  for(const id of r.slots)if(id)ns.to(id).emit("presence",data);
 };
 function close(r:Room){
  if(rooms.get(r.token)!==r)return;rooms.delete(r.token);r.unpublish?.();clearTimeout(r.timer);
  for(const id of r.slots)if(id){const s=ns.sockets.get(id);s?.emit("fruit-closed");s?.disconnect()}
  ns.sockets.get(r.host)?.disconnect();
 }
 ns.use((socket,next)=>{
  if(!allowBrowserOrigin(socket.handshake.headers.origin)||!allowAdmission(socket.handshake.address))return next(new Error("접속 제한"));
  const a=socket.handshake.auth;
  if(a.role==="game"&&validHost(socket)&&rooms.size<6&&(!a.heat||resolveHeat(a))&&(!a.practiceParent||practice(a)))return next();
  if(a.role==="controller"&&typeof a.token==="string"&&/^[a-f0-9]{48}$/.test(a.token)){
   const room=rooms.get(a.token);if(room&&!room.locked){const i=allowedSlot(room,a);if(i>=0&&room.slots[i]===null)return next()}
  }
  next(new Error("경기방 또는 참가 권한을 확인하세요."));
 });
 ns.on("connection",(socket)=>{
  // Existing platform enables connection-state recovery with skipped middleware.
  // A recovered identity is deliberately rejected for this isolated trial.
  if(socket.recovered){socket.disconnect();return}
  const a=socket.handshake.auth;
  let room:Room,slot=-1;
  const host=a.role==="game";
  if(host){
   if(!validHost(socket)||rooms.size>=6){socket.disconnect();return}
   const heat=resolveHeat(a),access=heat?accessForHeat(heat,lookup):practice(a);if(a.heat&&!heat||a.practiceParent&&!access){socket.disconnect();return}
   const token=randomBytes(24).toString("hex");
   const r:Room={token,host:socket.id,slots:Array.from({length:access?.ids.length??4},()=>null),locked:false,heat,access,startedAt:0,duration:0,timer:setTimeout(()=>close(r),2*60*60*1000)};
   r.timer.unref();rooms.set(token,r);room=r;
   const url=origin+"/fruit/controller.html"+(access?"?parent="+access.parent.code:"")+"#"+token;
   if(access)r.unpublish=publishExternalInvitation(access,url,()=>rooms.get(token)===r&&!r.locked);
   void qr.toDataURL(url,{width:260,margin:2}).then(image=>{if(rooms.get(token)===r&&socket.connected)socket.emit("pairing",{url,qr:image})}).catch(()=>{if(socket.connected)socket.emit("pairing",{url,qr:null})});
  }else{
   const r=typeof a.token==="string"?rooms.get(a.token):undefined;
   if(!r||r.locked||!r.slots.includes(null)||!allowBrowserOrigin(socket.handshake.headers.origin)){socket.disconnect();return}
   slot=allowedSlot(r,a);if(slot<0||r.slots[slot]!==null){socket.disconnect();return}
   room=r;r.slots[slot]=socket.id;socket.emit("slot",{slot});
  }
  const live=()=>rooms.get(room.token)===room&&(host?room.host===socket.id&&validHost(socket):room.slots[slot]===socket.id);
  let tokens=30,at=Date.now(),commands=10,commandAt=Date.now();
  function takeMotion(){const now=Date.now();tokens=Math.min(30,tokens+(now-at)*.1);at=now;if(tokens<1)return false;tokens--;return true}
  function takeCommand(){const now=Date.now();commands=Math.min(10,commands+(now-commandAt)*.01);commandAt=now;if(commands<1)return false;commands--;return true}
  socket.on("register",()=>{if(live())presence(room)}); // no role change or second slot
  socket.on("round-lock",(locked:unknown,ack:unknown)=>{
   if(!host||!live()||typeof locked!=="boolean"||typeof ack!=="function")return;
   if(room.heat&&locked){ack(false);return}
   if(locked&&!room.slots.some(Boolean)){ack(false);return}
   room.locked=locked;if(!locked){room.startedAt=0;room.duration=0}ack(true);
  });
  socket.on("fruit-start",(duration:unknown,ack:unknown)=>{
   if(!host||!live()||typeof ack!=="function")return;
   if(room.locked||typeof duration!=="number"||![30,60,90].includes(duration)||!room.slots.some(Boolean)||room.access&&(!room.access.valid()||!room.slots.every(Boolean))){ack(false);return}
   room.locked=true;room.duration=duration;room.startedAt=Date.now();ack(true);
  });
  // Trusted authenticated host report, not server-authoritative score simulation.
  socket.on("fruit-result",(value:unknown,ack:unknown)=>{
   if(!host||!live()||typeof ack!=="function")return;
   if(!room.heat||!room.locked||!room.startedAt||Date.now()-room.startedAt<room.duration*1000||!room.slots.every(Boolean)||lookup(room.heat.parent.code)!==room.heat.parent||!externalHeatCurrent(room.heat)||!Array.isArray(value)||value.length!==room.slots.length){ack(false);return}
   const scores=new Map<number,number>();
   for(const p of value){if(!p||!Number.isInteger(p.slot)||p.slot<0||p.slot>=room.slots.length||scores.has(p.slot)||!Number.isSafeInteger(p.score)||p.score<0||p.score>10000000){ack(false);return}scores.set(p.slot,p.score)}
   if(new Set(scores.values()).size!==scores.size){ack(false);return}
   const ranking=[...scores].sort((a,b)=>b[1]-a[1]).map(([i])=>i);
   const ok=commitExternalHeat(room.heat,ranking);if(ok){room.locked=false;room.startedAt=0;room.duration=0}ack(ok);
  });
  socket.on("orientation",(v:unknown)=>{
   if(host||!live()||!takeMotion())return;
   const sample=sanitizeFruitSample(v);if(sample)ns.to(room.host).emit("orientation",{...sample,slot});
  });
  socket.on("command",(v:unknown)=>{
   if(host||!live()||!takeCommand()||!v||typeof v!=="object")return;
   const c=v as Record<string,unknown>;
   if(c.type==="calibrate"||c.type==="recentre")ns.to(room.host).emit("command",{type:c.type,slot});
   else if(c.type==="speed"&&finite(c.factor))ns.to(room.host).emit("command",{type:"speed",factor:bounded(c.factor,.8,1.25),slot});
  });
  socket.on("feedback",(v:unknown)=>{
   if(!host||!live()||!takeMotion()||!v||typeof v!=="object")return;
   const c=v as Record<string,unknown>;
   if(!["slice","bomb","miss","launch"].includes(String(c.type)))return;
   const data={type:c.type,combo:bounded(c.combo,0,100)};
   if(finite(c.slot)&&Number.isInteger(c.slot)&&c.slot>=0&&c.slot<4){const id=room.slots[c.slot];if(id)ns.to(id).emit("feedback",data)}
   else for(const id of room.slots)if(id)ns.to(id).emit("feedback",data);
  });
  socket.on("ping-probe",(v:unknown)=>{if(host&&live()&&takeCommand()&&v&&typeof v==="object"&&finite((v as {id?:unknown}).id))for(const id of room.slots)if(id)ns.to(id).emit("ping-probe",{id:(v as {id:number}).id})});
  socket.on("pong-probe",(v:unknown)=>{if(!host&&live()&&takeCommand()&&v&&typeof v==="object"&&finite((v as {id?:unknown}).id))ns.to(room.host).emit("pong-probe",{id:(v as {id:number}).id})});
  socket.on("disconnect",()=>{
   if(rooms.get(room.token)!==room)return;
   if(host){close(room);return}
   if(room.slots[slot]!==socket.id)return;
   room.slots[slot]=null;
   if(room.locked){room.locked=false;room.startedAt=0;room.duration=0;ns.to(room.host).emit("round-interrupted")}
   presence(room);
  });
  presence(room);
 });
}
