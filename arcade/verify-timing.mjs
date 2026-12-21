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

{
 const game=await load("nangman-bingo"),c=base();
 let s=game.createInitialState(c);
 assert.equal(s.entries.length,15);
 assert.equal(new Set(s.entries.map(e=>e.card.join(","))).size,15);
 for(const e of s.entries){
  assert.equal(e.card.length,25);assert.equal(e.card[12],0);assert.equal(new Set(e.card).size,25);
  assert.ok(e.card.every((n,i)=>i===12?n===0:n>=i%5*15+1&&n<=i%5*15+15));
 }
 assert.equal(game.toPublicState(s,c).deck,undefined);
 assert.equal(game.toPublicState(s,c).card,undefined);
 assert.ok(game.toPublicState(s,c).entries.every(e=>e.card===undefined));
 assert.deepEqual(game.toControllerStateForPlayer(s,c,"p0").card,s.entries[0].card);
 assert.equal(game.toControllerStateForPlayer(s,c,"unknown").card,undefined);
 // Distinct cards share the first row. Both win on the same draw.
 c.players=c.players.slice(0,2);
 s=game.createInitialState(c);
 const card=Array.from({length:25},(_,i)=>i===12?0:i%5*15+Math.floor(i/5)+1);
 const second=[...card];second[5]=6;
 s={...s,entries:[{...s.entries[0],card},{...s.entries[1],card:second}]};
 s=game.startRound(s,c);
 assert.equal(game.handleInput(s,{type:"tap",playerId:"p0",sentAt:c.now},c),s);
 assert.deepEqual(game.buildScore(s,c),[]);
 const pick=(id,n,turn=s.turn)=>game.handleInput(s,{type:"bingo-pick",playerId:id,number:n,turn,sentAt:c.now},c);
 assert.equal(pick("p1",card[0]),s);assert.equal(pick("p0",0),s);assert.equal(pick("p0",75),s);
 c.now=s.turnEndsAt-1;assert.equal(game.tick(s,0,c),s);
 c.now++;s=game.tick(s,0,c);assert.equal(s.called.length,0);assert.equal(s.entries[s.turnIndex].id,"p1");
 for(let n=0;n<5;n++){
  const id=s.entries[s.turnIndex].id,old=s.turn;
  assert.equal(pick(id,card[n],old-1),s);
  s=pick(id,card[n]);assert.equal(s.called.length,n+1);
  if(n<4){assert.equal(s.phase,"playing");assert.deepEqual(s.winners,[]);assert.notEqual(s.entries[s.turnIndex].id,id);assert.equal(pick(s.entries[s.turnIndex].id,card[n]),s)}
 }
 assert.equal(s.phase,"locked");assert.deepEqual(s.winners,["p0","p1"]);
 assert.deepEqual(game.buildScore(s,c).map(x=>[x.playerId,x.delta]),[["p0",1],["p1",1]]);
 c.now+=10000;assert.equal(game.tick(s,0,c),s);
 console.log("PASS bingo private unique boards, participant turns, timeout skip, no duplicate/forged input, same-draw tie and single award");
}

{
 const {drawingWordPool}=await import("./local-games/zeichnen-und-erraten/dist/server/words.js");
 const {isZeichnenUndErratenWordCategory}=await import("./local-games/zeichnen-und-erraten/dist/server/zeichnenUndErratenConfig.js");
 const zest=drawingWordPool("en","zest");
 assert.ok(isZeichnenUndErratenWordCategory("zest"));
 assert.ok(zest.length>=25);
 for(const word of ["케틀밸","오버헤드스쿼트","링로우","신희섭","화이트쇼콜라","카렌","프란"])assert.ok(zest.includes(word));
 assert.ok(!zest.includes("사과"));
 assert.ok(!drawingWordPool("en","standard").includes("신희섭"));
 console.log("PASS separate CrossFit Zest drawing word pool and setting validation");
}
