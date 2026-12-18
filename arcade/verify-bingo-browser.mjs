import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
import {mkdir} from "node:fs/promises";
const base="http://127.0.0.1:3000",dir=process.env.QA_ARTIFACTS??"./qa-artifacts";
await mkdir(dir,{recursive:true});
const desktop=await chromium.launch(),safari=await webkit.launch();
const errors=[],phones=[];
try{
 const hc=await desktop.newContext({viewport:{width:1920,height:1080}});
 const login=await hc.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});assert.equal(login.status(),303);
 const tv=await hc.newPage();tv.on("pageerror",e=>errors.push(e.message));
 await tv.goto(base+"/");await tv.locator(".hosted-create").click();
 await tv.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.querySelector(".opl-room-code")?.textContent?.trim()??""),null,{timeout:20000});
 const code=(await tv.locator(".opl-room-code").innerText()).trim();
 for(const [engine,name,width,height] of [[desktop,"QA-Chromium",360,800],[safari,"QA-WebKit",390,844]]){
  const ctx=await engine.newContext({viewport:{width,height},hasTouch:true,locale:"ko-KR"});
  const page=await ctx.newPage();page.on("pageerror",e=>errors.push(e.message));phones.push(page);
  await page.goto(base+"/controller/#join?room="+code+"&lang=en");await page.locator("form input").nth(0).fill(code);await page.locator("form input").nth(1).fill(name);await page.locator('form button[type="submit"]').click();
  await tv.locator(".opl-player-name").filter({hasText:name}).waitFor();
 }
 await tv.locator('[data-na-filter="행운"]').click();
 await tv.locator('[data-game-id="nangman-bingo"]').click();
 for(const p of phones)await p.getByRole("button",{name:"준비 완료",exact:true}).tap();
 await tv.waitForFunction(()=>document.querySelectorAll(".opl-badge-ready").length===2);
 await tv.locator('[data-action="start-round"]').click();
 const grid=p=>p.getByRole("button",{name:/미추첨|표시 완료|무료 칸/});
 for(const p of phones){await p.getByRole("button",{name:"무료 칸",exact:true}).waitFor({timeout:25000});assert.equal(await grid(p).count(),25);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))}
 const cards=await Promise.all(phones.map(p=>grid(p).evaluateAll(nodes=>nodes.map(n=>n.getAttribute("aria-label").split(" ")[0]))));
 assert.notDeepEqual(cards[0],cards[1]);
 await tv.waitForFunction(()=>Number(document.querySelector("[data-arcade-bingo]")?.dataset.drawCount)>=3,null,{timeout:35000});
 assert.equal(await tv.locator("[data-bingo-number]").count(),75);
 assert.equal(await tv.locator("[data-bingo-player]").count(),2);
 for(const [i,p] of phones.entries())await p.screenshot({path:dir+"/bingo-phone-"+i+".png"});
 await tv.screenshot({path:dir+"/bingo-tv.png"});
 assert.deepEqual(errors,[]);
 console.log("PASS bingo real TV and two different browser phone boards, 75-number display, auto draws, phone width");
}finally{await desktop.close();await safari.close()}
