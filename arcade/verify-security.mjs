import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { io } from "socket.io-client";
const base="http://127.0.0.1:3000", sockets=[];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function connect(cookie) {
  const s=io(base,{autoConnect:false,transports:["websocket"],forceNew:true,extraHeaders:cookie?{cookie}:{}});
  sockets.push(s);
  await new Promise((r,j)=>{const t=setTimeout(()=>j(Error("connect timeout")),10000);s.once("server:hello",()=>{clearTimeout(t);r()});s.connect()});
  return s;
}
const ack=(s,e,p)=>new Promise((r,j)=>s.timeout(5000).emit(e,p,(err,v)=>err?j(err):r(v)));
function event(s,e,pred=()=>true,ms=20000) {
  return new Promise((r,j)=>{const t=setTimeout(()=>{s.off(e,h);j(Error("timeout "+e))},ms);function h(v){if(pred(v)){clearTimeout(t);s.off(e,h);r(v)}}s.on(e,h)});
}
try {
  assert.equal((await fetch(base+"/debug/perf-state")).status,404);
  const bad=await fetch(base+"/nangman-admin",{method:"POST",body:new URLSearchParams({secret:"incorrect"}),redirect:"manual"});
  assert.equal(bad.status,403);
  const good=await fetch(base+"/nangman-admin",{method:"POST",body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});
  assert.equal(good.status,303);
  const cookie=good.headers.get("set-cookie").split(";")[0];
  assert.match(good.headers.get("set-cookie"),/HttpOnly; SameSite=Strict; Path=\/; Max-Age=28800/);
  const remembered=await fetch(base+"/nangman-admin",{headers:{cookie},redirect:"manual"});assert.equal(remembered.status,303);assert.equal(remembered.headers.get("location"),"/");
  const anonymous=await fetch(base+"/nangman-admin",{redirect:"manual"});assert.equal(anonymous.status,200);assert.match(await anonymous.text(),/name="remember"/);
  const host=await connect(cookie), p1=await connect(), p2=await connect();
  assert.equal((await ack(p1,"room:create",{hostName:"intruder",language:"en"})).ok,false);
  const created=await ack(host,"room:create",{hostName:"Host",language:"en"});
  assert.equal(created.ok,true);
  const roomCode=created.data.room.code;
  assert.equal((await ack(p1,"room:create",{roomCode,hostName:"intruder",language:"en"})).ok,false);
  const deviceId=randomUUID();
  const a=await ack(p1,"room:join",{roomCode,playerName:"One",deviceId});
  const b=await ack(p2,"room:join",{roomCode,playerName:"Two",deviceId:randomUUID()});
  assert.ok(a.ok&&b.ok);
  assert.equal((await ack(p2,"room:join",{roomCode,playerName:"Imposter",deviceId})).ok,false);
  const playerId=a.data.player.id, other=b.data.player.id;
  assert.equal((await ack(p1,"host-control:request",{roomCode,playerId})).ok,false);
  let denied=event(p1,"room:error");p1.emit("game:select",{roomCode,gameId:"tap-race"});await denied;
  denied=event(p1,"room:error");p1.emit("player:ready",{roomCode,playerId:other,isReady:true});await denied;
  const selected=event(host,"room:state",p=>p.room.selectedGameId==="tap-race");
  host.emit("game:select",{roomCode,gameId:"tap-race"});await selected;
  p1.emit("player:ready",{roomCode,playerId,isReady:true});
  p2.emit("player:ready",{roomCode,playerId:other,isReady:true});
  await sleep(250);
  const playing=event(host,"room:state",p=>p.room.currentRound?.phase==="playing");
  host.emit("round:start",{roomCode});await playing;
  const finish=event(host,"room:state",p=>["result","scoreboard","finished"].includes(p.room.currentRound?.phase));
  for(let i=0;i<55;i++){p1.emit("game:input",{roomCode,playerId,input:{type:"tap"}});await sleep(40)}
  await finish;
  const fresh=await connect();
  const resumed=await ack(fresh,"session:resume",{deviceId,reconnectToken:a.data.reconnectToken});
  assert.equal(resumed.ok,true);assert.equal(resumed.data.player.id,playerId);
  console.log("PASS admin auth, host takeover denial, identity protection, legitimate full round and token reconnect");
} finally { for(const s of sockets)s.close(); }
