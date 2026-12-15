// P28: outside-container client load; server limited to 1 CPU / 2 GiB by CI.
// Loopback latency is NOT a measurement of Singapore/phone Internet latency.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {performance} from "node:perf_hooks";
import {writeFile} from "node:fs/promises";
import {io} from "socket.io-client";
const base=process.env.LOAD_BASE??"http://127.0.0.1:3001";
const sockets=[],rtt=[],burstLatency=[],joinLatency=[],healthLatency=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ack=(s,e,p)=>new Promise((r,j)=>s.timeout(5000).emit(e,p,(err,v)=>err?j(err):r(v)));
const elapsed=t=>performance.now()-t;
const summary=values=>{const v=[...values].sort((a,b)=>a-b);const q=p=>Math.round(v[Math.max(0,Math.ceil(v.length*p)-1)]*10)/10;return {samples:v.length,p50:q(.5),p95:q(.95),max:q(1)}};
async function connect(cookie){
 const s=io(base,{autoConnect:false,reconnection:false,forceNew:true,transports:["websocket"],extraHeaders:{origin:base,...(cookie?{cookie}:{})}});
 sockets.push(s);
 await new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(Error("connect timeout")),5000);s.once("server:hello",()=>{clearTimeout(timer);resolve()});s.once("connect_error",e=>{clearTimeout(timer);reject(e)});s.connect()});
 return s;
}
function waitFor(s,event,pred,ms=25000){return new Promise((resolve,reject)=>{const t=setTimeout(()=>{s.off(event,h);reject(Error("timeout "+event))},ms);function h(p){if(pred(p)){clearTimeout(t);s.off(event,h);resolve(p)}}s.on(event,h)})}
let sent=0,observed=0;
try{
 const login=await fetch(base+"/nangman-admin",{method:"POST",headers:{origin:base},body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});
 assert.equal(login.status,303);
 const host=await connect(login.headers.get("set-cookie").split(";")[0]);
 const room=await ack(host,"room:create",{hostName:"P28 load",language:"en"});assert.ok(room.ok);
 const roomCode=room.data.room.code;
 const players=await Promise.all(Array.from({length:15},async(_,i)=>{
  const start=performance.now(),s=await connect();
  const result=await ack(s,"room:join",{roomCode,playerName:"Load "+(i+1),deviceId:randomUUID()});
  assert.ok(result.ok);joinLatency.push(elapsed(start));return {s,id:result.data.player.id};
 }));
 const ids=players.map(p=>p.id);
 assert.equal(new Set(ids).size,15);
 for(let round=0;round<3;round++){
  const selected=waitFor(host,"room:state",p=>p.room.selectedGameId==="tap-race"&&!p.room.currentRound);
  host.emit("game:select",{roomCode,gameId:"tap-race"});await selected;
  const ready=waitFor(host,"room:state",p=>p.room.players.length===15&&p.room.players.every(x=>x.isReady));
  players.forEach(p=>p.s.emit("player:ready",{roomCode,playerId:p.id,isReady:true}));await ready;
  const playing=waitFor(host,"game:state",p=>p.game?.gameId==="tap-race"&&p.game.phase==="playing");
  host.emit("round:start",{roomCode});await playing;
  const pending=new Map();
  const handle=p=>{
   if(p.game?.gameId!=="tap-race"||p.game.phase!=="playing")return;
   const scores=p.game.state.tapsByPlayer??{};
   const minimum=Math.min(...ids.map(id=>scores[id]??0));
   for(const [n,t] of pending)if(minimum>=n){burstLatency.push(elapsed(t));pending.delete(n);observed+=15}
  };
  host.on("game:state",handle);
  const start=performance.now();
  const probes=[];
  for(let n=1;n<=40;n++){
   pending.set(n,performance.now());
   for(const p of players){p.s.emit("game:input",{roomCode,playerId:p.id,input:{type:"tap"}});sent++}
   if(n%5===0)for(const p of players)probes.push((async()=>{const t=performance.now();await ack(p.s,"server:time",{});rtt.push(elapsed(t))})());
   if(n%10===0)probes.push((async()=>{const t=performance.now();const response=await fetch(base+"/health");assert.ok(response.ok);await response.arrayBuffer();healthLatency.push(elapsed(t))})());
   await sleep(Math.max(0,start+n*70-performance.now()));
  }
  await Promise.all(probes);
  for(let n=0;pending.size&&n<100;n++)await sleep(20);
  host.off("game:state",handle);
  assert.equal(pending.size,0,"all 40 tap bursts must be reflected for every player");
  const finished=waitFor(host,"room:state",p=>p.room.currentRound?.phase==="finished");
  for(let i=0;i<10;i++){players[0].s.emit("game:input",{roomCode,playerId:players[0].id,input:{type:"tap"}});await sleep(45)}
  const result=await finished;assert.equal(result.room.players.length,15);
  assert.ok(result.room.players.find(p=>p.id===players[0].id).score>=round+1);
 }
 assert.equal(sent,1800);assert.equal(observed,sent);
 const report={environment:"GitHub runner loopback; dedicated Docker server 1 CPU / 2 GiB",players:15,rounds:3,scheduledTapsPerSecond:Math.round(15/.07),sent,observed,joinMs:summary(joinLatency),serverAckRttMs:summary(rtt),allPlayerBurstToHostMs:summary(burstLatency),healthMs:summary(healthLatency)};
 console.log(JSON.stringify(report,null,2));
 await writeFile(process.env.LOAD_REPORT??"load-report.json",JSON.stringify(report,null,2));
 // Broad regression gates, not an end-user latency SLA.
 assert.ok(report.serverAckRttMs.p95<250,"loopback ack p95 >=250ms");
 assert.ok(report.allPlayerBurstToHostMs.p95<500,"burst convergence p95 >=500ms");
 assert.ok(sockets.every(s=>s.connected),"unexpected disconnect");
 console.log("PASS constrained 15-player input load, no missing bursts, responsive health and server acknowledgements");
}finally{for(const s of sockets)s.close()}
