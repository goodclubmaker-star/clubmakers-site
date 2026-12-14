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
  const clients=await Promise.all(Array.from({length:15},()=>connect()));
  const joins=await Promise.all(clients.map((s,i)=>ack(s,"room:join",{roomCode,playerName:"Guest "+(i+1),deviceId:randomUUID()})));
  assert.ok(joins.every(j=>j.ok));assert.equal(new Set(joins.map(j=>j.data.player.id)).size,15);
  const overflow=await connect();
  assert.equal((await ack(overflow,"room:join",{roomCode,playerName:"Guest 16",deviceId:randomUUID()})).ok,false);
  console.log("PASS 16th entrant rejected");
  const allReady=new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error("15 participants not synchronized")),10000);
    host.on("room:state",p=>{if(p.room.players?.length===15&&p.room.players.every(x=>x.isReady)){clearTimeout(t);resolve()}});
  });
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  await allReady;
  function state(pred,ms=65000) {
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{host.off("room:state",handler);reject(Error("round state timeout"))},ms);
      function handler(p){if(pred(p.room)){clearTimeout(timer);host.off("room:state",handler);resolve(p.room)}}
      host.on("room:state",handler);
    });
  }
  const selected=state(r=>r.selectedGameId==="tap-race");
  host.emit("game:select",{roomCode,gameId:"tap-race"});
  await selected;
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  await sleep(300);
  const racing=state(r=>r.currentRound?.phase==="playing");
  host.emit("round:start",{roomCode}); await racing;
  const raceDone=state(r=>r.currentRound?.phase==="finished");
  for(let n=0;n<52;n++){
    clients.forEach((s,i)=>s.emit("game:input",{roomCode,playerId:joins[i].data.player.id,input:{type:"tap"}}));
    await sleep(45);
  }
  const result=await raceDone;
  assert.equal(result.players.length,15);
  assert.ok(result.players.some(p=>p.score>0),"race must award score");
  console.log("PASS all 15 players in completed Tap Race with score");
  const trails=state(r=>r.selectedGameId==="light-trails");
  host.emit("game:select",{roomCode,gameId:"light-trails"});await trails;
  const live=state(r=>r.selectedGameId==="light-trails"&&r.currentRound?.phase==="playing");
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  await live;
  const trailsDone=state(r=>r.selectedGameId==="light-trails"&&r.currentRound?.phase==="finished");
  clients.forEach((s,i)=>s.emit("game:input",{roomCode,playerId:joins[i].data.player.id,input:{type:"turn",direction:i%2?"left":"right",active:true}}));
  await sleep(300);
  clients.forEach((s,i)=>s.emit("game:input",{roomCode,playerId:joins[i].data.player.id,input:{type:"turn",direction:i%2?"left":"right",active:false}}));
  assert.equal((await trailsDone).players.length,15);
  console.log("PASS all 15 players in completed Light Trails");
  console.log("PASS cross-origin rejection, admin login, 15 independent socket participants and synchronized readiness");
} finally { for(const s of sockets)s.close(); }
