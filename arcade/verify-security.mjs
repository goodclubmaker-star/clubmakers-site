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
  const anonymous=await fetch(base+"/nangman-admin",{redirect:"manual"});assert.equal(anonymous.status,303);assert.equal(anonymous.headers.get("location"),"/");assert.match(anonymous.headers.get("set-cookie"),/^na_host=.*HttpOnly/);
  const host=await connect(cookie), p1=await connect(), p2=await connect();
  assert.equal((await ack(p1,"room:create",{hostName:"intruder",language:"en"})).ok,false);
  const created=await ack(host,"room:create",{hostName:"Host",language:"en"});
  assert.equal(created.ok,true);
  const roomCode=created.data.room.code;
  assert.equal((await ack(p1,"room:create",{roomCode,hostName:"intruder",language:"en"})).ok,false);
  // Tournament runs beside external games, never rewrites their rules or room scores.
  const endpoint=base+"/nangman-tournament/"+roomCode;
  assert.equal((await fetch(endpoint)).status,403);
  const request=async (body,origin=base,auth=cookie)=>{
   const response=await fetch(endpoint,{method:"POST",headers:{cookie:auth,origin,"content-type":"application/json"},body:JSON.stringify(body)});
   return {status:response.status,data:await response.json()};
  };
  const entrants=Array.from({length:15},(_,i)=>({id:"entrant-"+i,name:"참가자 "+(i+1)}));
  const create={action:"create",size:4,game:"카트 경주",players:entrants,revision:0};
  assert.equal((await request(create,"https://wrong.example")).status,403);
  assert.equal((await request(create,base,"")).status,403);
  assert.equal((await request({...create,players:[entrants[0],entrants[0]]})).status,400);
  for(const size of [2,3,4]){
   let response=await request({...create,size});
   assert.equal(response.status,200);
   let t=response.data.tournament;
   const first=t.stages[0].matches;
   assert.equal(first.flatMap(m=>m.players).length,15);
   assert.equal(new Set(first.flatMap(m=>m.players.map(p=>p.id))).size,15);
   assert.ok(first.every(m=>m.players.length<=size&&(m.players.length>=2||m.bye)));
   if(size===4)assert.deepEqual(first.map(m=>m.players.length),[4,4,4,3]);
   if(size===2)assert.equal(first.filter(m=>m.bye).length,1);
   const shared=await fetch(endpoint,{headers:{cookie}});assert.deepEqual((await shared.json()).tournament,t);
   assert.equal((await request({...create,size})).status,409);
   let rounds=0;
   while(!t.champion){
    assert.ok(++rounds<16);
    const match=t.stages.at(-1).matches.find(m=>m.winner===null);
    assert.ok(match);
    const command={action:"ranking",revision:t.revision,match:match.id,ranking:match.players.map(p=>p.id)};
    assert.equal((await request({...command,ranking:match.players.map(()=>match.players[0].id)})).status,400);
    if(match.players.length>2)assert.equal((await request({action:"winner",revision:t.revision,match:match.id,winner:match.players[0].id})).status,400);
    response=await request(command);assert.equal(response.status,200);t=response.data.tournament;
    assert.equal((await request(command)).status,409);
   }
   assert.ok(entrants.some(p=>p.id===t.champion.id));
   assert.equal(t.standings.length,15);
   assert.equal(new Set(t.standings.map(p=>p.player.id)).size,15);
   assert.equal(t.standings[0].player.id,t.champion.id);
   assert.equal(t.standings[0].rank,1);
   assert.ok(t.standings.every((p,i)=>i===0||p.rank>=t.standings[i-1].rank));
   if(size===4)assert.deepEqual(t.standings.map(p=>p.rank),[1,2,3,4,5,5,5,5,9,9,9,9,13,13,13]);
   assert.equal((await request({action:"reset",revision:t.revision})).status,200);
  }
  console.log("PASS 15 entrant tournaments, all 2/3/4 modes, byes, shared state, winner validation and stale command rejection");
  // P27: completed tournaments survive reset; no duplicate results from stale commands.
  const resultsEndpoint=endpoint+"?results=1";
  assert.equal((await fetch(resultsEndpoint)).status,403);
  assert.equal((await fetch(resultsEndpoint,{headers:{cookie,origin:"https://wrong.example"}})).status,403);
  const results=async()=>{const response=await fetch(resultsEndpoint,{headers:{cookie}});assert.equal(response.status,200);return (await response.json()).results};
  const archive=await results();
  assert.equal(archive.records.length,3);
  assert.equal(new Set(archive.records.map(r=>r.id)).size,3);
  assert.equal(archive.standings.length,15);
  assert.equal(archive.standings.reduce((s,r)=>s+r.gold,0),3);
  assert.equal(archive.standings.reduce((s,r)=>s+r.silver,0),3);
  assert.ok(archive.standings.reduce((s,r)=>s+r.bronze,0)>=3);
  assert.ok(archive.standings.every(r=>r.points===0));
  assert.equal(archive.omitted,0);
  console.log("PASS event history survives tournament reset, distinct committed records and medal counts");

  // P17: native room isolation, no capacity inflation or game changes across rooms.
  assert.equal(created.data.room.availableGames.length,17);
  assert.ok(created.data.room.availableGames.every(g=>g.id!=="air-hockey"&&g.id!=="drift-racer"&&g.id!=="flatterfluff"&&g.id!=="chaos-kommando"));
  for(const [id,cap] of [["air-hockey",2],["drift-racer",4],["flatterfluff",6],["chaos-kommando",6]]){
   const driver=await connect(cookie);
   const heat=await ack(driver,"room:create",{hostName:"NANGMAN HEAT:"+id,language:"en"});
   assert.ok(heat.ok);
   const code=heat.data.room.code;
   assert.notEqual(code,roomCode);
   assert.equal(heat.data.room.selectedGameId,id);
   assert.deepEqual(heat.data.room.availableGames.map(g=>[g.id,g.maxPlayers]),[[id,cap]]);
   const viewers=await Promise.all(Array.from({length:cap+1},()=>connect()));
   const joinedPlayers=[];
   for(let i=0;i<cap;i++){
    const joined=await ack(viewers[i],"room:join",{roomCode:code,playerName:"Heat "+i,deviceId:randomUUID()});
    assert.ok(joined.ok);
    assert.equal(joined.data.room.players.length,i+1);joinedPlayers.push(joined.data.player);
   }
   assert.equal((await ack(viewers[cap],"room:join",{roomCode:code,playerName:"Extra",deviceId:randomUUID()})).ok,false);
   const deniedHeat=event(driver,"room:error");driver.emit("game:select",{roomCode:code,gameId:"tap-race"});await deniedHeat;
   if(id==="flatterfluff"||id==="chaos-kommando"){
    const selected=event(host,"room:state",p=>p.room.selectedGameId===id);host.emit("game:select",{roomCode,gameId:id});const main=await selected;
    assert.equal(main.room.code,roomCode);assert.equal(main.room.players.length,0);assert.ok(main.room.availableGames.some(g=>g.id===id&&g.maxPlayers===6));
    const menu=event(host,"room:state",p=>p.room.selectedGameId===null);host.emit("game:select",{roomCode,gameId:null});assert.equal((await menu).room.availableGames.length,17);
   }else{const deniedMain=event(host,"room:error");host.emit("game:select",{roomCode,gameId:id});await deniedMain}
   const attached=await ack(driver,"room:create",{roomCode:code,hostName:"Reattach",language:"en"});
   assert.equal(attached.data.room.selectedGameId,id);
   assert.equal(attached.data.room.players.length,cap);
   assert.equal(attached.data.room.availableGames.length,1);
   assert.equal((await ack(viewers[cap],"room:create",{hostName:"NANGMAN HEAT:"+id,language:"en"})).ok,false);
   if(id==="flatterfluff"){
    assert.equal(heat.data.room.availableGames[0].displayName,"움직이는 표적 맞히기");
    const waitGame=(pred,ms=18000)=>new Promise((resolve,reject)=>{
      const h=p=>{if(p.game?.gameId===id&&pred(p.game)){clearTimeout(timer);driver.off("game:state",h);resolve(p.game.state)}};
      const timer=setTimeout(()=>{driver.off("game:state",h);reject(Error("target game state timeout"))},ms);
      driver.on("game:state",h);
    });
    const ready=waitGame(g=>g.phase==="playing");
    joinedPlayers.forEach((p,i)=>viewers[i].emit("player:ready",{roomCode:code,playerId:p.id,isReady:true}));
    await new Promise(r=>setTimeout(r,400));driver.emit("round:start",{roomCode:code});
    const initial=await ready;assert.equal(initial.players.length,6);assert.ok(initial.targets.length>0);
    assert.equal(initial.roundDurationMs,60000);
    const playerId=joinedPlayers[0].id,first=initial.players.find(p=>p.playerId===playerId);
    const moved=waitGame(g=>g.phase==="playing"&&g.state.players.some(p=>p.playerId===playerId&&p.aimX>first.aimX+.02));
    viewers[0].emit("game:input",{roomCode:code,playerId,input:{type:"aim",aimX:1,aimY:0}});
    await moved;
    viewers[0].emit("game:input",{roomCode:code,playerId,input:{type:"aim",aimX:0,aimY:0}});
    const shot=waitGame(g=>g.state.players.some(p=>p.playerId===playerId&&p.shots===1&&p.ammo===5));
    viewers[0].emit("game:input",{roomCode:code,playerId,input:{type:"shoot"}});await shot;
    assert.ok((await ack(driver,"round:abort",{roomCode:code})).ok);
    for(const file of ["sugar-prairie.png","scout.png","flier.png","captain.png","ammo-crate.png"]){
      const res=await fetch(base+"/flatterfluff/"+file);assert.equal(res.status,200);assert.match(res.headers.get("content-type"),/image\/png/);
    }
    console.log("PASS 6-player Flatterfluff original runtime, moving aim, shot and ammo, assets and seventh entrant rejection");
   }
   if(id==="chaos-kommando"){
    assert.equal(heat.data.room.availableGames[0].displayName,"지형 파괴 대전");
    const waitGame=(pred,ms=22000)=>event(driver,"game:state",p=>p.game?.gameId===id&&pred(p.game),ms).then(p=>p.game.state);
    const ready=waitGame(g=>g.phase==="playing");
    joinedPlayers.forEach((p,i)=>viewers[i].emit("player:ready",{roomCode:code,playerId:p.id,isReady:true}));
    await sleep(400);driver.emit("round:start",{roomCode:code});
    const initial=await ready;
    assert.equal(initial.players.length,6);
    assert.ok(initial.players.every(p=>p.units.length===2));
    assert.equal(initial.settings.turnSeconds,20);
    assert.ok(initial.terrain.worldWidth>0&&initial.terrain.worldHeight>0);
    assert.ok(Array.isArray(initial.terrain.carves));
    const active=joinedPlayers.findIndex(p=>p.id===initial.turn.currentPlayerId);assert.ok(active>=0);
    await sleep(1350);
    const next=waitGame(g=>g.phase==="playing"&&g.state.turn.turnNumber>initial.turn.turnNumber);
    viewers[active].emit("game:input",{roomCode:code,playerId:joinedPlayers[active].id,input:{type:"end-turn"}});
    const advanced=await next;assert.notEqual(advanced.turn.currentPlayerId,initial.turn.currentPlayerId);
    assert.ok((await ack(driver,"round:abort",{roomCode:code})).ok);
    const icon=await fetch(base+"/chaos-kommando/icon.svg");assert.equal(icon.status,200);
    assert.match(icon.headers.get("content-type"),/image\/svg/);
    console.log("PASS six-player original artillery state, 2-character squads, 20s turns, turn transition, assets and seventh entrant rejection");
   }
  }
  const original=await ack(host,"room:create",{roomCode,hostName:"Host",language:"en"});
  assert.equal(original.data.room.players.length,0);
  assert.equal(original.data.room.availableGames.length,17);
  console.log("PASS original 16-game lobby isolated from capped native 2/4/6-person heat rooms");
  const deviceId=randomUUID();
  const a=await ack(p1,"room:join",{roomCode,playerName:"One",deviceId});
  const secondDevice=randomUUID();
  const b=await ack(p2,"room:join",{roomCode,playerName:"Two",deviceId:secondDevice});
  assert.ok(a.ok&&b.ok);
  assert.equal((await ack(p2,"room:join",{roomCode,playerName:"Imposter",deviceId})).ok,false);
  const playerId=a.data.player.id, other=b.data.player.id;
  // Bound heat: the parent player IDs and server-recorded devices are authoritative.
  const tournament=(await request({action:"create",size:2,game:"3D 에어하키",players:[a.data.player,b.data.player].map(p=>({id:p.id,name:p.name})),revision:0})).data.tournament;
  assert.ok(tournament);
  const heatName="NANGMAN HEAT:air-hockey:"+roomCode+":"+tournament.revision+":"+tournament.stages[0].matches[0].id+":"+tournament.instance;
  const heatHost=await connect(cookie);
  const heat=await ack(heatHost,"room:create",{hostName:heatName,language:"en"});assert.ok(heat.ok);
  const heatCode=heat.data.room.code;
  const duplicateHost=await connect(cookie);
  assert.equal((await ack(duplicateHost,"room:create",{hostName:heatName,language:"en"})).data.room.code,heatCode);
  const heatPhone1=await connect(),heatPhone2=await connect(),outsider=await connect();
  assert.equal((await ack(outsider,"room:join",{roomCode:heatCode,playerName:"One",deviceId:randomUUID()})).ok,false);
  assert.equal((await ack(p1,"room:join",{roomCode:heatCode,playerName:"One",deviceId})).ok,false);
  const one=await ack(heatPhone1,"room:join",{roomCode:heatCode,playerName:"Same name",deviceId});
  const two=await ack(heatPhone2,"room:join",{roomCode:heatCode,playerName:"Same name",deviceId:secondDevice});
  assert.ok(one.ok&&two.ok);
  assert.equal((await ack(host,"room:create",{roomCode,hostName:"Host",language:"en"})).data.room.players.length,2);
  assert.equal((await request({action:"reset",revision:tournament.revision})).status,200);
  assert.equal((await ack(heatHost,"room:create",{hostName:heatName,language:"en"})).ok,false);
  console.log("PASS bound heat device roster, same-name players, duplicate room reuse, main identity preservation and stale request rejection");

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
  // P31: closing one of two authenticated host connections must not pause.
  const spare=await connect(cookie);
  assert.ok((await ack(spare,"room:create",{roomCode,hostName:"Backup host",language:"en"})).ok);
  spare.close();await sleep(250);
  const attachedAfterSpare=await ack(host,"room:create",{roomCode,hostName:"Host",language:"en"});
  assert.ok(attachedAfterSpare.ok&&!attachedAfterSpare.data.room.pausedBy);
  console.log("P31 backup host departed, main host still active");
  // Last host leaves: pause the authoritative clock and reject input while held.
  const autoPaused=event(p1,"room:state",p=>!!p.room.pausedBy);
  host.close();await autoPaused;console.log("P31 last host paused room");
  for(let i=0;i<5;i++)p1.emit("game:input",{roomCode,playerId,input:{type:"tap"}});
  await sleep(250);
  const restoredHost=await connect(cookie);
  const heldState=event(restoredHost,"game:state",p=>p.game?.gameId==="tap-race"&&p.game.phase==="playing");
  const recovered=await ack(restoredHost,"room:create",{roomCode,hostName:"Recovered host",language:"en"});
  assert.ok(recovered.ok&&recovered.data.room.pausedBy);
  const held=await heldState;
  assert.equal(held.game.state.tapsByPlayer[playerId],0);
  const resumedRound=event(p1,"room:state",p=>p.room.currentRound?.phase==="playing"&&!p.room.pausedBy);
  restoredHost.emit("round:pause",{roomCode,paused:false});await resumedRound;
  console.log("PASS redundant host remains live; last host disconnect freezes input, reconnect preserves pause and explicit resume");
  const finish=event(restoredHost,"room:state",p=>["result","scoreboard","finished"].includes(p.room.currentRound?.phase));
  for(let i=0;i<55;i++){p1.emit("game:input",{roomCode,playerId,input:{type:"tap"}});await sleep(40)}
  await finish;
  const withRound=await results();
  const rounds=withRound.records.filter(r=>r.kind==="round");
  assert.equal(rounds.length,1);
  assert.ok(rounds[0].rows.some(r=>r.id===playerId&&r.rank===1&&r.points>0));
  assert.equal(withRound.records.filter(r=>r.kind==="tournament").length,3);
  assert.equal((await results()).records.length,withRound.records.length);
  assert.ok(!JSON.stringify(withRound).includes(a.data.reconnectToken));
  console.log("PASS committed round captured once; result export excludes reconnect credentials");
  const fresh=await connect();
  const resumed=await ack(fresh,"session:resume",{deviceId,reconnectToken:a.data.reconnectToken});
  assert.equal(resumed.ok,true);assert.equal(resumed.data.player.id,playerId);
  console.log("PASS admin auth, host takeover denial, identity protection, legitimate full round and token reconnect");
} finally { for(const s of sockets)s.close(); }
