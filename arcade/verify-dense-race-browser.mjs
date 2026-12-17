// Actual hosted TV view with 10, 12, then 15 independently connected socket players.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {mkdir,writeFile} from "node:fs/promises";
import {chromium} from "playwright";
import {io} from "socket.io-client";
const base="http://127.0.0.1:3000",artifacts=process.env.QA_ARTIFACTS??"./qa-artifacts";
await mkdir(artifacts,{recursive:true});
const browser=await chromium.launch({headless:true});
const sockets=[],frameReports=[];
const ack=(s,e,p)=>new Promise((resolve,reject)=>s.timeout(10000).emit(e,p,(error,value)=>error?reject(error):resolve(value)));
async function connect(cookie){
 const s=io(base,{autoConnect:false,forceNew:true,transports:["websocket"],extraHeaders:cookie?{cookie}:{}});
 sockets.push(s);
 await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error("socket timeout")),10000);s.once("server:hello",()=>{clearTimeout(t);resolve()});s.connect()});
 return s;
}
function state(s,predicate){return new Promise((resolve,reject)=>{const t=setTimeout(()=>{s.off("room:state",handler);reject(Error("room state timeout"))},20000);function handler(p){if(predicate(p.room)){clearTimeout(t);s.off("room:state",handler);resolve(p.room)}}s.on("room:state",handler)})}
try{
 const context=await browser.newContext({viewport:{width:1920,height:1080},locale:"ko-KR",reducedMotion:"reduce"});
 const login=await context.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});
 assert.equal(login.status(),303);
 const cookie=(await context.cookies()).map(c=>c.name+"="+c.value).join("; ");
 const admin=await connect(cookie);
 const room=await ack(admin,"room:create",{hostName:"Dense race QA",language:"en"});
 assert.ok(room.ok);
 const roomCode=room.data.room.code;
 const host=await context.newPage();
 await host.goto(base+"/host?room="+roomCode);
 await host.locator(".opl-room-code").waitFor();
 const players=[];
 for(const total of [10,12,15]){
  while(players.length<total){
   const s=await connect();
   const join=await ack(s,"room:join",{roomCode,playerName:"참가자 "+(players.length+1),deviceId:randomUUID()});
   assert.ok(join.ok);
   players.push({s,id:join.data.player.id});
  }
  const selection=state(admin,r=>r.selectedGameId==="tap-race"&&!r.currentRound);
  admin.emit("game:select",{roomCode,gameId:"tap-race"});await selection;
  const playing=state(admin,r=>r.currentRound?.phase==="playing");
  for(const p of players)p.s.emit("player:ready",{roomCode,playerId:p.id,isReady:true});
  await new Promise(resolve=>setTimeout(resolve,350));
  admin.emit("round:start",{roomCode});await playing;
  const view=host.locator('.tr-stage[data-lane-count="'+total+'"]');
  await view.waitFor({state:"visible",timeout:20000});
  assert.equal(await view.locator(".tr-label").count(),total);
  assert.equal(await view.locator(".tr-fallback-lane").count(),total);
  const labels=await view.locator(".tr-label").evaluateAll(nodes=>nodes.map(n=>{const r=n.getBoundingClientRect();return {x:r.x,right:r.right,width:r.width,name:n.querySelector("strong")?.textContent,color:n.style.getPropertyValue("--tr-color")}}));
  assert.equal(new Set(labels.map(x=>x.color)).size,total);
  assert.equal(new Set(labels.map(x=>x.name)).size,total);
  assert.ok(labels.every(x=>x.width>35&&x.x>=0&&x.right<=1920));
  assert.ok(labels.every((x,i)=>i===0||x.x>=labels[i-1].right-1),"labels overlap");
  // Sample browser presentation cadence during real input, not GPU rendering throughput.
  const frames=host.evaluate(()=>new Promise(resolve=>{
   const deltas=[];let previous=performance.now();const start=previous;
   function tick(now){deltas.push(now-previous);previous=now;if(now-start<1200)requestAnimationFrame(tick);else resolve(deltas.slice(1))}
   requestAnimationFrame(tick);
  }));
  for(let n=0;n<10;n++){for(const p of players)p.s.emit("game:input",{roomCode,playerId:p.id,input:{type:"tap"}});await new Promise(resolve=>setTimeout(resolve,55))}
  const intervals=(await frames).sort((a,b)=>a-b);
  if(intervals.length){
   const p95=intervals[Math.ceil(intervals.length*.95)-1];
   frameReports.push({players:total,renderer:await view.getAttribute("data-renderer"),samples:intervals.length,estimatedRafFps:Math.round(10000*intervals.length/intervals.reduce((sum,n)=>sum+n,0))/10,p95FrameIntervalMs:Math.round(p95*10)/10,maxFrameIntervalMs:Math.round(intervals.at(-1)*10)/10});
  }
  await writeFile(artifacts+"/tv-frame-report.json",JSON.stringify({environment:"headless Chromium 1920x1080; requestAnimationFrame cadence, not physical GPU/display FPS",measurements:frameReports},null,2));

  await host.waitForFunction(n=>[...document.querySelectorAll(".tr-count")].length===n&&[...document.querySelectorAll(".tr-count")].every(e=>/^10 \/ 50$/.test(e.textContent??"")),total);
  await host.screenshot({path:artifacts+"/ladder-race-"+total+".png"});
  console.log("PASS "+total+" player TV labels, distinct colors, input progress; renderer="+await view.getAttribute("data-renderer"));
  assert.equal(await view.getAttribute("data-quality"),"balanced");
  assert.ok(await view.locator("canvas.tr-canvas").evaluate(c=>c.width*c.height<=1280*720+2048));
  if(total===15){
   const graphics=view.getByRole("button",{name:"사다리 그래픽 전환",exact:true});
   await graphics.click();
   await host.waitForFunction(()=>document.querySelector(".tr-stage")?.getAttribute("data-renderer")==="fallback");
   assert.equal(await view.getAttribute("data-renderer"),"fallback");
   assert.equal(await graphics.getAttribute("aria-pressed"),"true");
   for(const p of players)p.s.emit("game:input",{roomCode,playerId:p.id,input:{type:"tap"}});
   await host.waitForFunction(()=>[...document.querySelectorAll(".tr-count")].length===15&&[...document.querySelectorAll(".tr-count")].every(e=>/^11 \/ 50$/.test(e.textContent??"")));
   await host.screenshot({path:artifacts+"/ladder-race-15-smooth.png"});
   await graphics.click();
   await host.waitForFunction(()=>document.querySelector(".tr-stage")?.getAttribute("data-renderer")==="3d");
   assert.equal(await graphics.getAttribute("aria-pressed"),"false");
   assert.equal(await view.locator(".tr-count").filter({hasText:"11 / 50"}).count(),15);
   console.log("PASS dense framebuffer budget and live 3D/2D switch retains all 15 scores");
  }
  if(total<15)assert.ok((await ack(admin,"round:abort",{roomCode})).ok);
 }
 // Browser Back must stop the current game without changing the QR or player identities.
 await host.waitForFunction(()=>history.state?.nangmanGameMenu===true);
 await host.goBack();await host.locator(".opl-tile").first().waitFor();
 assert.equal((await host.locator(".opl-room-code").innerText()).trim(),roomCode);
 assert.equal(await host.locator(".opl-player-name").count(),15);
 assert.equal(new URL(host.url()).searchParams.get("room"),roomCode);
 console.log("PASS browser Back returns to same room and retains all 15 participants");
 // Use the same fifteen connected players for the four-player ranked heat.
 admin.emit("game:select",{roomCode,gameId:null});
 await host.locator(".opl-tile").first().waitFor();
 await host.locator("#na-remote > details > summary").click();
 await host.locator("#na-tournament > summary").click();
 await host.locator('#na-tournament input[name="game"]').fill("4인 카트 테스트");
 await host.locator('#na-tournament select[name="size"]').selectOption("4");
 await host.getByRole("button",{name:"자동 조 편성",exact:true}).click();
 const match=host.locator("#na-tournament [data-current]");
 await match.waitFor();
 assert.equal(await match.locator("[data-rank-player]").count(),4);
 assert.ok(await match.locator("[data-confirm-ranking]").isDisabled());
 for(let n=0;n<4;n++)await match.locator("[data-rank-player]").first().click();
 assert.ok(await match.locator("[data-confirm-ranking]").isEnabled());
 host.once("dialog",d=>d.accept());
 await match.locator("[data-confirm-ranking]").click();
 await host.locator('#na-tournament [data-current][data-match-id="1-2"]').waitFor();
 await host.screenshot({path:artifacts+"/four-player-ranked-heat.png"});
 console.log("PASS four-player heat ordering and automatic next group");
}finally{for(const s of sockets)s.close();await browser.close()}
