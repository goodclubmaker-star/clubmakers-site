// Deterministic finished-round fixtures exercise the exact production result collector.
// No claim of a physical joystick race or a completed human heat.
import assert from "node:assert/strict";
import {Readable} from "node:stream";
import {createHmac} from "node:crypto";
import {handleTournament,buildEventResults,buildEventDisplay,buildAgendaMedals,buildAgendaFinal,prepareExternalHeat,externalPlayerSlot,commitExternalHeat} from "./apps/server/dist/network/socket/nangmanAdmin.js";
import {parseBoundHeat,prepareBinding,bindHeat,existingHeat,canJoinHeat,canStartHeat,roomLimit,collectHeat} from "./apps/server/dist/rooms/nangmanSmallMatch.js";
const expiry=String(Date.now()+60000),cookie="nangman_admin="+expiry+"."+createHmac("sha256",process.env.NANGMAN_ADMIN_SECRET).update(expiry).digest("hex");
const origin=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN).origin;
async function request(code,body){
 const req=Readable.from(body?[JSON.stringify(body)]:[]);req.method=body?"POST":"GET";req.headers={cookie,origin,"content-type":"application/json"};
 let status,value;const res={writeHead(s){status=s},end(v){value=JSON.parse(v)}};
 await handleTournament(req,res,code);assert.equal(status,200);return value.tournament;
}
for(const [game,gameName,n,code] of [["air-hockey","3D 에어하키",2,"QA18"],["drift-racer","3D 드리프트 레이서",4,"QA19"]]){
 const entrants=Array.from({length:n},(_,i)=>({id:"parent-"+i,name:"Same name"}));
 const parent={code,players:new Map(entrants.map((p,i)=>[p.id,{...p,deviceId:"device-"+i,reconnectToken:"token-"+i,connected:true}]))};
 const t=await request(code,{action:"create",game:gameName,size:n,players:entrants,revision:0});
 const match=t.stages[0].matches[0],input=parseBoundHeat("NANGMAN HEAT:"+game+":"+code+":"+t.revision+":"+match.id+":"+t.instance);
 assert.ok(input);assert.equal(prepareBinding(parent,{...input,revision:0}),undefined);
 const binding=prepareBinding(parent,input);assert.ok(binding);
 const room={code:"HEAT",joinUrl:origin+"/controller/#join?room=HEAT&lang=en",hostSocketIds:new Set(["qa-host"]),players:new Map(),currentRound:null};
 bindHeat(room,binding);assert.equal(existingHeat(binding),room);
 const adminApi=await import("./apps/server/dist/network/socket/nangmanAdmin.js");const invite=adminApi.readExternalInvitation(code,"device-0","token-0");assert.equal(invite.game,game);assert.equal(new URL(invite.url).searchParams.get("heatParent"),code);assert.equal(adminApi.readExternalInvitation(code,"device-0","wrong"),null);assert.equal(roomLimit(room),n);
 assert.equal(canJoinHeat(room,"outsider"),false);assert.equal(canStartHeat(room),false);
 for(let i=0;i<n;i++){assert.ok(canJoinHeat(room,"device-"+i));room.players.set("heat-"+i,{id:"heat-"+i,deviceId:"device-"+i,connected:true})}
 assert.ok(canStartHeat(room));
 const state=game==="air-hockey"?{winnerPlayerId:"heat-1"}:{racers:[...Array.from({length:n},(_,i)=>({playerId:"heat-"+i,rank:n-i+1,isBot:false})),{playerId:"bot",rank:1,isBot:true}]};
 room.currentRound={gameId:game,phase:"playing",scoreCommittedAt:1,state};
 assert.equal(collectHeat(room),false);
 room.currentRound.phase="finished";room.currentRound.scoreCommittedAt=null;assert.equal(collectHeat(room),false);
 room.currentRound.scoreCommittedAt=1;assert.equal(collectHeat(room),true);
 assert.equal(collectHeat(room),false);assert.equal(canStartHeat(room),false);
 const final=await request(code);assert.equal(final.champion.id,"parent-"+(n-1));
 assert.deepEqual(final.standings.map(x=>x.player.id),Array.from({length:n},(_,i)=>"parent-"+(n-1-i)));
 assert.equal(final.revision,t.revision+1);
 await request(code,{action:"reset",revision:final.revision});
 assert.equal(collectHeat(room),false);
 const replacement=await request(code,{action:"create",game:gameName,size:n,players:entrants,revision:0});
 assert.notEqual(replacement.instance,t.instance);
 assert.equal(prepareBinding(parent,input),undefined);
 assert.equal(collectHeat(room),false);
}
console.log("PASS bound native finish fixtures: device mapping, excluded bots, committed result only, exact ranking and duplicate/reset protection");

