import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { io } from "socket.io-client";
const base="http://127.0.0.1:3000", sockets=[];
const origin=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN).origin;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const ack=(s,e,p)=>new Promise((r,j)=>s.timeout(8000).emit(e,p,(err,v)=>err?j(err):r(v)));
async function connect(cookie, browserOrigin=origin) {
  const s=io(base,{autoConnect:false,transports:["websocket"],forceNew:true,reconnection:false,extraHeaders:{origin:browserOrigin,...(cookie?{cookie}:{})}});
  sockets.push(s);
  await new Promise((r,j)=>{const t=setTimeout(()=>j(Error("connect timeout")),8000);s.once("server:hello",()=>{clearTimeout(t);r()});s.once("connect_error",e=>{clearTimeout(t);j(e)});s.connect()});
  return s;
}
try {
  await assert.rejects(connect(undefined,"https://untrusted.invalid"),/websocket error/i);
  const bad=await fetch(base+"/nangman-admin",{method:"POST",headers:{origin:"https://untrusted.invalid"},body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});
  assert.equal(bad.status,403);
  const good=await fetch(base+"/nangman-admin",{method:"POST",headers:{origin},body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});
  assert.equal(good.status,303);
  const host=await connect(good.headers.get("set-cookie").split(";")[0]);
  const room=await ack(host,"room:create",{hostName:"Load CI",language:"en"});
  assert.equal(room.ok,true);
  const roomCode=room.data.room.code;
  const clients=await Promise.all(Array.from({length:15},()=>connect()));
  const joins=await Promise.all(clients.map((s,i)=>ack(s,"room:join",{roomCode,playerName:"Guest "+(i+1),deviceId:randomUUID()})));
  assert.ok(joins.every(j=>j.ok));assert.equal(new Set(joins.map(j=>j.data.player.id)).size,15);
  const overflow=await connect();
  assert.equal((await ack(overflow,"room:join",{roomCode,playerName:"Guest 16",deviceId:randomUUID()})).ok,false);
  console.log("PASS 16th entrant rejected");
  const allReady=new Promise((resolve,reject)=>{
    const t=setTimeout(()=>reject(Error("15 participants not synchronized")),10000);
    host.on("room:state",p=>{if(p.room.players?.length===15&&p.room.players.every(x=>x.isReady)){clearTimeout(t);resolve()}});
  });
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  await allReady;
  function state(pred,ms=65000) {
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{host.off("room:state",handler);reject(Error("round state timeout"))},ms);
      function handler(p){if(pred(p.room)){clearTimeout(timer);host.off("room:state",handler);resolve(p.room)}}
      host.on("room:state",handler);
    });
  }
  const selected=state(r=>r.selectedGameId==="tap-race");
  host.emit("game:select",{roomCode,gameId:"tap-race"});
  await selected;
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  await sleep(300);
  const racing=state(r=>r.currentRound?.phase==="playing");
  host.emit("round:start",{roomCode}); await racing;
  const raceDone=state(r=>r.currentRound?.phase==="finished");
  for(let n=0;n<52;n++){
    clients.forEach((s,i)=>s.emit("game:input",{roomCode,playerId:joins[i].data.player.id,input:{type:"tap"}}));
    await sleep(45);
  }
  const result=await raceDone;
  assert.equal(result.players.length,15);
  assert.ok(result.players.some(p=>p.score>0),"race must award score");
  console.log("PASS all 15 players in completed Tap Race with score");
  const trails=state(r=>r.selectedGameId==="light-trails");
  host.emit("game:select",{roomCode,gameId:"light-trails"});await trails;
  const live=state(r=>r.selectedGameId==="light-trails"&&r.currentRound?.phase==="playing");
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  await live;
  const trailsDone=state(r=>r.selectedGameId==="light-trails"&&r.currentRound?.phase==="finished");
  clients.forEach((s,i)=>s.emit("game:input",{roomCode,playerId:joins[i].data.player.id,input:{type:"turn",direction:i%2?"left":"right",active:true}}));
  await sleep(300);
  clients.forEach((s,i)=>s.emit("game:input",{roomCode,playerId:joins[i].data.player.id,input:{type:"turn",direction:i%2?"left":"right",active:false}}));
  assert.equal((await trailsDone).players.length,15);
  console.log("PASS all 15 players in completed Light Trails");
  const drawing=state(r=>r.selectedGameId==="zeichnen-und-erraten");
  host.emit("game:select",{roomCode,gameId:"zeichnen-und-erraten"});await drawing;
  function nextGame(s,pred,ms=20000){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{s.off("game:state",handler);reject(Error("drawing state timeout"))},ms);
      function handler(p){if(p.game?.gameId==="zeichnen-und-erraten"&&pred(p.game)){clearTimeout(timer);s.off("game:state",handler);resolve(p.game.state)}}
      s.on("game:state",handler);
    });
  }
  const allViews=Promise.all([host,...clients].map(s=>nextGame(s,g=>g.phase==="playing")));
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  const [publicView,...privateViews]=await allViews;
  assert.equal(publicView.secretWord,undefined);
  const drawer=privateViews.findIndex(v=>v.isDrawer);
  assert.ok(drawer>=0);assert.equal(privateViews.filter(v=>v.isDrawer).length,1);
  const word=privateViews[drawer].secretWord;
  assert.match(word,/[가-힣]/);
  for(const [i,v] of privateViews.entries()) if(i!==drawer)assert.equal(v.secretWord,undefined);
  function input(i,value){clients[i].emit("game:input",{roomCode,playerId:joins[i].data.player.id,input:value})}
  const seen=nextGame(host,g=>g.state.strokes?.some(s=>s.points.length>=2));
  input(drawer,{type:"draw:start",x:.2,y:.2});
  input(drawer,{type:"draw:move",x:.4,y:.4});input(drawer,{type:"draw:end"});
  await seen;
  const guessers=clients.map((_,i)=>i).filter(i=>i!==drawer);
  const wrong=nextGame(host,g=>g.state.guesses?.length>=10);
  for(const i of guessers)input(i,{type:"guess:submit",guess:"정답아님테스트"});
  await wrong;
  const done=state(r=>r.selectedGameId==="zeichnen-und-erraten"&&r.currentRound?.phase==="finished");
  const reveal=nextGame(host,g=>g.state.revealedWord===word);
  input(guessers[0],{type:"guess:submit",guess:word});
  const revealed=await reveal;
  assert.equal(revealed.winnerPlayerId,joins[guessers[0]].data.player.id);
  assert.equal((await done).players.length,15);
  console.log("PASS 15-player Korean drawing round, private prompt, shared strokes and correct guess");
  function watchGame(id,pred,ms=30000){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{host.off("game:state",h);reject(Error("timing state timeout "+id))},ms);
      function h(p){if(p.game?.gameId===id&&pred(p.game)){clearTimeout(timer);host.off("game:state",h);resolve(p.game.state)}}
      host.on("game:state",h);
    });
  }
  for(const id of ["nangman-reaction","nangman-ten"]){
    const choice=state(r=>r.selectedGameId===id);
    host.emit("game:select",{roomCode,gameId:id});await choice;
    clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
    await sleep(300);
    const playing=watchGame(id,g=>g.phase==="playing");
    host.emit("round:start",{roomCode});const initial=await playing;
    assert.equal(initial.entries.length,15);
    assert.equal(initial.cueAt,undefined);
    const done=state(r=>r.selectedGameId===id&&r.currentRound?.phase==="finished");
    const result=watchGame(id,g=>g.phase==="locked"||g.phase==="result");
    if(id==="nangman-reaction"){
      const cue=watchGame(id,g=>g.phase==="playing"&&g.state.cue===true);
      input(0,{type:"tap"});await cue;
      for(let i=1;i<15;i++)input(i,{type:"tap"});
    }else{
      await sleep(10000);
      for(let i=0;i<15;i++)input(i,{type:"tap"});
    }
    const final=await result;
    assert.equal(final.entries.length,15);
    if(id==="nangman-reaction")assert.equal(final.entries[0].status,"early");
    assert.equal(final.entries.filter(e=>e.status==="done").length,id==="nangman-reaction"?14:15);
    await done;
    console.log("PASS 15-player full timing round",id);
  }
  for(const id of ["nangman-rps","nangman-parity","nangman-direction","nangman-color"]){
    const selected=state(r=>r.selectedGameId===id);
    host.emit("game:select",{roomCode,gameId:id});await selected;
    clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
    await sleep(300);
    let q=watchGame(id,g=>g.phase==="playing"&&g.state.turn===1&&g.state.stage==="question");
    host.emit("round:start",{roomCode});
    const done=state(r=>r.selectedGameId===id&&r.currentRound?.phase==="finished");
    for(let turn=1;turn<=3;turn++){
      const current=await q;
      assert.equal(current.entries.length,15);assert.equal(current.question.answer,undefined);
      const revealed=watchGame(id,g=>g.state.turn===turn&&g.state.stage==="reveal");
      for(let i=0;i<15;i++)input(i,{type:"choice",turn,choice:current.question.options[i%current.question.options.length].id});
      const reveal=await revealed;
      assert.ok(reveal.question.answer!==undefined);
      assert.equal(reveal.entries.filter(e=>e.choice!==undefined).length,15);
      if(turn<3)q=watchGame(id,g=>g.phase==="playing"&&g.state.turn===turn+1&&g.state.stage==="question");
    }
    await done;console.log("PASS 15-player three-question round",id);
  }
  for(const id of ["nangman-numbers","nangman-odd","nangman-mole","nangman-memory"]){
    const selected=state(r=>r.selectedGameId===id);
    host.emit("game:select",{roomCode,gameId:id});await selected;
    clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
    await sleep(300);
    const first=watchGame(id,g=>g.phase==="playing");
    const done=state(r=>r.selectedGameId===id&&r.currentRound?.phase==="finished",65000);
    host.emit("round:start",{roomCode});
    let view=await first;
    assert.equal(view.entries.length,15);assert.equal(view.sequence,undefined);
    if(id==="nangman-numbers"){
      const seq=[...view.cells].sort((a,b)=>Number(a.label)-Number(b.label));
      for(const cell of seq){for(let i=0;i<15;i++)input(i,{type:"grid",step:view.step,cell:cell.id});await sleep(70)}
    }else if(id==="nangman-memory"){
      const sequence=[];
      for(let step=1;step<=5;step++){
        if(step>1)view=await watchGame(id,g=>g.phase==="playing"&&g.state.stage==="show"&&g.state.step===step);
        assert.ok(view.flash!==undefined);sequence.push(view.flash);
      }
      view=await watchGame(id,g=>g.phase==="playing"&&g.state.stage==="play");
      assert.equal(view.flash,undefined);assert.equal(view.sequence,undefined);
      for(const cell of sequence){for(let i=0;i<15;i++)input(i,{type:"grid",step:view.step,cell});await sleep(70)}
    }else{
      const turns=id==="nangman-odd"?3:6;
      for(let step=1;step<=turns;step++){
        if(step>1)view=await watchGame(id,g=>g.phase==="playing"&&g.state.stage==="play"&&g.state.step===step);
        const cell=id==="nangman-mole"?view.target:view.cells.find(c=>view.cells.filter(x=>x.color===c.color).length===1)?.id;
        assert.ok(cell!==undefined);
        const reveal=watchGame(id,g=>g.phase==="playing"&&g.state.stage==="reveal"&&g.state.step===step);
        for(let i=0;i<15;i++)input(i,{type:"grid",step,cell});
        view=await reveal;assert.ok(view.entries.every(e=>e.score===step));
      }
    }
    const completed=await done;assert.equal(completed.players.length,15);
    console.log("PASS 15-player grid round",id);
  }
  for(const id of ["nangman-stack","nangman-lemon","nangman-fire","nangman-lines"]){
    const selected=state(r=>r.selectedGameId===id);
    host.emit("game:select",{roomCode,gameId:id});await selected;
    clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
    await sleep(300);
    const first=watchGame(id,g=>g.phase==="playing");
    const done=state(r=>r.selectedGameId===id&&r.currentRound?.phase==="finished");
    host.emit("round:start",{roomCode});
    let view=await first;
    assert.equal(view.entries.length,15);
    if(id==="nangman-stack"||id==="nangman-lemon"){
      for(let step=1;step<=5;step++){
        view=await watchGame(id,g=>g.phase==="playing"&&g.state.stage==="play"&&g.state.step===step&&Math.abs(g.state.position-(id==="nangman-stack"?50:70))<=12);
        const reveal=watchGame(id,g=>g.state.stage==="reveal"&&g.state.step===step);
        for(let i=0;i<15;i++)input(i,{type:"action",step,action:"press"});
        view=await reveal;assert.ok(view.entries.every(e=>e.attempts===step));
      }
      assert.ok(view.entries.every(e=>e.score>0));
    }else if(id==="nangman-fire"){
      for(let n=0;n<20;n++){for(let i=0;i<15;i++)input(i,{type:"action",step:1,action:n%2?"left":"right"});await sleep(100)}
    }else{
      const cells=[1,3,4,6,10,11,12,13];
      for(const cell of cells){for(let i=0;i<15;i++)input(i,{type:"action",step:1,action:"fill",cell});await sleep(100)}
    }
    const completed=await done;assert.equal(completed.players.length,15);
    console.log("PASS 15-player arcade action round",id);
  }
  // Original Imposter round, 15 players, secret roles and global score.
  const liarSelected=state(r=>r.selectedGameId==="imposter");
  host.emit("game:select",{roomCode,gameId:"imposter"});
  const before=await liarSelected;
  function watchLiar(socket,pred,ms=30000){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{socket.off("game:state",handler);reject(Error("imposter timeout"))},ms);
      function handler(p){if(p.game?.gameId==="imposter"&&pred(p.game)){clearTimeout(timer);socket.off("game:state",handler);resolve(p.game.state)}}
      socket.on("game:state",handler);
    });
  }
  const views=Promise.all([host,...clients].map(s=>watchLiar(s,g=>g.phase==="playing"&&g.state.stage==="clues")));
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  const [publicLiar,...roles]=await views;
  assert.equal(publicLiar.secretWord,undefined);
  assert.equal(publicLiar.imposterRevealId,undefined);
  assert.equal(roles.filter(r=>r.role==="imposter").length,1);
  const liarIndex=roles.findIndex(r=>r.role==="imposter");
  const liarId=joins[liarIndex].data.player.id;
  const wordKo=roles.find(r=>r.role==="crew").secretWord;
  assert.match(wordKo,/[가-힣]/);
  assert.equal(roles[liarIndex].secretWord,undefined);
  assert.ok(roles.filter(r=>r.role==="crew").every(r=>r.secretWord===wordKo));
  assert.equal(publicLiar.players.length,15);
  assert.ok(publicLiar.players.every(p=>!p.avatar));
  const rid=publicLiar.roundId;
  let current=publicLiar;
  for(let n=0;n<30;n++){
    const actorIndex=joins.findIndex(j=>j.data.player.id===current.currentTurnPlayerId);
    assert.ok(actorIndex>=0);
    const next=watchLiar(host,g=>g.state.currentTurnIndex===n+1);
    input(actorIndex,{type:"submit_clue",roundId:rid,turnIndex:n});
    current=await next;
  }
  assert.equal(current.stage,"voting");
  const singleVote=watchLiar(host,g=>g.state.stage==="voting"&&g.state.submittedCount===1);
  const citizen=joins.findIndex((_,i)=>i!==liarIndex);
  input(citizen,{type:"vote_player",roundId:rid,suspectPlayerId:liarId});
  const hiddenVotes=await singleVote;
  assert.deepEqual(hiddenVotes.voteCounts,[]);
  const finalVote=watchLiar(host,g=>g.state.stage==="imposter_guess");
  for(let i=0;i<15;i++)if(i!==citizen)input(i,{type:"vote_player",roundId:rid,suspectPlayerId:i===liarIndex?joins[citizen].data.player.id:liarId});
  const lastChance=await finalVote;
  assert.equal(lastChance.imposterRevealId,liarId);
  assert.equal(lastChance.secretWord,undefined);
  const solved=watchLiar(host,g=>g.state.stage==="resolved");
  const finished=state(r=>r.selectedGameId==="imposter"&&r.currentRound?.phase==="finished");
  input(liarIndex,{type:"guess_word",roundId:rid,guessWord:wordKo.normalize("NFD")});
  const verdict=await solved;
  assert.equal(verdict.secretWord,wordKo);assert.equal(verdict.imposterWon,true);
  const after=await finished;
  const scoresBefore=new Map(before.players.map(p=>[p.id,p.score]));
  for(const p of after.players)assert.equal(p.score,scoresBefore.get(p.id)+(p.id===liarId?2:0));
  console.log("PASS 15-player upstream Korean Imposter: private roles, 30 clues, secret vote, Hangul guess, global score");
  const buzzSelected=state(r=>r.selectedGameId==="buzzwort");
  host.emit("game:select",{roomCode,gameId:"buzzwort"});await buzzSelected;
  function watchBuzz(socket,pred,ms=20000){
    return new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{socket.off("game:state",handler);reject(Error("buzzwort timeout"))},ms);
      function handler(p){if(p.game?.gameId==="buzzwort"&&pred(p.game)){clearTimeout(timer);socket.off("game:state",handler);resolve(p.game.state)}}
      socket.on("game:state",handler);
    });
  }
  const buzzViews=Promise.all([host,...clients].map(s=>watchBuzz(s,g=>g.phase==="playing"&&g.state.turnPhase==="active")));
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  const [buzzPublic,...buzzPrivate]=await buzzViews;
  assert.equal(buzzPublic.card,undefined);
  const explainer=buzzPrivate.findIndex(v=>v.role==="explainer"),watcher=buzzPrivate.findIndex(v=>v.role==="watcher");
  assert.ok(explainer>=0&&watcher>=0&&explainer!==watcher);
  assert.match(buzzPrivate[explainer].card.term,/[가-힣]/);
  assert.equal(buzzPrivate.filter(v=>v.card).length,2);
  assert.deepEqual(buzzPrivate[explainer].card,buzzPrivate[watcher].card);
  const guessed=watchBuzz(host,g=>g.state.turnSolved===1);
  input(explainer,{type:"buzzwort_correct",guessedPlayerId:buzzPrivate[explainer].guessTargetPlayerIds[0],pressedAt:Date.now()});
  await guessed;
  assert.equal((await ack(host,"round:abort",{roomCode})).ok,true);
  console.log("PASS 15-player upstream Buzzword sockets, private card, correct claim, host abort");
  console.log("PASS cross-origin rejection, admin login, 15 independent socket participants and synchronized readiness");
} finally { for(const s of sockets)s.close(); }
