// P42 private Kaleydo trial transport. Original TV owns baseball physics and scores.
import {randomBytes} from "node:crypto";
import {createRequire} from "node:module";
import type {Server as HttpServer,IncomingMessage} from "node:http";
import type {Duplex} from "node:stream";
import {canHost,isAdmin,allowAdmission,prepareExternalHeat,externalHeatCurrent,commitExternalHeat,prepareExternalPractice,accessForHeat,accessSlot,publishExternalInvitation,type ExternalAccess,type ExternalHeat} from "./nangmanAdmin.js";
import type {RoomRecord} from "../../rooms/roomStore.js";
type Peer={readyState:number;bufferedAmount:number;send(s:string):void;close(code?:number):void;terminate():void;ping():void;on(event:string,fn:(...args:any[])=>void):void};
type Pad={pid:string;name:string;ws:Peer;slot?:number};
type Room={key:string;tv:Peer;pads:Map<string,Pad>;locked:boolean;heat?:ExternalHeat;access?:ExternalAccess;unpublish?:()=>void;interrupted:boolean;pitches:number;timer:ReturnType<typeof setTimeout>};
const require=createRequire(import.meta.url);
const {WebSocketServer}=require("ws") as {WebSocketServer:new (options:Record<string,unknown>)=>{handleUpgrade(req:IncomingMessage,socket:Duplex,head:Buffer,cb:(ws:Peer)=>void):void}};
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const num=(v:unknown,min:number,max:number,def=0)=>finite(v)?Math.max(min,Math.min(max,v)):def;
const name=(v:unknown)=>typeof v==="string"?v.replace(/[^\p{L}\p{N} _.'-]/gu,"").trim().slice(0,12)||"Player":"Player";
const vector=(v:unknown)=>Array.isArray(v)&&v.length===3&&v.every(finite)?v.map(n=>num(n,-1,1)):null;
export function sanitizeDerbyPad(v:unknown):Record<string,unknown>|null{
 if(!v||typeof v!=="object")return null;
 const m=v as Record<string,unknown>,type=m.type;
 const timing={lat:num(m.lat,0,250),...(finite(m.ts)?{ts:num(m.ts,Date.now()-1000,Date.now()+100)}:{})};
 if(type==="hello"||type==="prefs")return {type,name:name(m.name),handed:m.handed==="L"?"L":"R",...(type==="hello"?{ver:1,motion:m.motion===true}:{} )};
 if(type==="ori"){const s=vector(m.s),n=vector(m.n);return s&&n?{type,s,n,...timing}:null}
 if(type==="swing")return {type,seq:num(m.seq,0,1e9),power:num(m.power,0,1),spin:num(m.spin,-1,1),peak:num(m.peak,0,80),age:num(m.age,0,250),...timing,touch:m.touch===true,side:["fh","bh","oh"].includes(String(m.side))?m.side:"fh",attack:num(m.attack,-90,90),path:finite(m.path)?num(m.path,-180,180):null};
 if(type==="swing-start")return {type,side:m.side==="bh"?"bh":"fh",age:num(m.age,0,250),...timing};
 if(type==="prep")return {type,side:m.side==="bh"?"bh":"fh",...timing};
 // Phones cannot navigate host menus or start/abort other players' turns.
 return null;
}
export function installDerbyRelay(server:HttpServer,controllerOrigin:string,lookup:(code:string)=>RoomRecord|undefined){
 const origin=new URL(controllerOrigin).origin,rooms=new Map<string,Room>();
 const wss=new WebSocketServer({noServer:true,maxPayload:16384,perMessageDeflate:false});
 const live=new Map<Peer,boolean>();
 const send=(ws:Peer,msg:unknown)=>{if(ws.readyState===1&&ws.bufferedAmount<65536)try{ws.send(JSON.stringify(msg))}catch{}};
 const close=(r:Room)=>{
  if(rooms.get(r.key)!==r)return;rooms.delete(r.key);r.unpublish?.();clearTimeout(r.timer);
  for(const p of r.pads.values()){send(p.ws,{type:"bye",reason:"host-ended"});p.ws.close(1000)}r.pads.clear();r.tv.close(1000);
 };
 const beat=setInterval(()=>{for(const [ws,ok] of live){if(!ok){ws.terminate();live.delete(ws)}else{live.set(ws,false);try{ws.ping()}catch{ws.terminate()}}}},15000);beat.unref();
 server.on("close",()=>{clearInterval(beat);for(const r of rooms.values())close(r)});
 server.prependListener("upgrade",(req:IncomingMessage,socket:Duplex,head:Buffer)=>{
  const url=new URL(req.url??"/","http://localhost");if(url.pathname!=="/derby/ws")return;
  const role=url.searchParams.get("role"),key=url.searchParams.get("key")??"",pid=url.searchParams.get("pid")??"";
  const deny=()=>{socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");socket.destroy()};
  if(req.headers.origin!==origin||!allowAdmission(req.socket.remoteAddress??"unknown"))return deny();
  const r=rooms.get(key),parent=url.searchParams.get("parent");
  const heat=role==="tv"&&parent?prepareExternalHeat(lookup(parent),Object.fromEntries(url.searchParams),"derby"):undefined;
  const practice=url.searchParams.get("practiceParent"),access=heat?accessForHeat(heat,lookup):role==="tv"&&practice?prepareExternalPractice(lookup(practice),"derby",url.searchParams.get("expected"),lookup):undefined;
  const current=(h:ExternalHeat)=>lookup(h.parent.code)===h.parent&&externalHeatCurrent(h);
  if(role==="tv"){if(parent&&!canHost(req.headers.cookie,parent)||practice&&!canHost(req.headers.cookie,practice))return deny();if(!isAdmin(req.headers.cookie)||rooms.size>=4||parent&&!heat||practice&&!access)return deny()}
  else if(role==="pad"){if(!r||r.locked||r.pads.size>=4||!/^[-a-zA-Z0-9]{6,40}$/.test(pid)||r.pads.has(pid))return deny()}
  else return deny();
  wss.handleUpgrade(req,socket,head,(ws)=>{
   live.set(ws,true);ws.on("pong",()=>live.set(ws,true));ws.on("error",()=>ws.terminate());ws.on("close",()=>live.delete(ws));
   let tokens=40,at=Date.now();const take=()=>{const now=Date.now();tokens=Math.min(40,tokens+(now-at)*.06);at=now;if(tokens<1)return false;tokens--;return true};
   const parse=(raw:unknown)=>{try{return JSON.parse(String(raw))}catch{return null}};
   if(role==="tv"){
    const key=randomBytes(24).toString("hex");
    const room:Room={key,tv:ws,pads:new Map(),locked:false,heat,access,interrupted:false,pitches:0,timer:setTimeout(()=>close(room),2*60*60*1000)};room.timer.unref();rooms.set(key,room);
    const joinUrl=origin+"/derby/controller.html"+(access?"?parent="+access.parent.code:"")+"#"+key;
    if(access)room.unpublish=publishExternalInvitation(access,joinUrl,()=>rooms.get(key)===room&&!room.locked);
    send(ws,{type:"hello",joinUrl,padUrl:joinUrl,caUrl:null,ips:[],dev:false,pads:[]});
    ws.on("message",(raw:unknown,binary:boolean)=>{
     if(binary||!take()||rooms.get(key)!==room||!isAdmin(req.headers.cookie))return;
     const m=parse(raw);if(!m||typeof m!=="object")return;
     if(m.type==="ping"&&finite(m.t)){send(ws,{type:"pong",t:m.t,st:Date.now()});return}
     if(m.type==="arcade-start"&&room.access){
      const ok=!room.locked&&room.access.valid()&&room.pads.size===room.access.ids.length&&[5,10,15].includes(m.pitches);
      if(ok){room.locked=true;room.pitches=m.pitches;room.interrupted=false}
      send(ws,{type:"arcade-start-ack",requestId:m.requestId,ok});return;
     }
     if(m.type==="arcade-result"&&room.heat){
      let ok=false;
      if(room.locked&&!room.interrupted&&room.pitches&&current(room.heat)&&room.pads.size===room.heat.match.players.length&&Array.isArray(m.rows)&&m.rows.length===room.pads.size){
       const seen=new Set<string>();
       const rows:{slot:number;hr:number;total:number}[]=[];
       for(const row of m.rows){
        const p=room.pads.get(row?.pid);
        if(!p||p.slot===undefined||seen.has(p.pid)||!Number.isInteger(row.hr)||row.hr<0||row.hr>room.pitches||row.count!==room.pitches||!Number.isSafeInteger(row.total)||row.total<0||row.total>room.pitches*1000)break;
        seen.add(p.pid);rows.push({slot:p.slot,hr:row.hr,total:row.total});
       }
       if(rows.length===room.pads.size&&new Set(rows.map(p=>p.hr+":"+p.total)).size===rows.length){rows.sort((a,b)=>b.hr-a.hr||b.total-a.total);ok=commitExternalHeat(room.heat,rows.map(p=>p.slot))}
      }
      send(ws,{type:"arcade-result-ack",ok});return;
     }
     if(m.type!=="to-pad"||!m.msg||typeof m.msg!=="object")return;
     const p=m.msg;if(!["welcome","full","mode","fx","score"].includes(p.type))return;
     if(p.type==="mode"&&p.mode==="bat"&&!room.access)room.locked=true;
     if(m.pid==="*"){for(const pad of room.pads.values())send(pad.ws,p)}else if(typeof m.pid==="string"){const pad=room.pads.get(m.pid);if(pad)send(pad.ws,p)}
    });
    ws.on("close",()=>close(room));
   }else if(r){
    if(rooms.get(key)!==r||r.locked||r.pads.size>=4||r.pads.has(pid)){ws.close(1008);return}
    let pad:Pad|undefined;
    const admit=(slot?:number)=>{
     if(rooms.get(key)!==r||r.locked||r.pads.has(pid)||r.pads.size>=4)return false;
     const member=slot===undefined?undefined:r.access?.parent.players.get(r.access.ids[slot]);
     pad={pid,name:member?name(member.name):name(url.searchParams.get("name")),ws,slot};r.pads.set(pid,pad);
     send(r.tv,{type:"pad-join",pid,name:pad.name,transport:"ws"});send(ws,{type:"link",transport:"ws",st:Date.now()});return true;
    };
    if(!r.access&&!admit()){ws.close(1008);return}
    const authTimer=setTimeout(()=>{if(!pad)ws.close(1008)},3000);authTimer.unref();
    ws.on("message",(raw:unknown,binary:boolean)=>{
     if(binary||!take()||rooms.get(key)!==r)return;
     const m=parse(raw);if(!m||typeof m!=="object")return;
     if(!pad){
      const h=r.access;if(!h||m.type!=="arcade-auth"||!h.valid()){ws.close(1008);return}
      const slot=accessSlot(h,m.deviceId,m.reconnectToken);
      if(slot<0||[...r.pads.values()].some(p=>p.slot===slot)||!admit(slot)){ws.close(1008);return}
      clearTimeout(authTimer);return;
     }
     if(r.pads.get(pid)!==pad)return;
     if(m.type==="ping"&&finite(m.t)){send(ws,{type:"pong",t:m.t,st:Date.now()});return}
     const msg=sanitizeDerbyPad(m);if(!msg)return;
     if(msg.type==="hello"||msg.type==="prefs"){if(r.access)msg.name=pad.name;else pad.name=String(msg.name)}
     send(r.tv,{type:"pad",pid,rt:Date.now(),msg});
    });
    ws.on("close",()=>{clearTimeout(authTimer);if(!pad||r.pads.get(pid)!==pad)return;r.pads.delete(pid);if(r.locked)r.interrupted=true;send(r.tv,{type:"pad-leave",pid})});
   }
  });
 });
}