// P44: separate QR games use explicitly approved manual rankings, not fabricated
// phone identities or automatic score claims. Exercise existing production archive.
for(const [game,code] of [["움직이는 표적 맞히기","Q441"],["지형 파괴 대전","Q442"],["과일 자르기","Q443"],["3D 홈런 더비","Q444"],["3D 복싱","Q445"]]){
 const entrants=Array.from({length:15},(_,i)=>({id:"player-"+i,name:"Player "+i}));
 const size=game==="3D 복싱"?2:4;
 let t=await request(code,{action:"create",game,size,players:entrants,revision:0});
 assert.deepEqual(t.stages[0].matches.map(m=>m.players.length),size===2?[2,2,2,2,2,2,2,1]:[4,4,4,3]);
 assert.equal(buildEventResults(code).records.length,0);
 while(!t.champion){
  const match=t.stages.at(-1).matches.find(m=>!m.winner);
  const ranking=match.players.map(p=>p.id);
  t=await request(code,{action:"ranking",match:match.id,ranking,revision:t.revision});
 }
 const final=buildEventResults(code);
 assert.equal(final.records.length,1);
 assert.equal(final.records[0].game,game);
 assert.equal(final.records[0].kind,"tournament");
 assert.equal(final.standings.length,15);
 assert.equal(final.standings.filter(p=>p.gold===1).length,1);
 assert.equal(final.standings[0].id,t.champion.id);
 assert.equal((await request(code)).champion.id,t.champion.id);
 assert.equal(buildEventResults(code).records.length,1);
}
console.log("PASS five new manual tournament presets: 15-person balanced groups, final standings, single archived tournament and no pre-final score");

 // P44-D1: real production collector, raw target score and original artillery winner.
for(const [game,name,code] of [["flatterfluff","움직이는 표적 맞히기","QD41"],["chaos-kommando","지형 파괴 대전","QD42"]]){
 const entrants=Array.from({length:4},(_,i)=>({id:"p"+i,name:"Same name"}));
 const parent={code,players:new Map(entrants.map((p,i)=>[p.id,{...p,deviceId:"d"+i,reconnectToken:"token-"+i,connected:true}]))};
 const t=await request(code,{action:"create",game:name,size:4,players:entrants,revision:0});
 const input=parseBoundHeat("NANGMAN HEAT:"+game+":"+code+":"+t.revision+":"+t.stages[0].matches[0].id+":"+t.instance);
 assert.ok(input);
 const binding=prepareBinding(parent,input);assert.ok(binding);
 const room={code:"HEAT",joinUrl:origin+"/controller/#join?room=HEAT&lang=en",hostSocketIds:new Set(["qa-host"]),players:new Map(),currentRound:null};
 bindHeat(room,binding);assert.equal(canJoinHeat(room,"outsider"),false);
 const adminApi=await import("./apps/server/dist/network/socket/nangmanAdmin.js");assert.equal(adminApi.readExternalInvitation(code,"d0","token-0").game,game);
 for(let i=0;i<4;i++)room.players.set("h"+i,{id:"h"+i,deviceId:"d"+i,connected:true});
 assert.ok(canStartHeat(room));
 const players=[101,102,103,104].map((score,i)=>({playerId:"h"+i,score}));
 const scoreEntries=[1,5,7,9].map((delta,i)=>({playerId:"h"+i,delta}));
 const state=game==="flatterfluff"?{mode:"timed",remainingMs:0,players}:{winnerPlayerId:"h0"};
 room.currentRound={gameId:game,phase:"playing",scoreCommittedAt:1,state,scoreEntries};
 assert.equal(collectHeat(room),false);room.currentRound.phase="finished";room.currentRound.scoreCommittedAt=null;
 assert.equal(collectHeat(room),false);room.currentRound.scoreCommittedAt=1;
 if(game==="flatterfluff"){
  players[3].score=103;assert.equal(collectHeat(room),false);
  players[3].score=104;state.remainingMs=1000;assert.equal(collectHeat(room),false);state.remainingMs=0;
 }else{
  state.winnerPlayerId=null;assert.equal(collectHeat(room),false);state.winnerPlayerId="h0";
  scoreEntries[2].delta=9;assert.equal(collectHeat(room),false);scoreEntries[2].delta=7;
 }
 assert.equal(buildEventResults(code).records.length,0);
 assert.equal(collectHeat(room),true);assert.equal(collectHeat(room),false);
 const final=await request(code);
 assert.deepEqual(final.standings.map(x=>x.player.id),game==="flatterfluff"?["p3","p2","p1","p0"]:["p0","p3","p2","p1"]);
 assert.equal(buildEventResults(code).records.length,1);
}
console.log("PASS P44-D1 native target and artillery result binding, ties and unfinished rounds rejected");

