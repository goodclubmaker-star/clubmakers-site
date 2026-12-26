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
  const start=await fetch(base+"/nangman-admin",{redirect:"manual"});
  assert.equal(start.status,303);
  const owner=start.headers.get("set-cookie").split(";")[0];
  const host=await connect(owner);
  const room=await ack(host,"room:create",{hostName:"Load CI",language:"en"});
  assert.equal(room.ok,true);
  const roomCode=room.data.room.code;
  const other=(await fetch(base+"/nangman-admin",{redirect:"manual"})).headers.get("set-cookie").split(";")[0];
  const stranger=await connect(other);
  assert.equal((await ack(stranger,"room:create",{hostName:"Other",roomCode,language:"en"})).ok,false);
  stranger.disconnect();
  const remote=base+"/nangman-admin?room="+roomCode;
  assert.equal((await fetch(remote,{headers:{cookie:other},redirect:"manual"})).status,403);
  const invite=await (await fetch(remote+"&invite=1",{headers:{cookie:owner}})).json();
  assert.equal((await fetch(base+invite.url,{redirect:"manual"})).status,303);
  assert.equal((await fetch(base+invite.url,{redirect:"manual"})).status,403);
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
  // Every completed game must return to the same room, preserving server-committed scores,
  // identities, QR and all 15 controller sockets. No new room or rejoin is allowed.
  const initialIds=joins.map(j=>j.data.player.id).sort(),joinUrl=room.data.room.joinUrl;
  const checked=new Set();
  async function verifyMenu(id,completed){
    assert.equal(completed.currentRound?.phase,"finished",id);
    const expected=completed.players.map(p=>[p.id,p.score]).sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
    const predicate=r=>r.code===roomCode&&r.selectedGameId===null&&!r.currentRound;
    const waitPhone=s=>new Promise((resolve,reject)=>{
      const t=setTimeout(()=>{s.off("room:state",h);reject(Error(id+" controller did not return to menu"))},10000);
      function h(p){if(predicate(p.room)){clearTimeout(t);s.off("room:state",h);resolve(p.room)}}s.on("room:state",h)
    });
    const pending=Promise.all([state(predicate,10000),...clients.map(waitPhone)]);
    host.emit("game:select",{roomCode,gameId:null});
    for(const r of await pending){
      assert.equal(r.joinUrl,joinUrl,id+" QR");
      assert.deepEqual(r.players.map(p=>p.id).sort(),initialIds,id+" roster");
      assert.deepEqual(r.players.map(p=>[p.id,p.score]).sort((a,b)=>String(a[0]).localeCompare(String(b[0]))),expected,id+" scores");
      assert.ok(r.players.every(p=>p.connected),id+" connections");
    }
    checked.add(id);console.log("PASS same room / QR / all 15 controllers / committed scores after",id);
  }
  for(const id of ["flatterfluff","chaos-kommando"]){
    const denied=new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error("oversized native selection was not rejected "+id)),8000);host.once("room:error",()=>{clearTimeout(t);resolve()})});
    host.emit("game:select",{roomCode,gameId:id});await denied;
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
  await verifyMenu("tap-race",result);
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
  const trailsResult=await trailsDone;assert.equal(trailsResult.players.length,15);await verifyMenu("light-trails",trailsResult);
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
  const oldGuesses=await wrong;const staleGuessId=oldGuesses.guesses[0].guessId;assert.ok(staleGuessId);
  const done=state(r=>r.selectedGameId==="zeichnen-und-erraten"&&r.currentRound?.phase==="finished");
  const reveal=nextGame(host,g=>g.state.revealedWord===word);
  input(guessers[0],{type:"guess:submit",guess:word});
  const revealed=await reveal;
  assert.equal(revealed.winnerPlayerId,joins[guessers[0]].data.player.id);
  const drawingResult=await done;assert.equal(drawingResult.players.length,15);await verifyMenu("zeichnen-und-erraten",drawingResult);
  console.log("PASS 15-player Korean drawing round, private prompt, shared strokes and correct guess");
  // Re-select the same game, test a real alternative answer, and prove that
  // the sender cannot impersonate the drawer or reuse a previous-round ID.
  const manualSelection=state(r=>r.selectedGameId==="zeichnen-und-erraten");
  host.emit("game:select",{roomCode,gameId:"zeichnen-und-erraten"});await manualSelection;
  const manualViews=Promise.all([host,...clients].map(s=>nextGame(s,g=>g.phase==="playing")));
  clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
  const [, ...manualPrivate]=await manualViews;
  const drawer2=manualPrivate.findIndex(v=>v.isDrawer),guesser2=clients.findIndex((_,i)=>i!==drawer2);
  assert.ok(drawer2>=0&&guesser2>=0);
  const secret2=manualPrivate[drawer2].secretWord,alias=secret2+" 별칭";
  const aliasSeen=nextGame(clients[drawer2],g=>g.state.guesses?.some(e=>e.guess===alias));
  input(guesser2,{type:"guess:submit",guess:alias});
  const aliasView=await aliasSeen;
  const candidate=aliasView.guesses.find(e=>e.guess===alias);assert.ok(candidate?.guessId&&!candidate.correct);
  input(guesser2,{type:"guess:accept",guessId:candidate.guessId,playerId:joins[drawer2].data.player.id});
  input(drawer2,{type:"guess:accept",guessId:staleGuessId});
  await sleep(250);
  const unchanged=nextGame(host,g=>g.phase==="playing"&&g.state.guesses?.some(e=>e.guess==="미확정답안"));
  input(guesser2,{type:"guess:submit",guess:"미확정답안"});await unchanged;
  const manualDone=state(r=>r.selectedGameId==="zeichnen-und-erraten"&&r.currentRound?.phase==="finished");
  const accepted=nextGame(host,g=>g.state.revealedWord===secret2&&g.state.winnerPlayerId===joins[guesser2].data.player.id);
  input(drawer2,{type:"guess:accept",guessId:candidate.guessId});input(drawer2,{type:"guess:accept",guessId:candidate.guessId});
  const adjudicated=await accepted;assert.ok(adjudicated.guesses.some(e=>e.guessId===candidate.guessId&&e.correct&&e.acceptedByDrawer));
  const manualResult=await manualDone;
  for(const player of manualResult.players){
    const before=drawingResult.players.find(p=>p.id===player.id).score;
    assert.equal(player.score-before,[joins[drawer2].data.player.id,joins[guesser2].data.player.id].includes(player.id)?1:0);
  }
  await verifyMenu("zeichnen-und-erraten",manualResult);
  console.log("PASS drawer-only manual alias acceptance, stale and forged IDs rejected, correct scoring exactly once");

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
    // Arm the premature press on the participant's own reliable STOP snapshot.
    let earlySentAt=null, earlySeenAt=null, cueSeenAt=null;
    const earlyPlayer=joins[0].data.player.id;
    const earlyInput=id==="nangman-reaction"?new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{clients[0].off("game:state",onState);reject(Error("reaction: no participant STOP snapshot"))},20000);
      function onState(p){
        const g=p.game;
        if(p.roomCode!==roomCode||g?.gameId!==id||g.phase!=="playing"||g.state.cue!==false||!g.state.entries?.some(e=>e.id===earlyPlayer&&e.status==="waiting"))return;
        clients[0].off("game:state",onState);clearTimeout(timer);
        earlySentAt=performance.now();input(0,{type:"tap"});resolve();
      }
      clients[0].on("game:state",onState);
    }):Promise.resolve();
    const earlyConfirmation=id==="nangman-reaction"?watchGame(id,g=>g.phase==="playing"&&g.state.entries.some(e=>e.id===earlyPlayer&&e.status==="early"),20000).then(v=>{earlySeenAt=performance.now();return v}):Promise.resolve(null);
    void earlyInput.catch(()=>{});void earlyConfirmation.catch(()=>{});
    const cue=id==="nangman-reaction"?watchGame(id,g=>g.phase==="playing"&&g.state.cue===true).then(v=>{cueSeenAt=performance.now();return v}):Promise.resolve(null);
    void cue.catch(()=>{});
    const playing=watchGame(id,g=>g.phase==="playing");
    host.emit("round:start",{roomCode});const initial=await playing;
    assert.equal(initial.entries.length,15);
    assert.equal(initial.cueAt,undefined);
    const done=state(r=>r.selectedGameId===id&&r.currentRound?.phase==="finished");
    const result=watchGame(id,g=>g.phase==="locked"||g.phase==="result");
    if(id==="nangman-reaction"){
      await earlyInput;await cue;
      for(let i=1;i<15;i++)input(i,{type:"tap"});
    }else{
      await sleep(10000);
      for(let i=0;i<15;i++)input(i,{type:"tap"});
    }
    const final=await result;
    assert.equal(final.entries.length,15);
    if(id==="nangman-reaction"){
      assert.equal(final.entries.find(e=>e.id===earlyPlayer)?.status,"early",
        "reaction STOP press misclassified; timing ms "+JSON.stringify({earlySentAt,earlySeenAt,cueSeenAt,initialCue:initial.cue}));
      await earlyConfirmation;
      console.log("PASS STOP input confirmed on participant stream; observed gap ms",Math.round(cueSeenAt-earlySentAt));
    }
    assert.equal(final.entries.filter(e=>e.status==="done").length,id==="nangman-reaction"?14:15);
    await verifyMenu(id,await done);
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
    await verifyMenu(id,await done);console.log("PASS 15-player three-question round",id);
  }
  for(const id of ["nangman-numbers","nangman-odd","nangman-mole"]){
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
    await verifyMenu(id,completed);console.log("PASS 15-player grid round",id);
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
    await verifyMenu(id,completed);console.log("PASS 15-player arcade action round",id);
  }
  {
    const id="nangman-bingo",selected=state(r=>r.selectedGameId===id);
    host.emit("game:select",{roomCode,gameId:id});const roster=await selected;
    const before=new Map(roster.players.map(p=>[p.id,p.score]));
    clients.forEach((s,i)=>s.emit("player:ready",{roomCode,playerId:joins[i].data.player.id,isReady:true}));
    await sleep(300);
    const privateBoards=clients.map(s=>new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>{s.off("game:state",h);reject(Error("bingo card timeout"))},25000);
      function h(p){if(p.game?.gameId===id&&p.game.phase==="playing"){clearTimeout(timeout);s.off("game:state",h);resolve(p.game.state)}}
      s.on("game:state",h);
    }));
    const playing=watchGame(id,g=>g.phase==="playing"),final=watchGame(id,g=>g.phase==="locked"||g.phase==="result",200000);
    const done=state(r=>r.selectedGameId===id&&r.currentRound?.phase==="finished",200000);
    host.emit("round:start",{roomCode});
    const publicView=await playing,boards=await Promise.all(privateBoards);
    assert.equal(publicView.card,undefined);assert.equal(publicView.deck,undefined);
    assert.ok(publicView.entries.every(e=>e.card===undefined));
    assert.ok(boards.every(b=>b.card?.length===25&&b.card[12]===0&&b.deck===undefined&&b.entries.every(e=>e.card===undefined)));
    assert.equal(new Set(boards.map(b=>b.card.join(","))).size,15);
    input(0,{type:"tap"}); // cannot forge a draw or win
    let view=publicView;
    while(!view.winners.length){
      const i=joins.findIndex(j=>j.data.player.id===view.turnPlayerId);assert.ok(i>=0);
      const n=boards[i].card.find(n=>n!==0&&!view.called.includes(n));assert.ok(n);
      const count=view.called.length,updated=watchGame(id,g=>g.state.called.length===count+1,10000);
      input(i,{type:"bingo-pick",number:n,turn:view.turn});view=await updated;
      assert.equal(view.called.at(-1),n);
    }
    const end=await final;
    assert.ok(end.winners.length>0);assert.equal(new Set(end.called).size,end.called.length);
    const called=new Set(end.called),lines=[...Array.from({length:5},(_,r)=>Array.from({length:5},(_,c)=>r*5+c)),...Array.from({length:5},(_,c)=>Array.from({length:5},(_,r)=>r*5+c)),[0,6,12,18,24],[4,8,12,16,20]];
    const expected=boards.flatMap((b,i)=>lines.some(l=>l.every(j=>b.card[j]===0||called.has(b.card[j])))?[joins[i].data.player.id]:[]);
    assert.deepEqual([...end.winners].sort(),expected.sort());
    const completed=await done;
    for(const p of completed.players)assert.equal(p.score,before.get(p.id)+(expected.includes(p.id)?1:0));
    await verifyMenu(id,completed);
    console.log("PASS 15 private bingo boards, "+end.called.length+" unique draws, same-draw winners and exact score");
  }
  assert.deepEqual([...checked].sort(),room.data.room.availableGames.map(g=>g.id).sort());
  console.log("PASS all 17 catalog games: full rounds and unchanged QR, roster, score and controller sockets on every menu return");
  console.log("PASS cross-origin rejection, admin login, 15 independent socket participants and synchronized readiness");
} finally { for(const s of sockets)s.close(); }
