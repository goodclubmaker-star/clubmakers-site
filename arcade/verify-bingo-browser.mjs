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
 await tv.locator("[data-na-guide]").first().waitFor();assert.match(await tv.locator("[data-na-guide]").first().innerText(),/차례/);
 for(const p of phones){await p.locator("[data-na-guide]").waitFor();assert.match(await p.locator("[data-na-guide]").innerText(),/승리 조건/);}
 for(const p of phones)await p.getByRole("button",{name:"준비 완료",exact:true}).tap();
 await tv.waitForFunction(()=>document.querySelectorAll(".opl-badge-ready").length===2);
 await tv.locator('[data-action="start-round"]').click();
 const grid=p=>p.getByRole("button",{name:/미추첨|표시 완료|무료 칸/});
 for(const p of phones){await p.getByRole("button",{name:"무료 칸",exact:true}).waitFor({timeout:25000});assert.equal(await grid(p).count(),25);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2))}
 const cards=await Promise.all(phones.map(p=>grid(p).evaluateAll(nodes=>nodes.map(n=>n.getAttribute("aria-label").split(" ")[0]))));
 assert.notDeepEqual(cards[0],cards[1]);
 const remote=await hc.newPage();await remote.setViewportSize({width:390,height:844});
 remote.on("pageerror",e=>errors.push(e.message));await remote.goto(base+"/host?room="+code+"&remote=1");
 await remote.waitForFunction(()=>document.querySelector(".na-remote-status")?.textContent?.includes("연결됨"),null,{timeout:15000});
 assert.equal(await tv.locator("#na-remote > details").getAttribute("open"),null);
 await remote.locator(".na-tv-preferences > summary").click();
 await remote.locator('[data-tv-pref="music"]').evaluate(el=>{el.value="35";el.dispatchEvent(new Event("change",{bubbles:true}))});
 await tv.waitForFunction(()=>document.querySelector("[data-na-unified-settings] input[type=range]")?.value==="35");
 await remote.locator(".na-tv-preferences > summary").click();
 let ended=false;
 for(let count=0;count<25;count++){
  const active=phones[count%2],other=phones[(count+1)%2];
  await active.waitForFunction(()=>[...document.querySelectorAll("button[aria-label]")].some(b=>b.getAttribute("aria-label")?.includes("미추첨")&&!b.disabled));
  assert.equal(await grid(other).count(),25);
  await other.waitForFunction(()=>[...document.querySelectorAll("button[aria-label]")].filter(b=>b.getAttribute("aria-label")?.includes("미추첨")).every(b=>b.disabled));
  const button=active.getByRole("button",{name:/미추첨/}).first(),n=(await button.getAttribute("aria-label")).split(" ")[0];
  await button.tap();
  await tv.waitForFunction(i=>Number(document.querySelector("[data-arcade-bingo]")?.dataset.drawCount)===i,count+1);
  assert.equal(await tv.locator('[data-bingo-number="'+n+'"]').getAttribute("data-called"),"true");
  if(await tv.locator("#na-round-result").isVisible()){ended=true;break}
  if(await tv.locator("[data-arcade-bingo]").getAttribute("data-phase")!=="playing"){ended=true;break}
 }
 assert.ok(ended,"round ends after players choose their numbers");
 await tv.locator("#na-round-result").waitFor({timeout:12000});
 assert.match(await tv.locator("#na-round-result .na-result-name").innerText(),/QA-/);
 await remote.locator("#na-remote > details > summary").click();
 assert.equal(await remote.locator("#na-remote > details").getAttribute("open"),null);
 await remote.locator('#na-round-result [data-op="next-round"]').waitFor({timeout:12000});
 assert.equal(await tv.locator("#na-round-result .na-result-next").innerText(),"다음 라운드 시작 ▶");
 const rect=await tv.locator("#na-round-result .na-result-next").boundingBox();assert.ok(rect&&rect.height>=60&&rect.width>=400);
 assert.ok(await remote.locator('#na-round-result [data-op="next-round"]').isVisible());
 assert.equal(await tv.locator("[data-bingo-number]").count(),75);
 assert.equal(await tv.locator("[data-bingo-player]").count(),2);
 for(const [i,p] of phones.entries())await p.screenshot({path:dir+"/bingo-phone-"+i+".png"});
 await tv.screenshot({path:dir+"/bingo-tv.png"});
 await remote.screenshot({path:dir+"/bingo-admin-phone.png"});
 await remote.locator('[data-op="next-round"]').click();
 await tv.waitForFunction(()=>Number(document.querySelector("[data-arcade-bingo]")?.dataset.drawCount)===0,null,{timeout:20000});
 assert.equal((await tv.locator(".opl-room-code").first().count())>0?(await tv.locator(".opl-room-code").first().textContent())?.trim():code,code);
 assert.deepEqual(errors,[]);
 console.log("PASS bingo real TV and two different browser phone boards, 75-number display, alternating phone-driven picks, phone width");
}finally{await desktop.close();await safari.close()}
