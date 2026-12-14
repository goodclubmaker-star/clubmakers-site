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
 for(let i=5;i<=20;i++){
  await phone.getByRole("button",{name:i%2?"오른쪽 →":"← 왼쪽",exact:true}).tap({timeout:5000});
  await host.waitForFunction(n=>Number(document.querySelector('[data-arcade-action="fire"] [data-heat]')?.getAttribute("data-heat"))===n,i*5,{timeout:5000});
  if(i===10){
   assert.ok(await host.evaluate(()=>window.__qaFireCard===document.querySelector('[data-arcade-action="fire"] article')));
   await host.screenshot({path:dir+"/fire-midpoint-tv.png"});await phone.screenshot({path:dir+"/fire-midpoint-phone.png"});
  }
 }
 await host.screenshot({path:dir+"/fire-complete-tv.png"});
 // Check visual feedback against real phone events in isolated rooms.
 for(const [id,selector] of [["nangman-numbers",'[data-arcade-grid="numbers"]'],["nangman-rps",'[data-arcade-choice="rps"]']]){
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
