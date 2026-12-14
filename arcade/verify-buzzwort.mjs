// Exercise the real upstream server module at simulated clock times to avoid a 10-minute test.
import assert from "node:assert/strict";
import {serverGame as game} from "./local-games/buzzwort/dist/server/index.js";
const players=Array.from({length:15},(_,i)=>({id:"p"+i,name:"친구 "+i,connected:true,score:0,isReady:true}));
for(const mode of ["duel","team"]){
 const c={now:1000,language:"en",players,roundNumber:1,roomSettings:{buzzwort_mode:mode,buzzwort_turn_ms:45000}};
 let s=game.startRound(game.createInitialState(c),c);
 assert.equal(game.manifest.maxPlayers,15);
 const turns=mode==="team"?6:10;
 assert.equal(s.totalTurns,turns);
 const seen=new Set();
 for(let n=0;n<turns;n++){
   assert.equal(s.turnIndex,n);assert.equal(s.turnPhase,"preview");
   const actor=s.currentTurnPlayerId,watcher=s.currentWatcherPlayerId;
   assert.ok(actor&&watcher&&actor!==watcher);
   const guesser=players.find(p=>p.id!==actor&&p.id!==watcher&&(mode==="duel"||s.teamByPlayerId[p.id]===s.currentTurnTeamId)).id;
   seen.add(actor);
   assert.equal(game.toPublicState(s,c).card,undefined);
   assert.equal(game.toControllerStateForPlayer(s,c,guesser).card,undefined);
   const card=game.toControllerStateForPlayer(s,c,actor).card;
   assert.match(card.term,/[가-힣]/);assert.equal(card.forbidden.length,5);
   assert.deepEqual(game.toControllerStateForPlayer(s,c,watcher).card,card);
   c.now=s.turnPhaseEndsAt;s=game.tick(s,0,c);
   const forged=game.handleInput(s,{type:"buzzwort_correct",playerId:guesser,guessedPlayerId:actor,pressedAt:c.now},c);
   assert.equal(forged,s);
   s=game.handleInput(s,{type:"buzzwort_correct",playerId:actor,guessedPlayerId:guesser,pressedAt:c.now},c);
   assert.equal(s.turnSolved,1);
   s=game.handleInput(s,{type:"buzzwort_violation",playerId:watcher,pressedAt:c.now},c);
   assert.equal(s.turnViolations,1);
   c.now=s.turnPhaseEndsAt;s=game.tick(s,0,c);
   assert.equal(s.turnPhase,"handover");
   c.now=s.turnPhaseEndsAt;s=game.tick(s,0,c);
 }
 assert.equal(seen.size,turns);
 assert.ok(game.isRoundFinished(s,c));
 const scores=game.buildScore(s,c);
 assert.ok(scores.length>0&&scores.every(p=>p.delta>0));
 if(mode==="team")assert.equal(scores.length,15);
 console.log("PASS original Korean Buzzword 15-player simulated full round",mode);
}
