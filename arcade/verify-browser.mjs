// Real browser smoke, not a claim of 15 physical devices or all gameplay UI coverage.
import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
import {mkdir} from "node:fs/promises";
const base="http://127.0.0.1:3000";
const artifacts=process.env.QA_ARTIFACTS??"./qa-artifacts";
await mkdir(artifacts,{recursive:true});
const desktop=await chromium.launch({headless:true});
const safari=await webkit.launch({headless:true});
const errors=[];
function observe(page,label){page.on("pageerror",e=>errors.push(label+": "+e.message));}
try{
 const hostContext=await desktop.newContext({viewport:{width:1920,height:1080},locale:"ko-KR"});
 const login=await hostContext.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});
 assert.equal(login.status(),303);
 const host=await hostContext.newPage();observe(host,"host");
 await host.goto(base+"/");
 await host.locator(".hosted-create").click({timeout:15000});
 const code=await host.locator(".opl-room-code").innerText({timeout:20000});
 assert.match(code,/^[A-Z0-9]{4}$/);
 await host.locator(".opl-tile").first().waitFor({timeout:15000});
 assert.equal(await host.locator(".opl-tile").count(),17);
 assert.equal(await host.locator('[data-game-id="buzzwort"],[data-game-id="imposter"],[data-game-id="pantomime"]').count(),0);
 assert.ok(await host.locator('img[src="/host/brand/logo.svg"]').first().evaluate(img=>img.complete&&img.naturalWidth>0));
 await host.locator(".opl-qr").waitFor({timeout:15000});
 assert.ok(await host.locator(".opl-qr").evaluate(img=>img.complete&&img.naturalWidth>0));
 await host.screenshot({path:artifacts+"/host-catalog.png"});
 const phonePages=[];
 for(const [browser,label,width,height] of [[desktop,"chromium",360,800],[safari,"webkit",390,844]]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,locale:"ko-KR"});
   const page=await ctx.newPage();observe(page,label);
   await page.goto(base+"/controller/#join?room="+code+"&lang=en");
   await page.locator("form input").nth(0).fill(code);
   await page.locator("form input").nth(1).fill("QA-"+label);
   await page.locator('form button[type="submit"]').click({timeout:15000});
   await host.getByText("QA-"+label,{exact:true}).waitFor({timeout:15000});
   phonePages.push({page,label});
 }
 await host.locator('[data-game-id="tap-race"]').click();
 for(const {page,label} of phonePages){
   await page.getByRole("button",{name:"준비 완료",exact:true}).click({timeout:15000});
   await page.screenshot({path:artifacts+"/phone-"+label+".png"});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),"phone overflow "+label);
 }
 await host.waitForFunction(()=>document.querySelectorAll(".opl-badge-ready").length===2);
 assert.equal(await host.locator(".opl-badge-ready").count(),2);
 await host.screenshot({path:artifacts+"/host-ready.png"});
 await host.locator('[data-action="start-round"]').click({timeout:15000});
 for(const {page} of phonePages){
   const tap=page.getByRole("button",{name:"TAP",exact:true});
   await tap.tap({timeout:20000});
   await page.getByText("1 tap",{exact:true}).first().waitFor({timeout:10000});
 }
 for(const {page,label} of phonePages)await page.screenshot({path:artifacts+"/phone-"+label+"-playing.png"});
 await host.screenshot({path:artifacts+"/host-playing.png"});
 assert.deepEqual(errors,[]);
 console.log("PASS Chromium TV, Chromium/WebKit mobile join and ready, 17 real catalog entries, actual Tap Race touch input, QR/logo and mobile width");
} finally{await desktop.close();await safari.close()}