for(const [game,name,code,size] of [["fruit","과일 자르기","QF41",4],["derby","3D 홈런 더비","QF42",4],["boxing","3D 복싱","QF43",2]]){
 const players=Array.from({length:size},(_,i)=>({id:"p"+i,name:"Same name",deviceId:"device"+i,reconnectToken:"token"+i}));
 const parent={code,players:new Map(players.map(p=>[p.id,p]))};
 const t=await request(code,{action:"create",game:name,size,players:players.map(({id,name})=>({id,name})),revision:0});
 const match=t.stages[0].matches[0],input={parent:code,instance:t.instance,match:match.id,revision:String(t.revision)};
 assert.equal(prepareExternalHeat(parent,{...input,revision:"0"},game),undefined);
 const h=prepareExternalHeat(parent,input,game);assert.ok(h);
 const p=parent.players.get(match.players[0].id);
 assert.equal(externalPlayerSlot(h,p.deviceId,p.reconnectToken),0);
 assert.equal(externalPlayerSlot(h,p.deviceId,"wrong"),-1);
 assert.equal(externalPlayerSlot(h,"outsider",p.reconnectToken),-1);
 assert.equal(commitExternalHeat(h,Array(size).fill(0)),false);
 const ranking=Array.from({length:size},(_,i)=>size-i-1);
 assert.equal(commitExternalHeat(h,ranking),true);
 assert.equal(commitExternalHeat(h,ranking),false);
 assert.equal(externalPlayerSlot(h,p.deviceId,p.reconnectToken),-1);
 assert.deepEqual((await request(code)).standings.map(x=>x.player.id),ranking.map(i=>match.players[i].id));
 assert.equal(buildEventResults(code).records.length,1);
}
console.log("PASS external heat identity, stale revision, duplicate result and archive fixtures");

 // P45-A: isolated event agenda API, duplicate and stale save rejection.
