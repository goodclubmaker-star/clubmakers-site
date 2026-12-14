import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { io } from "socket.io-client";
const base="http://127.0.0.1:3000", sockets=[];
const origin=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN).origin;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ack=(s,e,p)=>new Promise((r,j)=>s.timeout(8000).emit(e,p,(err,v)=>err?j(err):r(v)));
async function connect(cookie, browserOrigin=origin) {
  const s=io(base,{autoConnect:false,transports:["websocket"],forceNew:true,reconnection:false,extraHeaders:{origin:browserOrigin,...(cookie?{cookie}:{})}});
  sockets.push(s);
  await new Promise((r,j)=>{const t=setTimeout(()=>j(Error("connect timeout")),8000);s.once("server:hello",()=>{clearTimeout(t);r()});s.once("connect_error",e=>{clearTimeout(t);j(e)});s.connect()});
  return s;
}
try {
  await assert.rejects(connect(undefined,"https://untrusted.invalid"),/websocket error/i);
  const bad=await fetch(base+"/nangman-admin",{method:"POST",headers:{origin:"https://untrusted.invalid"},body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});
  assert.equal(bad.status,403);
  const good=await fetch(base+"/nangman-admin",{method:"POST",headers:{origin},body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});
  assert.equal(good.status,303);
  const host=await connect(good.headers.get("set-cookie").split(";")[0]);
  const room=await ack(host,"room:create",{hostName:"Load CI",language:"en"});
  assert.equal(room.ok,true);
  const roomCode=room.data.room.code;
  const clients=await Promise.all(Array.from({length:20},()=>connect()));
  const joins=await Promise.all(clients.map((s,i)=>ack(s,"room:join",{roomCode,playerName:"Guest "+(i+1),deviceId:randomUUID()})));
  assert.ok(joins.every(j=>j.ok));assert.equal(new Set(joins.map(j=>j.data.player.id)).size,20);
  const allReady=new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error("20 participants not synchronized")),10000);
    host.on("room:state",p=>{if(p.room.players?.length===20&&p.room.players.every(x=>x.isReady)){clearTimeout(t);resolve()}});
  });
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  await allReady;
  console.log("PASS cross-origin rejection, admin login, 20 independent socket participants and synchronized readiness");
} finally { for(const s of sockets)s.close(); }
