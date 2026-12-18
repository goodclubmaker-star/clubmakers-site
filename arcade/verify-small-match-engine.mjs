// Deterministic original engine integration contracts. Not a real human complete match.
import assert from "node:assert/strict";
const id=process.argv[2];
assert.ok(["air-hockey","drift-racer"].includes(id));
const {serverGame:game}=await import("./local-games/"+id+"/dist/server/index.js");
const players=Array.from({length:id==="air-hockey"?2:4},(_,i)=>({id:"p"+i,name:"QA "+i,color:["#339988","#ff9933","#7788dd","#ff6677"][i],connected:true,isReady:true,score:0}));
const c={now:1000,roomCode:"TEST",language:"en",players,roundNumber:1,roomSettings:{"driftRacer.track":"sunny-circuit","driftRacer.laps":1,"driftRacer.bots":0,"driftRacer.items":"off"}};
let s=game.startRound(game.createInitialState(c),c);
const tick=(ms=20)=>{c.now+=ms;s=game.tick(s,ms,c)};
const send=(playerId,input)=>{s=game.handleInput(s,{...input,playerId,sentAt:c.now},c)};
if(id==="air-hockey"){
 assert.equal(Object.keys(s.paddles).length,2);
 // Actual original joystick handler, movement, neutral and goal physics.
 tick(3000);
 send("p0",{type:"move",moveX:0,moveY:1});
 const y=s.paddles.p0.y;
 for(let i=0;i<10;i++)tick();
 assert.ok(s.paddles.p0.y>y);
 s=game.onPause(s,c);
 assert.equal(s.paddles.p0.inputY,0);
 assert.equal(s.paddles.p0.vy,0);
 // Controlled scoring fixtures: a puck about to cross the right goal line.
 // No production source is patched; exercise the original goal/finish path 5 times.
 for(let goal=1;goal<=5;goal++){
  if(s.serveCountdownEndsAt!==null)tick(3000);
  s={...s,puckX:s.arenaWidth+s.puckRadius-2,puckY:s.arenaHeight/2,puckVx:650,puckVy:0};
  tick();
  assert.equal(s.scoresByPlayer.p0,goal);
 }
 assert.ok(game.isRoundFinished(s,c));
 assert.equal(s.winnerPlayerId,"p0");
 assert.deepEqual(game.buildScore(s,c).map(x=>x.playerId),["p0"]);
 console.log("PASS original air hockey joystick movement, pause, five controlled goals and winner score");
}else{
 assert.equal(s.racers.length,4);
 assert.ok(s.racers.every(r=>!r.isBot));
 const input={type:"drive",steering:0,throttle:true,brake:false,drift:false,boost:false,fire:false};
 for(let n=0;n<50;n++){for(const p of players)send(p.id,input);tick()}
 assert.ok(s.racers.every(r=>Number.isFinite(r.x)&&Number.isFinite(r.speed)&&r.speed>0));
 s=game.onPause(s,c);assert.ok(s.racers.every(r=>!r.controls.throttle));
 // Controlled timeout boundary exercises original rank/finish behavior, not a lap-completion claim.
 s={...s,elapsedMs:s.maxRaceMs-20};
 tick(20);
 assert.ok(s.isTimedOut&&game.isRoundFinished(s,c));
 const publicState=game.toPublicState(s,c);
 assert.equal(publicState.racers.length,4);
 const rank=[...publicState.racers].sort((a,b)=>a.rank-b.rank);
 assert.deepEqual(rank.map(r=>r.rank),[1,2,3,4]);
 assert.equal(new Set(rank.map(r=>r.playerId)).size,4);
 assert.equal(game.buildScore(s,c).length,4);
 for(const p of players)assert.equal(game.toControllerStateForPlayer(s,c,p.id).self.playerId,p.id);
 console.log("PASS original drift racer four drive inputs, pause, timeout ranking and private controller state");
}
