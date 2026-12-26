import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
import {mkdir} from "node:fs/promises";
const base="http://127.0.0.1:3000",dir=process.env.QA_ARTIFACTS??"./qa-artifacts";
await mkdir(dir,{recursive:true});
const desktop=await chromium.launch(),safari=await webkit.launch(),pages=[],errors=[];
function observe(page,name){pages.push({page,name});page.on("pageerror",e=>errors.push(name+": "+e.message));return page}
async function hold(page,direction){
 const button=page.locator('button[data-steering="'+direction+'"]');
 await button.waitFor({timeout:20000});
 await button.focus();
 // Native keyboard events exercise the same original hold/release handler.
 await page.keyboard.down("Space");
 await page.waitForFunction(d=>document.querySelector('button[data-steering="'+d+'"]')?.getAttribute("aria-pressed")==="true",direction);
 await page.keyboard.up("Space");
 await page.waitForFunction(d=>document.querySelector('button[data-steering="'+d+'"]')?.getAttribute("aria-pressed")==="false",direction);
}
try{
 const hc=await desktop.newContext({viewport:{width:1920,height:1080}});
 const login=await hc.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});assert.equal(login.status(),303);
 const host=observe(await hc.newPage(),"steering-tv");
 await host.goto(base+"/");await host.locator(".hosted-create").click();
 await host.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.querySelector(".opl-room-code")?.textContent?.trim()??""));
 const code=(await host.locator(".opl-room-code").innerText()).trim();
 const phones=[];
 for(const [browser,name,width,height] of [[desktop,"chromium",360,800],[safari,"webkit",390,844]]){
  const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,locale:"ko-KR"});
  const page=observe(await ctx.newPage(),"steering-"+name);
  await page.goto(base+"/controller/#join?room="+code+"&lang=en");
  await page.locator("form input").nth(0).fill(code);
  await page.locator("form input").nth(1).fill("QA-"+name);
  await page.locator('form button[type="submit"]').click();
  await host.locator(".opl-player-name").filter({hasText:"QA-"+name}).waitFor();
  phones.push(page);
 }
 await host.locator('[data-game-id="light-trails"]').click();
 const classic=host.locator('[data-action="setup-select"][data-value="classic"]');
 if(await classic.count())await classic.click();
 for(const page of phones)await page.getByRole("button",{name:"준비 완료",exact:true}).tap();
 await Promise.all(phones.map(page=>page.waitForFunction(()=>{const b=document.querySelector('button[data-steering="left"]');return b&&!b.disabled},null,{timeout:20000})));
 // Native touch click in both engines and native held keyboard on Chromium.
 await Promise.all(phones.map(page=>page.locator('button[data-steering="left"]').tap()));
 await hold(phones[0],"right");
 const gyro=phones[0];
 await gyro.getByRole("button",{name:"기울이기 조작 켜기",exact:true}).tap();
 await gyro.locator('[data-motion-kind="tilt"][data-motion-enabled="true"]').waitFor();
 const sendTilt=gamma=>gyro.evaluate(gamma=>{const e=new Event("deviceorientation");Object.defineProperty(e,"gamma",{value:gamma});window.dispatchEvent(e)},gamma);
 await sendTilt(0);
 await sendTilt(-24);
 await gyro.locator('[data-motion-kind="tilt"][data-motion-direction="left"]').waitFor();
 assert.ok(await gyro.locator('button[data-steering="left"]').isDisabled());
 await sendTilt(0);
 await gyro.locator('[data-motion-kind="tilt"][data-motion-direction="neutral"]').waitFor();
 await sendTilt(25);
 await gyro.locator('[data-motion-kind="tilt"][data-motion-direction="right"]').waitFor();
 // Recenter while steering: release, sample a new neutral, and steer relative to it.
 await gyro.getByRole("button",{name:"중립 위치 다시 맞추기",exact:true}).tap();
 await gyro.locator('[data-motion-kind="tilt"][data-motion-direction="neutral"]').waitFor();
 await sendTilt(18);
 await sendTilt(-6);
 await gyro.locator('[data-motion-kind="tilt"][data-motion-direction="left"]').waitFor();
 assert.ok(await gyro.locator('button[data-steering="left"]').isDisabled());
 await gyro.evaluate(()=>window.dispatchEvent(new Event("blur")));
 await gyro.locator('[data-motion-kind="tilt"][data-motion-enabled="false"]').waitFor();
 assert.ok(await gyro.locator('button[data-steering="left"]').isEnabled());
 console.log("PASS synthetic tilt calibration, left/right/neutral and blur fallback");

 for(const [i,page] of phones.entries()){
  assert.equal(await page.locator('[data-na-control="hold"]').count(),2);
  const sizes=await page.locator('[data-na-control="hold"]').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().height));
  assert.ok(sizes.every(h=>h>=100));
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.screenshot({path:dir+"/steering-phone-"+i+".png"});
 }
 await host.screenshot({path:dir+"/steering-tv.png"});
 assert.deepEqual(errors,[]);
 console.log("PASS Chromium/WebKit steering tap and Chromium held keyboard release; deterministic server tests cover disconnect/pause");
}catch(e){for(const {page,name} of pages)await page.screenshot({path:dir+"/failure-"+name+".png",fullPage:true}).catch(()=>{});throw e}
finally{await desktop.close();await safari.close()}
