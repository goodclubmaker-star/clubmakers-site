// Deterministic validation of the production server modules, with no network or browser delays.
import assert from "node:assert/strict";
const players=Array.from({length:15},(_,i)=>({id:"p"+i,name:"QA "+i,connected:true,score:0,isReady:true}));
const load=async id=>(await import("./local-games/"+id+"/dist/server/index.js")).serverGame;
const base=()=>({now:1000,language:"en",players,roundNumber:1,roomSettings:{}});
function press(game,s,c,index,at){c.now=at;return game.handleInput(s,{type:"tap",playerId:players[index].id,sentAt:0},c)}
{
 const game=await load("nangman-reaction"),c=base();
 let s=game.startRound(game.createInitialState(c),c);
 const cue=s.cueAt;
 assert.ok(cue>=2800&&cue<6000);
 assert.equal(game.toPublicState(s,c).cueAt,undefined);
 assert.equal(game.toControllerStateForPlayer(s,c,"p0").entries.length,1);
 s=press(game,s,c,0,cue-1);
 assert.equal(s.entries[0].status,"early");
 assert.equal(press(game,s,c,0,cue-1),s);
 c.now=cue;s=game.tick(s,0,c);assert.equal(s.cue,true);
 s=press(game,s,c,1,cue+150);s=press(game,s,c,2,cue+150);
 s=press(game,s,c,3,cue+450);
 assert.equal(game.toPublicState(s,c).entries[1].ms,null);
 assert.equal(press(game,s,c,1,cue+460),s);
 c.now=s.deadline;s=game.tick(s,0,c);
 assert.equal(s.phase,"locked");
 assert.deepEqual(game.buildScore(s,c).map(x=>x.playerId).sort(),["p1","p2"]);
 assert.equal(game.toPublicState(s,c).entries[1].ms,150);
 assert.equal(press(game,s,c,4,c.now+1),s);
 console.log("PASS reaction early input, hidden times, equal winners, duplicate/late input, timeout");
}
{
 const game=await load("nangman-ten"),c=base();
 let s=game.startRound(game.createInitialState(c),c);
 s=press(game,s,c,0,9000);s=press(game,s,c,1,10800);s=press(game,s,c,2,11200);
 assert.equal(press(game,s,c,0,12000),s);
 assert.ok(game.toPublicState(s,c).entries.every(x=>x.ms===null));
 c.now=s.deadline;s=game.tick(s,0,c);
 assert.equal(s.phase,"locked");
 assert.deepEqual(game.buildScore(s,c).map(x=>x.playerId).sort(),["p1","p2"]);
 assert.equal(game.toPublicState(s,c).entries[1].ms,9800);
 assert.equal(game.toPublicState(s,c).entries[2].ms,10200);
 console.log("PASS ten-second absolute error, equal winners, duplicate rejection, timeout");
}
