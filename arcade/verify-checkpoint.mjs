// P32: real restart on a mounted Docker volume. Test credentials kept in temporary runner directory.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {readFile,writeFile} from "node:fs/promises";
import {io} from "socket.io-client";
const base="http://127.0.0.1:3002",stateFile=process.env.CHECKPOINT_TEST_STATE;
const sockets=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ack=(s,e,p)=>new Promise((r,j)=>s.timeout(8000).emit(e,p,(err,v)=>err?j(err):r(v)));
async function connect(cookie){
 const s=io(base,{autoConnect:false,forceNew:true,reconnection:false,transports:["websocket"],extraHeaders:{origin:base,...(cookie?{cookie}:{})}});
 sockets.push(s);
 await new Promise((r,j)=>{const t=setTimeout(()=>j(Error("connect timeout")),8000);s.once("server:hello",()=>{clearTimeout(t);r()});s.once("connect_error",e=>{clearTimeout(t);j(e)});s.connect()});return s;
}
function wait(s,pred){return new Promise((r,j)=>{const t=setTimeout(()=>{s.off("room:state",h);j(Error("round state timeout"))},30000);function h(p){if(pred(p.room)){clearTimeout(t);s.off("room:state",h);r(p.room)}}s.on("room:state",h)})}
try{
 const response=await fetch(base+"/nangman-admin",{method:"POST",headers:{origin:base},body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});assert.equal(response.status,303);
 const cookie=response.headers.get("set-cookie").split(";")[0],host=await connect(cookie);
 if(process.argv[2]==="seed"){
  const room=await ack(host,"room:create",{hostName:"Checkpoint",language:"en"});assert.ok(room.ok);
  const code=room.data.room.code;
  const players=await Promise.all(Array.from({length:15},async(_,i)=>{
   const s=await connect(),deviceId=randomUUID();
   const joined=await ack(s,"room:join",{roomCode:code,playerName:"CP "+i,deviceId});assert.ok(joined.ok);
   return {s,deviceId,id:joined.data.player.id,token:joined.data.reconnectToken,name:joined.data.player.name};
  }));
  const selected=wait(host,r=>r.selectedGameId==="tap-race");host.emit("game:select",{roomCode:code,gameId:"tap-race"});await selected;
  const ready=wait(host,r=>r.players.length===15&&r.players.every(p=>p.isReady));
  for(const p of players)p.s.emit("player:ready",{roomCode:code,playerId:p.id,isReady:true});await ready;
  const playing=wait(host,r=>r.currentRound?.phase==="playing");host.emit("round:start",{roomCode:code});await playing;
  const finished=wait(host,r=>r.currentRound?.phase==="finished");
  for(let i=0;i<50;i++){players[0].s.emit("game:input",{roomCode:code,playerId:players[0].id,input:{type:"tap"}});await sleep(45)}
  const done=await finished;assert.ok(done.players.find(p=>p.id===players[0].id).score>0);
  const endpoint=base+"/nangman-tournament/"+code;
  async function post(body){const res=await fetch(endpoint,{method:"POST",headers:{cookie,origin:base,"content-type":"application/json"},body:JSON.stringify(body)});assert.equal(res.status,200);return (await res.json()).tournament}
  let t=await post({action:"create",revision:0,size:4,game:"Checkpoint Cup",players:players.map(({id,name})=>({id,name}))});
  const m=t.stages[0].matches[0];t=await post({action:"ranking",revision:t.revision,match:m.id,ranking:m.players.map(p=>p.id)});
  assert.equal(t.stages[0].matches.filter(m=>m.winner).length,1);
  const nextReady=wait(host,r=>r.players.every(p=>p.isReady));
  for(const p of players)p.s.emit("player:ready",{roomCode:code,playerId:p.id,isReady:true});await nextReady;
  const nextPlaying=wait(host,r=>r.currentRound?.phase==="playing");host.emit("round:start",{roomCode:code});await nextPlaying;
  await sleep(2200);
  await writeFile(stateFile,JSON.stringify({code,players:players.map(({s,...p})=>p),score:done.players.find(p=>p.id===players[0].id).score,instance:t.instance,revision:t.revision}),{mode:0o600});
  console.log("PASS checkpoint seed: finished score, partial tournament, unfinished second round");
 }else{
  const saved=JSON.parse(await readFile(stateFile,"utf8"));
  const restored=await ack(host,"room:create",{roomCode:saved.code,hostName:"Recovered",language:"en"});assert.ok(restored.ok);
  const room=restored.data.room;assert.equal(room.code,saved.code);assert.equal(room.players.length,15);assert.equal(room.currentRound,null);assert.equal(room.selectedGameId,null);
  assert.ok(room.players.every(p=>!p.connected&&!p.isReady));
  assert.equal(room.players.find(p=>p.id===saved.players[0].id).score,saved.score);
  const endpoint=base+"/nangman-tournament/"+saved.code;
  const state=await fetch(endpoint,{headers:{cookie}});assert.equal(state.status,200);const t=(await state.json()).tournament;
  assert.equal(t.instance,saved.instance);assert.equal(t.revision,saved.revision);assert.equal(t.stages[0].matches.filter(m=>m.winner).length,1);
  const results=(await (await fetch(endpoint+"?results=1",{headers:{cookie}})).json()).results;assert.equal(results.records.length,1);
  for(const p of saved.players){const s=await connect();const resumed=await ack(s,"session:resume",{deviceId:p.deviceId,reconnectToken:p.token});assert.ok(resumed.ok);assert.equal(resumed.data.player.id,p.id)}
  const authHeaders={cookie,origin:base,"content-type":"application/json"};
  const post=body=>fetch(endpoint,{method:"POST",headers:authHeaders,body:JSON.stringify(body)});
  const stale=await post({action:"reset",revision:saved.revision-1});assert.equal(stale.status,409);
  const duplicate=await post({action:"ranking",revision:t.revision,match:t.stages[0].matches[0].id,ranking:t.stages[0].matches[0].ranking});assert.equal(duplicate.status,400);
  let bracket=t,remaining=0;
  while(!bracket.champion){
   const match=bracket.stages.at(-1).matches.find(m=>m.winner===null);
   assert.ok(match);assert.ok(++remaining<=5);
   const response=await post({action:"ranking",revision:bracket.revision,match:match.id,ranking:match.players.map(p=>p.id)});
   assert.equal(response.status,200);bracket=(await response.json()).tournament;
  }
  assert.equal(remaining,4);assert.equal(bracket.standings.length,15);
  assert.deepEqual(new Set(bracket.standings.map(r=>r.player.id)),new Set(saved.players.map(p=>p.id)));
  const final=(await (await fetch(endpoint+"?results=1",{headers:{cookie}})).json()).results;
  assert.equal(final.records.length,2);assert.equal(final.records.filter(r=>r.kind==="tournament").length,1);
  assert.equal(final.standings.reduce((n,r)=>n+r.gold,0),1);
  assert.equal(final.standings.reduce((n,r)=>n+r.points,0),saved.score);
  console.log("PASS 15-player replacement: original QR and identities, partial 4-player bracket resumed to champion, stale/duplicate updates rejected, committed results exactly once");
 }
}finally{for(const s of sockets)s.close()}
