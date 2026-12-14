// Deterministic finished-round fixtures exercise the exact production result collector.
// No claim of a physical joystick race or a completed human heat.
import assert from "node:assert/strict";
import {Readable} from "node:stream";
import {createHmac} from "node:crypto";
import {handleTournament} from "./apps/server/dist/network/socket/nangmanAdmin.js";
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
 const parent={code,players:new Map(entrants.map((p,i)=>[p.id,{...p,deviceId:"device-"+i,connected:true}]))};
 const t=await request(code,{action:"create",game:gameName,size:n,players:entrants,revision:0});
 const match=t.stages[0].matches[0],input=parseBoundHeat("NANGMAN HEAT:"+game+":"+code+":"+t.revision+":"+match.id+":"+t.instance);
 assert.ok(input);assert.equal(prepareBinding(parent,{...input,revision:0}),undefined);
 const binding=prepareBinding(parent,input);assert.ok(binding);
 const room={code:"HEAT",players:new Map(),currentRound:null};
 bindHeat(room,binding);assert.equal(existingHeat(binding),room);assert.equal(roomLimit(room),n);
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