async function agendaRequest(code,body){
 const req=Readable.from(body?[JSON.stringify(body)]:[]);req.url="/nangman-tournament/"+code+"?agenda=1";req.method=body?"POST":"GET";req.headers={cookie,origin,"content-type":"application/json"};
 let status,value;const res={writeHead(s){status=s},end(v){value=JSON.parse(v)}};
 await handleTournament(req,res,code);return {status,value};
}
const agendaPlayers=Array.from({length:15},(_,i)=>({id:"event-"+i,name:"참가자 "+i}));
const agendaGames=["과일 자르기","3D 복싱","3D 홈런 더비"];
const agendaInput={action:"agenda-save",agendaRevision:0,players:agendaPlayers,games:agendaGames};
assert.equal((await agendaRequest("QA45")).value.agenda,null);
assert.equal((await agendaRequest("QA45",{...agendaInput,games:["3D 복싱","3D 복싱"]})).status,400);
assert.equal((await agendaRequest("QA45",{...agendaInput,players:[...agendaPlayers,{id:"extra",name:"extra"}]})).status,400);
const saved=await agendaRequest("QA45",agendaInput);assert.equal(saved.status,200);assert.equal(saved.value.agenda.players.length,15);
assert.equal((await agendaRequest("QA45",agendaInput)).status,409);
assert.equal((await agendaRequest("QA45",{...agendaInput,agendaRevision:1,games:[...agendaGames].reverse()})).status,200);
assert.deepEqual((await agendaRequest("QA45")).value.agenda.games,[...agendaGames].reverse());
assert.equal((await agendaRequest("QA46")).value.agenda,null);
assert.equal((await request("QA45")),null);
console.log("PASS P45-A event agenda: 15 entrants, ordered games, stale writes, room isolation, no tournament creation");

 // P45-B: agenda progression only on full tournament completion, with one explicit start per sport.
const plan={action:"agenda-save",agendaRevision:0,players:agendaPlayers,games:["3D 복싱","과일 자르기"]};
assert.equal((await agendaRequest("QA47",plan)).status,200);
let b=await agendaRequest("QA47",{action:"agenda-start",agendaRevision:1,revision:0});
assert.equal(b.status,200);assert.equal(b.value.tournament.size,2);assert.equal(b.value.tournament.game,"3D 복싱");
assert.equal(b.value.tournament.stages[0].matches.length,8);
assert.equal((await agendaRequest("QA47",{action:"agenda-start",agendaRevision:2,revision:1})).status,409);
assert.equal((await agendaRequest("QA47",{...plan,agendaRevision:2})).status,409);
let game=b.value.tournament;
while(!game.champion){const match=game.stages.at(-1).matches.find(m=>!m.winner);game=await request("QA47",{action:"ranking",match:match.id,ranking:match.players.map(p=>p.id),revision:game.revision})}
let savedPlan=(await agendaRequest("QA47")).value.agenda;
assert.deepEqual(savedPlan.completed,["3D 복싱"]);assert.equal(savedPlan.activeInstance,undefined);
b=await agendaRequest("QA47",{action:"agenda-start",agendaRevision:savedPlan.revision,revision:game.revision});
assert.equal(b.status,200);assert.equal(b.value.tournament.size,4);assert.equal(b.value.tournament.game,"과일 자르기");
assert.deepEqual(b.value.tournament.stages[0].matches.map(m=>m.players.length),[4,4,4,3]);
await request("QA47",{action:"reset",revision:b.value.tournament.revision});
savedPlan=(await agendaRequest("QA47")).value.agenda;
assert.deepEqual(savedPlan.completed,["3D 복싱"]);assert.equal(savedPlan.activeInstance,undefined);
assert.equal((await agendaRequest("QA47",{action:"agenda-start",agendaRevision:savedPlan.revision,revision:0})).status,200);
console.log("PASS P45-B agenda next game, 15-person grouping, duplicate start, reset and completion progression");

 // P45-C: projection uses only active agenda and current revision; no private identifiers.
