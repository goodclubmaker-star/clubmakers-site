import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
import {mkdir} from "node:fs/promises";
const base="http://127.0.0.1:3000",dir=process.env.QA_ARTIFACTS??"./qa-artifacts";
await mkdir(dir,{recursive:true});
const desktop=await chromium.launch(),safari=await webkit.launch(),errors=[];
const pages=[];
const observe=(page,label)=>{pages.push({page,label});page.on("pageerror",e=>errors.push(label+": "+e.message));return page};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function scenario(id){
 const hc=await desktop.newContext({viewport:{width:1920,height:1080}});
 const login=await hc.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});assert.equal(login.status(),303);
 const host=observe(await hc.newPage(),id+"-tv");
 await host.goto(base+"/");await host.locator(".hosted-create").click();
 await host.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.querySelector(".opl-room-code")?.textContent?.trim()??""),null,{timeout:20000});
 const code=(await host.locator(".opl-room-code").innerText()).trim();
 const phones=[];
 for(const [engine,label,width,height] of [[desktop,"chromium",360,800],[safari,"webkit",390,844]]){
  const ctx=await engine.newContext({viewport:{width,height},hasTouch:true,locale:"ko-KR"});
  const page=observe(await ctx.newPage(),id+"-"+label);
  await page.goto(base+"/controller/#join?room="+code+"&lang=en");
  await page.locator("form input").nth(0).fill(code);
  await page.locator("form input").nth(1).fill("QA-"+label);
  await page.locator('form button[type="submit"]').click();
  await host.locator(".opl-player-name").filter({hasText:"QA-"+label}).waitFor();
  phones.push(page);
 }
 await host.locator('[data-game-id="'+id+'"]').click();
 for(const page of phones)await page.getByRole("button",{name:"준비 완료",exact:true}).tap();
 await host.waitForFunction(()=>document.querySelectorAll(".opl-badge-ready").length===2);
 await host.locator('[data-action="start-round"]').click();
 const signal=(page,tone)=>page.locator('button[data-signal="'+tone+'"]');
 if(id==="nangman-reaction"){
  await signal(phones[0],"stop").tap({timeout:20000});
  await phones[0].getByRole("button",{name:"너무 빨랐어요",exact:true}).waitFor();
  assert.ok(await phones[0].getByRole("button",{name:"너무 빨랐어요",exact:true}).isDisabled());
  await signal(phones[1],"go").tap({timeout:10000});
 }else{
  await host.locator("[data-timing-phase=ready]").waitFor({timeout:20000});
  await signal(phones[0],"go").waitFor({timeout:20000});
  assert.match(await signal(phones[0],"go").innerText(),/START/);
  await host.locator("[data-timing-phase=playing]").waitFor();
  await Promise.all(phones.map(page=>signal(page,"go").waitFor()));
  await sleep(10000);
  await Promise.all(phones.map(page=>signal(page,"go").tap()));
 }
 await phones[1].getByRole("button",{name:"기록 완료",exact:true}).waitFor();
 assert.ok(await phones[1].getByRole("button",{name:"기록 완료",exact:true}).isDisabled());
 for(const [i,page] of phones.entries()){
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));
  await page.screenshot({path:dir+"/"+id+"-phone-"+i+".png"});
 }
 await host.screenshot({path:dir+"/"+id+"-tv.png"});
 console.log("PASS real mobile browser timing controls",id);
 await hc.close();
 for(const page of phones)await page.context().close();
}
try{await scenario("nangman-reaction");await scenario("nangman-ten");assert.deepEqual(errors,[])}
catch(e){for(const {page,label} of pages)if(!page.isClosed())await page.screenshot({path:dir+"/failure-"+label+".png",fullPage:true}).catch(()=>{});throw e}
finally{await desktop.close();await safari.close()}
