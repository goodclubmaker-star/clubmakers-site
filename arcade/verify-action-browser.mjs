import assert from "node:assert/strict";
import {chromium} from "playwright";
import {mkdir} from "node:fs/promises";
const base="http://127.0.0.1:3000",dir=process.env.QA_ARTIFACTS??"./qa-artifacts";
await mkdir(dir,{recursive:true});
const browser=await chromium.launch(),errors=[];
let host,phone;
try{
 const hc=await browser.newContext({viewport:{width:1920,height:1080}});
 const login=await hc.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});assert.equal(login.status(),303);
 host=await hc.newPage();host.on("pageerror",e=>errors.push(e.message));
 await host.goto(base+"/");await host.locator(".hosted-create").click();
 await host.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.querySelector(".opl-room-code")?.textContent?.trim()??""));
 const code=(await host.locator(".opl-room-code").innerText()).trim();
 const pc=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,locale:"ko-KR"});
 phone=await pc.newPage();phone.on("pageerror",e=>errors.push(e.message));
 await phone.goto(base+"/controller/#join?room="+code+"&lang=en");
 await phone.locator("form input").nth(0).fill(code);
 await phone.locator("form input").nth(1).fill("불꽃 QA");
 await phone.locator('form button[type="submit"]').click();
 await host.locator(".opl-player-name").filter({hasText:"불꽃 QA"}).waitFor();
 await host.locator('[data-game-id="nangman-fire"]').click();
 await phone.getByRole("button",{name:"준비 완료",exact:true}).tap();
 await host.locator('[data-action="start-round"]').click();
 await host.locator('[data-arcade-action="fire"][data-phase="playing"]').waitFor({timeout:20000});
 const heat=host.locator('[data-arcade-action="fire"] [data-heat]');
 await heat.waitFor();
 assert.equal(await heat.locator(".na-hearth .na-log").count(),2);
 assert.equal(await heat.locator(".na-flame i").count(),3);
 const arenaHeight=await heat.evaluate(n=>n.getBoundingClientRect().height);
 assert.ok(arenaHeight>=100);

 await host.evaluate(()=>{window.__qaFireCard=document.querySelector('[data-arcade-action="fire"] article')});
 // Use synthetic browser motion events to verify the production control adapter, not a physical sensor test.
 await phone.getByRole("button",{name:"흔들기 조작 켜기",exact:true}).tap();
 await phone.locator('[data-motion-kind="shake"][data-motion-enabled="true"]').waitFor();
 for(let i=1;i<=4;i++){
  await phone.evaluate(x=>{const e=new Event("devicemotion");Object.defineProperty(e,"acceleration",{value:{x,y:0,z:0}});window.dispatchEvent(e)},i%2?10:-10);
  await host.waitForFunction(n=>Number(document.querySelector('[data-arcade-action="fire"] [data-heat]')?.getAttribute("data-heat"))===n,i*5,{timeout:5000});
  await phone.waitForTimeout(260);
 }
 await phone.getByRole("button",{name:"센서 끄기 · 터치 복귀",exact:true}).tap();
 await phone.locator('[data-motion-kind="shake"][data-motion-enabled="false"]').waitFor();
 // Inject a local test stream and controlled analyser envelope. No physical microphone required.
 await phone.evaluate(()=>{
  const audio=new AudioContext(),destination=audio.createMediaStreamDestination();
  window.__qaMic={audio,stream:destination.stream,level:0};
  Object.defineProperty(navigator.mediaDevices,"getUserMedia",{configurable:true,value:async()=>destination.stream});
  AnalyserNode.prototype.getFloatTimeDomainData=function(samples){samples.fill(window.__qaMic.level)};
 });
 await phone.getByRole("button",{name:"입김·소리 조작 켜기",exact:true}).tap();
 await phone.getByText("가볍게 후! 또는 짧은 소리 · 소리 사이 쉬기",{exact:true}).waitFor({timeout:10000});
 for(let i=5;i<=6;i++){
  await phone.evaluate(()=>{window.__qaMic.level=.14});
  await host.waitForFunction(n=>Number(document.querySelector('[data-arcade-action="fire"] [data-heat]')?.getAttribute("data-heat"))===n,i*5,{timeout:5000});
  await phone.waitForTimeout(400);
  assert.equal(Number(await heat.getAttribute("data-heat")),i*5,"sustained sound must not repeat");
  await phone.evaluate(()=>{window.__qaMic.level=0});
  await phone.waitForTimeout(150);
 }
 await phone.getByRole("button",{name:"마이크 끄기 · 터치 복귀",exact:true}).tap();
 await phone.waitForFunction(()=>window.__qaMic.stream.getTracks().every(t=>t.readyState==="ended"));
 await phone.evaluate(()=>window.__qaMic.audio.close());
 for(let i=7;i<=20;i++){
  await phone.getByRole("button",{name:i%2?"오른쪽 →":"← 왼쪽",exact:true}).tap({timeout:5000});
  await host.waitForFunction(n=>Number(document.querySelector('[data-arcade-action="fire"] [data-heat]')?.getAttribute("data-heat"))===n,i*5,{timeout:5000});
  if(i===10){
   assert.equal(await heat.locator(".na-flame").getAttribute("data-lit"),"true");
   assert.ok(await host.evaluate(()=>window.__qaFireCard===document.querySelector('[data-arcade-action="fire"] article')));
   await host.screenshot({path:dir+"/fire-midpoint-tv.png"});await phone.screenshot({path:dir+"/fire-midpoint-phone.png"});
  }
 }
 assert.equal(await heat.locator(".na-flame i").count(),3);
 await host.emulateMedia({reducedMotion:"reduce"});
 assert.equal(await heat.locator(".na-flame i").first().evaluate(n=>getComputedStyle(n).animationName),"none");
 await host.emulateMedia({reducedMotion:"no-preference"});
 await host.screenshot({path:dir+"/fire-complete-tv.png"});
 // Check visual feedback against real phone events in isolated rooms.
 for(const [id,selector] of [["nangman-numbers",'[data-arcade-grid="numbers"]'],["nangman-rps",'[data-arcade-choice="rps"]'],["nangman-stack",'[data-arcade-action="stack"]'],["nangman-lemon",'[data-arcade-action="lemon"]']]){
  const c=await browser.newContext({viewport:{width:1920,height:1080},reducedMotion:"reduce"});
  const mobile=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,locale:"ko-KR"});
  try{
   const auth=await c.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});assert.equal(auth.status(),303);
   const tv=await c.newPage(),pad=await mobile.newPage();
   tv.on("pageerror",e=>errors.push(e.message));pad.on("pageerror",e=>errors.push(e.message));
   await tv.goto(base+"/");await tv.locator(".hosted-create").click();
   await tv.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.querySelector(".opl-room-code")?.textContent?.trim()??""));
   const room=(await tv.locator(".opl-room-code").innerText()).trim();
   await pad.goto(base+"/controller/#join?room="+room+"&lang=en");
   await pad.locator("form input").nth(0).fill(room);
   await pad.locator("form input").nth(1).fill("그래픽 QA");
   await pad.locator('form button[type="submit"]').click();
   await tv.locator(".opl-player-name").filter({hasText:"그래픽 QA"}).waitFor();
   await tv.locator('[data-game-id="'+id+'"]').click();
   await pad.getByRole("button",{name:"준비 완료",exact:true}).tap();
   await tv.locator('[data-action="start-round"]').click();
   const arena=tv.locator(selector+'[data-phase="playing"]');
   await arena.waitFor({timeout:20000});
   const card=await arena.locator("article").first().elementHandle();
   assert.ok(card);
   if(id==="nangman-numbers"){
    const one=arena.locator("[data-cell-id]").filter({hasText:/^1$/});
    const cell=Number(await one.getAttribute("data-cell-id"));
    assert.ok(Number.isInteger(cell)&&cell>=0&&cell<16);
    await pad.getByRole("button",{name:"칸 "+(cell+1),exact:true}).tap();
    await arena.locator('[data-score="1"]').waitFor({timeout:5000});
    assert.match(await arena.locator("article").first().innerText(),/성공/);
   }else if(id==="nangman-stack"||id==="nangman-lemon"){
    const field=arena.locator("[data-action-arena]");
    assert.ok(await field.evaluate(n=>n.getBoundingClientRect().height>=120));
    if(id==="nangman-stack"){
     assert.equal(await field.locator(".na-stack-block:not(.na-stack-moving)").count(),1);
     assert.equal(await field.locator(".na-stack-moving").count(),1);
     await pad.getByRole("button",{name:"블록 놓기",exact:true}).tap();
     await field.locator(".na-stack-moving").waitFor({state:"hidden"});
    }else{
     assert.equal(await field.locator(".na-juice-glass .na-juice-fill").count(),1);
     assert.equal(await field.locator(".na-lemon-fruit").count(),1);
     await pad.getByRole("button",{name:"레몬 짜기",exact:true}).tap();
     await arena.locator("article").filter({hasText:/점수|점|아쉬워요/}).waitFor();
    }
   }else{
    assert.equal(await arena.locator('[data-revealed="true"]').count(),0);
    await pad.getByRole("button",{name:/가위/}).tap();
    await arena.locator('[data-revealed="true"]').waitFor({timeout:5000});
    assert.equal(await arena.locator('[data-revealed="true"]').count(),1);
   }
   assert.ok(await card.evaluate(n=>n.isConnected));
   await tv.screenshot({path:dir+"/"+id+"-visual-tv.png"});
   await pad.screenshot({path:dir+"/"+id+"-visual-phone.png"});
  }finally{await mobile.close();await c.close()}
 }
 assert.deepEqual(errors,[]);
 console.log("PASS actual touch fire progression, stable host DOM, full heat and visual snapshots");
}catch(e){await host?.screenshot({path:dir+"/failure-fire-tv.png"}).catch(()=>{});await phone?.screenshot({path:dir+"/failure-fire-phone.png"}).catch(()=>{});throw e}
finally{await browser.close()}