const view=buildEventDisplay("QA47");assert.equal(view.game,"과일 자르기");assert.equal(view.completed,1);assert.equal(view.roster,15);assert.equal(view.match.names.length,4);assert.equal(view.next.names.length,4);
assert.ok(view.key);assert.equal(buildEventDisplay("QA46").match,null);
assert.equal(Object.hasOwn(view.match,"players"),false);
let tvGame=await request("QA47");const first=tvGame.stages.at(-1).matches.find(m=>!m.winner);
tvGame=await request("QA47",{action:"ranking",revision:tvGame.revision,match:first.id,ranking:first.players.map(p=>p.id)});
const moved=buildEventDisplay("QA47");assert.notEqual(moved.key,view.key);assert.equal(moved.match.id,view.next.id);
console.log("PASS P45-C coherent TV projection, current/next heat, revision changes and room isolation");

 // P45-D: event-only medals, every roster member, and stable ties.
 const medals=buildAgendaMedals("QA47");
 assert.equal(medals.count,1);assert.equal(medals.incomplete,false);assert.equal(medals.standings.length,15);
 assert.equal(medals.standings.reduce((s,p)=>s+p.gold,0),1);
 assert.equal(medals.standings.reduce((s,p)=>s+p.silver,0),1);
 assert.equal(medals.standings.filter(p=>p.gold+p.silver+p.bronze===0).every((p,_,a)=>p.rank===a[0].rank),true);
 assert.equal(buildAgendaMedals("QA18").standings.length,0);
 assert.deepEqual(buildEventDisplay("QA47").medals,medals);
 assert.equal(buildAgendaMedals("QA46").count,0);
 console.log("PASS P45-D agenda-owned medal records, full 15-person roster and shared placement");

 // P45-E final results stay unavailable until every scheduled sport is committed.
 assert.equal(buildAgendaFinal("QA47"),null);
 assert.equal(buildEventDisplay("QA47").finalReady,false);
 while(!tvGame.champion){const m=tvGame.stages.at(-1).matches.find(m=>!m.winner);tvGame=await request("QA47",{action:"ranking",revision:tvGame.revision,match:m.id,ranking:m.players.map(p=>p.id)})}
 const finalEvent=buildAgendaFinal("QA47");assert.ok(finalEvent);assert.equal(finalEvent.records.length,2);
 assert.equal(finalEvent.standings.length,15);assert.equal(finalEvent.roster.length,15);
 assert.equal(finalEvent.standings.reduce((n,p)=>n+p.gold,0),2);
 assert.ok(finalEvent.podium.every(p=>p.rank<=3));assert.equal(buildEventDisplay("QA47").finalReady,true);
 assert.equal(buildAgendaFinal("QA46"),null);
 const finalReq=Readable.from([]);finalReq.url="/nangman-tournament/QA47?final=1";finalReq.method="GET";finalReq.headers={cookie,origin};
 let finalStatusCode,finalBody;await handleTournament(finalReq,{writeHead(s){finalStatusCode=s},end(v){finalBody=JSON.parse(v)}},"QA47");
 assert.equal(finalStatusCode,200);assert.deepEqual(finalBody.final,finalEvent);
 console.log("PASS P45-E finalized ceremony, event-only export, no pre-final or other-room results");

// P48-C invitation authentication and replacement/cleanup.
const {prepareExternalPractice,publishExternalInvitation,readExternalInvitation}=await import("./apps/server/dist/network/socket/nangmanAdmin.js");
const handoffParent={code:"QX48",players:new Map([["one",{id:"one",name:"One",connected:true,deviceId:"device-one",reconnectToken:"private-one"}],["two",{id:"two",name:"Two",connected:true,deviceId:"device-two",reconnectToken:"private-two"}]])};
const handoffLookup=code=>code===handoffParent.code?handoffParent:undefined;
assert.equal(prepareExternalPractice(handoffParent,"boxing","1",handoffLookup),undefined);
const access=prepareExternalPractice(handoffParent,"boxing","2",handoffLookup);assert.ok(access);
let open=true;const clear=publishExternalInvitation(access,"/boxing/controller.html?parent=QX48#test",()=>open);
assert.equal(readExternalInvitation("QX48","device-one","private-two"),null);
assert.equal(readExternalInvitation("QX48","other","private-one"),null);
assert.equal(readExternalInvitation("QX48","device-one","private-one").game,"boxing");
open=false;assert.equal(readExternalInvitation("QX48","device-one","private-one"),null);open=true;clear();assert.equal(readExternalInvitation("QX48","device-two","private-two"),null);
console.log("PASS authenticated existing-lobby game invitation, foreign device/token denial and cleanup");

const nativeClear=publishExternalInvitation({...access,game:"air-hockey"},"/controller/?heatParent=QX48#join?room=QX49",()=>true);
assert.equal(readExternalInvitation("QX48","device-one","private-one").game,"air-hockey");
assert.equal(readExternalInvitation("QX48","device-two","private-one"),null);nativeClear();
console.log("PASS native heat invitation uses existing parent credentials");
