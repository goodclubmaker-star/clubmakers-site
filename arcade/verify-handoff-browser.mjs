// Existing lobby, two actual phone browsers, three isolated engines. No fresh QR.
import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
const base="http://127.0.0.1:3000",errors=[];
const desktop=await chromium.launch({args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]}),mobile=await webkit.launch();
try{
 const ctx=await desktop.newContext({viewport:{width:1280,height:720}});
 const login=await ctx.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});assert.equal(login.status(),303);
 const host=await ctx.newPage();host.on("pageerror",e=>errors.push("host "+e.message));
 await host.goto(base+"/");await host.locator(".hosted-create").click();await host.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.querySelector(".opl-room-code")?.textContent?.trim()??""),null,{timeout:20000});
 const code=(await host.locator(".opl-room-code").innerText()).trim();assert.match(code,/^[A-Z0-9]{4}$/);
 const phones=[];
 for(const [i,engine] of [desktop,mobile].entries()){
  const pc=await engine.newContext({viewport:{width:390,height:844},hasTouch:true});
  const p=await pc.newPage();p.on("pageerror",e=>errors.push("phone "+e.message));await p.goto(base+"/controller/#join?room="+code+"&lang=en");
  await p.locator("form input").nth(0).fill(code);await p.locator("form input").nth(1).fill("Invite QA "+i);await p.locator('form button[type="submit"]').click();
  await host.locator(".opl-player-name").filter({hasText:"Invite QA "+i}).waitFor();
  phones.push(p);
 }
 const identity=p=>p.evaluate(code=>JSON.parse(localStorage.getItem("open-party-lab.reconnect-session:"+code)).playerId,code);
 const ids=await Promise.all(phones.map(identity));
 for(const game of ["boxing","fruit","derby"]){
  const opening=ctx.waitForEvent("page");await host.locator('[data-na-special="'+game+'"] [data-na-direct]').click();const tv=await opening;
  tv.on("pageerror",e=>errors.push(game+" "+e.message));
  await tv.waitForLoadState("domcontentloaded");assert.equal(new URL(tv.url()).searchParams.get("practiceParent"),code);
  for(const p of phones){await p.locator("[data-na-join-external]").waitFor({timeout:30000});await p.locator("[data-na-invitation]").filter({hasText:"QR 재촬영 없이"}).waitFor();await p.locator("[data-na-join-external]").click();await p.locator("#na-return-lobby").waitFor({timeout:30000});assert.equal(new URL(p.url()).searchParams.get("parent"),code)}
  if(game==="boxing"){await tv.locator("#box-start").waitFor();await tv.waitForFunction(()=>!document.querySelector("#box-start").disabled);assert.match(await tv.locator("#box-status").innerText(),/참가 완료/);await tv.locator("#box-start").click();await tv.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.phase==="round");await phones[0].locator('[data-key="KeyJ"]').tap();await tv.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.lastPunch0==="jab",null,{timeout:15000}).catch(async()=>{await tv.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.lastPunch1==="jab",null,{timeout:5000})})}
  if(game==="fruit"){await tv.waitForFunction(()=>window.__openwii?.link?.controllers===2,null,{timeout:30000});await tv.waitForFunction(()=>!document.querySelector("#fruit-start").disabled);await tv.locator("#fruit-duration").selectOption("30");await tv.locator("#fruit-start").click();await tv.waitForFunction(()=>window.__openwii?.game?.state?.phase==="playing",null,{timeout:15000})}
  if(game==="derby"){for(const p of phones)await p.locator(".join-btn").first().click();await tv.waitForFunction(()=>Array.from(document.querySelectorAll(".seat .nm")).some(x=>x.textContent==="Invite QA 0")&&Array.from(document.querySelectorAll(".seat .nm")).some(x=>x.textContent==="Invite QA 1"),null,{timeout:30000})}
  await tv.close();for(const p of phones){await p.locator("#na-return-lobby").click();await p.waitForURL(/controller\/#join/);await p.locator("form input").first().waitFor({state:"hidden",timeout:15000})}
  assert.deepEqual(await Promise.all(phones.map(identity)),ids);
  for(const p of phones)assert.ok(await p.evaluate(code=>!!JSON.parse(localStorage.getItem("open-party-lab.reconnect-session:"+code)).reconnectToken,code));
  await host.waitForFunction(()=>document.querySelectorAll(".opl-player-name").length===2);
  assert.equal((await host.locator(".opl-room-code").innerText()).trim(),code);
  console.log("PASS original participants enter "+game+" via in-lobby button and return with identical identities");
 }
 assert.deepEqual(errors,[]);
}finally{await mobile.close();await desktop.close()}
