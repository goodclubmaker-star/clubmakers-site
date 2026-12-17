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

async function runFestivalRehearsal(cookie){
 const host=await connect(cookie);
 const created=await ack(host,"room:create",{hostName:"Festival rehearsal",language:"en"});assert.ok(created.ok);
 const roomCode=created.data.room.code,players=[],rounds=[],heats=[];
 let room=created.data.room,game=null;
 host.on("room:state",p=>{room=p.room});
 host.on("game:state",p=>{game=p.game});
 const waitRoom=async pred=>pred(room)?room:(await waitFor(host,"room:state",p=>pred(p.room),35000)).room;
 const waitGame=async pred=>game&&pred(game)?game:(await waitFor(host,"game:state",p=>p.game&&pred(p.game),40000)).game;
 const sameRoster=r=>r.players.length===players.length&&players.every(p=>r.players.some(q=>q.id===p.id&&q.connected));
 const scores=r=>Object.fromEntries(r.players.map(p=>[p.id,p.score]));
 const input=(p,input)=>p.s.emit("game:input",{roomCode,playerId:p.id,input});
 async function joinTo(n){
  const added=await Promise.all(Array.from({length:n-players.length},async(_,i)=>{
   const s=await connect(),deviceId=randomUUID(),name="Festival "+(players.length+i+1);
   const result=await ack(s,"room:join",{roomCode,playerName:name,deviceId});assert.ok(result.ok);
   return {s,id:result.data.player.id,name,deviceId,reconnectToken:result.data.reconnectToken};
  }));
  players.push(...added);assert.equal(new Set(players.map(p=>p.id)).size,n);
  await waitRoom(sameRoster);
 }
 async function play(gameId){
  const before=scores(await waitRoom(sameRoster));
  const selected=waitFor(host,"room:state",p=>p.room.selectedGameId===gameId&&!p.room.currentRound);
  host.emit("game:select",{roomCode,gameId});await selected;
  players.forEach(p=>p.s.emit("player:ready",{roomCode,playerId:p.id,isReady:true}));
  await waitRoom(r=>sameRoster(r)&&r.players.every(p=>p.isReady));
  const playing=waitFor(host,"game:state",p=>p.game?.gameId===gameId&&p.game.phase==="playing",35000);
  const started=performance.now();host.emit("round:start",{roomCode});
  const initial=(await playing).game;
  const current=g=>g.gameId===gameId&&g.roundNumber===initial.roundNumber;
  let winners=[],accepted=0;
  if(gameId==="tap-race"){
   for(let n=1;n<=12;n++){for(const p of players)input(p,{type:"tap"});await sleep(70)}
   await waitGame(g=>current(g)&&players.every(p=>(g.state.tapsByPlayer?.[p.id]??0)===12));
   for(let n=0;n<38;n++){input(players[0],{type:"tap"});await sleep(45)}
   const final=await waitGame(g=>current(g)&&g.state.winnerPlayerId===players[0].id);
   assert.equal(final.state.tapsByPlayer[players[0].id],50);
   for(const p of players.slice(1))assert.equal(final.state.tapsByPlayer[p.id],12);
   winners=[players[0].id];accepted=players.length*12+38;
  }else if(gameId==="nangman-reaction"||gameId==="nangman-ten"){
   if(gameId==="nangman-reaction"){
    assert.equal(initial.state.cue,false);
    input(players[0],{type:"tap"});
    await waitGame(g=>current(g)&&g.state.entries.some(e=>e.id===players[0].id&&e.status==="early"));
    await waitGame(g=>current(g)&&g.state.cue===true);
    for(const p of players.slice(1)){await sleep(65);input(p,{type:"tap"})}
   }else{
    assert.equal(initial.state.cue,true);
    await Promise.all(players.map(async(p,i)=>{await sleep(9500+i*90);input(p,{type:"tap"})}));
   }
   const final=await waitGame(g=>current(g)&&g.state.phase!=="playing"&&g.state.entries.every(e=>e.status!=="waiting"));
   const entries=final.state.entries,done=entries.filter(e=>e.status==="done");
   assert.equal(done.length,players.length-(gameId==="nangman-reaction"?1:0));
   if(gameId==="nangman-reaction")assert.equal(entries.find(e=>e.id===players[0].id).status,"early");
   assert.ok(done.every(e=>Number.isFinite(e.ms)));
   const error=e=>gameId==="nangman-ten"?Math.abs(e.ms-10000):e.ms;
   const best=Math.min(...done.map(error));winners=done.filter(e=>error(e)===best).map(e=>e.id);
   accepted=entries.length;
  }else{
   assert.equal(gameId,"nangman-numbers");
   const cells=initial.state.cells;
   for(let n=1;n<=16;n++){
    const cell=cells.find(c=>c.label===String(n));assert.ok(cell);
    for(const p of players){input(p,{type:"grid",step:initial.state.step,cell:cell.id});if(n===16)await sleep(40)}
    await waitGame(g=>current(g)&&g.state.entries.every(e=>e.progress>=n));
    await sleep(75);
   }
   const final=await waitGame(g=>current(g)&&g.state.entries.every(e=>e.finishMs!==null));
   const entries=final.state.entries;
   assert.ok(entries.every(e=>e.progress===16&&e.score===16&&e.mistakes===0));
   const best=Math.min(...entries.map(e=>e.finishMs));winners=entries.filter(e=>e.finishMs===best).map(e=>e.id);accepted=players.length*16;
  }
  const completed=await waitRoom(r=>sameRoster(r)&&r.currentRound?.roundNumber===initial.roundNumber&&r.currentRound?.phase==="finished");
  assert.ok(winners.length>0);
  const after=scores(completed);
  for(const p of players)assert.equal(after[p.id],before[p.id]+(winners.includes(p.id)?1:0),"score delta "+gameId+" "+p.name);
  const item={players:players.length,gameId,round:initial.roundNumber,acceptedInputs:accepted,winners:players.filter(p=>winners.includes(p.id)).map(p=>p.name),elapsedMs:Math.round(elapsed(started)),scores:players.map(p=>({name:p.name,score:after[p.id]}))};
  rounds.push(item);console.log("PASS rehearsal "+JSON.stringify(item));
 }
 async function tournament(body){
  const response=await fetch(base+"/nangman-tournament/"+roomCode,{method:body?"POST":"GET",headers:{origin:base,cookie,"content-type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
  assert.equal(response.status,200,"tournament "+(body?.action??"GET"));
  return (await response.json()).tournament;
 }
 async function fruitHeat(){
  const before=scores(await waitRoom(sameRoster));
  let t=await tournament({action:"create",revision:0,game:"과일 자르기",size:4,players:players.map(({id,name})=>({id,name}))});
  const groups=t.stages[0].matches.map(m=>m.players.length);
  assert.equal(groups.reduce((a,b)=>a+b,0),players.length);assert.ok(groups.every(n=>n>=2&&n<=4));
  const m=t.stages[0].matches[0],memberIds=m.players.map(p=>p.id);
  const nsp=(auth,hostCookie)=>{const s=io(base+"/nangman-fruit",{autoConnect:false,reconnection:false,forceNew:true,transports:["websocket"],extraHeaders:{origin:base,...(hostCookie?{cookie:hostCookie}:{})},auth});sockets.push(s);return s};
  const fh=nsp({role:"game",heat:{parent:roomCode,revision:String(t.revision),match:m.id,instance:t.instance}},cookie);
  const paired=waitFor(fh,"pairing",p=>typeof p.url==="string",10000);fh.connect();
  const pairing=await paired,url=new URL(pairing.url);
  assert.equal(url.searchParams.get("parent"),roomCode);
  assert.equal(await ack(fh,"fruit-start",30),false);
  async function invite(p){
   const response=await fetch(base+"/nangman-tournament/"+roomCode+"?handoff=1",{method:"POST",headers:{origin:base,"content-type":"application/json"},body:JSON.stringify({deviceId:p.deviceId,reconnectToken:p.reconnectToken})});
   assert.equal(response.status,200);return (await response.json()).invitation;
  }
  const invitations=await Promise.all(players.map(invite));
  players.forEach((p,i)=>{if(memberIds.includes(p.id))assert.equal(invitations[i]?.url,pairing.url);else assert.equal(invitations[i],null)});
  const allPresent=waitFor(fh,"presence",p=>p.controller===memberIds.length,10000);
  const controllers=await Promise.all(memberIds.map(async(id,slot)=>{
   const p=players.find(p=>p.id===id),s=nsp({role:"controller",token:url.hash.slice(1),deviceId:p.deviceId,reconnectToken:p.reconnectToken});
   const assigned=waitFor(s,"slot",p=>Number.isInteger(p.slot),10000);s.connect();assert.equal((await assigned).slot,slot);return s;
  }));
  await allPresent;
  assert.equal(await ack(fh,"fruit-start",30),true);
  const simulatedScores=memberIds.map((_,slot)=>({slot,score:100+slot}));
  assert.equal(await ack(fh,"fruit-result",simulatedScores),false,"must reject premature results");
  const observed=controllers.map((s,slot)=>waitFor(fh,"orientation",p=>p.slot===slot&&p.touch?.active===true,10000));
  controllers.forEach((s,slot)=>s.emit("orientation",{touch:{x:.2+slot*.1,y:.5,active:true},t:100}));
  await Promise.all(observed);
  // Trusted host reports synthetic scores after the original 30-second wall-clock gate.
  // This tests relay and tournament integration, not fruit engine scoring or physical sensors.
  await sleep(30500);
  assert.equal(await ack(fh,"fruit-result",simulatedScores),true);
  t=await tournament();
  assert.deepEqual(t.stages[0].matches[0].ranking,[...memberIds].reverse());
  assert.ok((await Promise.all(players.map(invite))).every(v=>v===null));
  controllers.forEach(s=>s.close());fh.close();
  let manualHeats=0;
  while(!t.champion){
   const match=t.stages.at(-1).matches.find(m=>!m.winner);assert.ok(match);
   t=await tournament({action:"ranking",revision:t.revision,match:match.id,ranking:match.players.map(p=>p.id)});manualHeats++;
   assert.ok(manualHeats<10);
  }
  assert.equal(t.standings.length,players.length);assert.equal(new Set(t.standings.map(s=>s.player.id)).size,players.length);
  assert.deepEqual(scores(await waitRoom(sameRoster)),before);
  const item={players:players.length,groups,linkedControllers:controllers.length,nonGroupInvitations:0,earlyResultRejected:true,relaySamples:observed.length,syntheticTrustedHostScore:true,remainingManualHeats:manualHeats,standingsCount:t.standings.length};
  heats.push(item);console.log("PASS fruit relay + bracket "+JSON.stringify(item));
  await tournament({action:"reset",revision:t.revision});
 }
 await joinTo(10);
 for(const game of ["tap-race","nangman-reaction","nangman-ten","nangman-numbers"])await play(game);
 await fruitHeat();
 const before=scores(await waitRoom(sameRoster)),p=players[0];
 p.s.close();
 await waitRoom(r=>r.players.some(q=>q.id===p.id&&!q.connected));
 p.s=await connect();
 const resumed=await ack(p.s,"session:resume",{deviceId:p.deviceId,reconnectToken:p.reconnectToken,language:"en"});
 assert.ok(resumed.ok);assert.equal(resumed.data.player.id,p.id);p.reconnectToken=resumed.data.reconnectToken;
 assert.deepEqual(scores(await waitRoom(sameRoster)),before);
 await joinTo(12);
 for(const [id,score] of Object.entries(before))assert.equal(scores(room)[id],score);
 for(const game of ["tap-race","nangman-reaction","nangman-ten","nangman-numbers"])await play(game);
 await fruitHeat();
 assert.ok(players.every(p=>p.s.connected));assert.ok(host.connected);
 return {roomRetained:true,initialPlayers:10,lateJoins:2,resumedSameIdentity:true,rounds,fruitHeats:heats,finalPlayers:12,unexpectedDisconnects:0};
}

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
 for(const s of sockets)s.close();
 report.rehearsal=await runFestivalRehearsal(login.headers.get("set-cookie").split(";")[0]);
 await writeFile(process.env.LOAD_REPORT??"load-report.json",JSON.stringify(report,null,2));
 console.log("PASS 10-to-12 participant multi-game rehearsal");
}finally{for(const s of sockets)s.close()}
