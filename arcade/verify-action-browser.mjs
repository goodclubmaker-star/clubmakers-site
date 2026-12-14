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
 for(let i=1;i<=20;i++){
  await phone.getByRole("button",{name:i%2?"오른쪽 →":"← 왼쪽",exact:true}).tap({timeout:5000});
  await host.waitForFunction(n=>Number(document.querySelector('[data-arcade-action="fire"] [data-heat]')?.getAttribute("data-heat"))===n,i*5,{timeout:5000});
  if(i===10){
   assert.ok(await host.evaluate(()=>window.__qaFireCard===document.querySelector('[data-arcade-action="fire"] article')));
   await host.screenshot({path:dir+"/fire-midpoint-tv.png"});await phone.screenshot({path:dir+"/fire-midpoint-phone.png"});
  }
 }
 await host.screenshot({path:dir+"/fire-complete-tv.png"});
 assert.deepEqual(errors,[]);
 console.log("PASS actual touch fire progression, stable host DOM, full heat and visual snapshots");
}catch(e){await host?.screenshot({path:dir+"/failure-fire-tv.png"}).catch(()=>{});await phone?.screenshot({path:dir+"/failure-fire-phone.png"}).catch(()=>{});throw e}
finally{await browser.close()}
