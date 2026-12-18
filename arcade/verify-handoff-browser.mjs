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
  const count=ctx.pages().length;
  await host.locator('[data-na-special="'+game+'"] [data-na-direct]').click();const tv=host;
  await tv.waitForURL(u=>u.searchParams.get("practiceParent")===code,{timeout:20000});
  assert.equal(ctx.pages().length,count);assert.notEqual(new URL(tv.url()).pathname,"/nangman-admin");
  const qr=game==="boxing"?"#box-qr":game==="fruit"?"#fruit-qr":".join .qr";
  if(game==="derby")await tv.locator(".join .qr").first().waitFor({state:"attached",timeout:20000});
  else await tv.locator(qr).waitFor({state:"attached",timeout:20000});
  assert.equal(await tv.locator(qr).first().isVisible(),false,game+" must not display a second QR for existing participants");
  for(const p of phones){await p.locator("[data-na-join-external]").waitFor({timeout:30000});await p.locator("[data-na-invitation]").filter({hasText:"QR 재촬영 없이"}).waitFor();await p.locator("[data-na-join-external]").click();await p.locator("#na-return-lobby").waitFor({timeout:30000});assert.equal(new URL(p.url()).searchParams.get("parent"),code)}
  if(game==="boxing"){await tv.locator("#box-start").waitFor();await tv.waitForFunction(()=>!document.querySelector("#box-start").disabled);assert.match(await tv.locator("#box-status").innerText(),/참가 완료/);await tv.locator("#box-start").click();await tv.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.phase==="round");await phones[0].locator('[data-key="KeyJ"]').tap();await tv.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.lastPunch0==="jab",null,{timeout:15000}).catch(async()=>{await tv.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.lastPunch1==="jab",null,{timeout:5000})})}
  if(game==="fruit"){await tv.waitForFunction(()=>window.__openwii?.link?.controllers===2,null,{timeout:30000});await tv.waitForFunction(()=>!document.querySelector("#fruit-start").disabled);await tv.locator("#fruit-duration").selectOption("30");await tv.locator("#fruit-start").click();await tv.waitForFunction(()=>window.__openwii?.game?.state?.phase==="playing",null,{timeout:15000})}
  if(game==="derby"){for(const p of phones)await p.locator(".join-btn").first().click();await tv.waitForFunction(()=>Array.from(document.querySelectorAll(".seat .nm")).some(x=>x.textContent==="Invite QA 0")&&Array.from(document.querySelectorAll(".seat .nm")).some(x=>x.textContent==="Invite QA 1"),null,{timeout:30000})}
  assert.equal(await tv.locator(qr).first().isVisible(),false,game+" must keep the second QR hidden after pairing");
  const back=game==="boxing"?"#box-menu":game==="fruit"?"#fruit-menu":"#nangman-derby-menu";
  await tv.locator(back).click();await tv.waitForURL(u=>u.pathname==="/host"&&u.searchParams.get("room")===code);
  await host.locator('[data-na-special="'+game+'"]').waitFor({timeout:20000});
  for(const p of phones){await p.locator("#na-return-lobby").click();await p.waitForURL(/controller\/#join/);await p.locator("form input").first().waitFor({state:"hidden",timeout:15000})}
  assert.deepEqual(await Promise.all(phones.map(identity)),ids);
  for(const p of phones)assert.ok(await p.evaluate(code=>!!JSON.parse(localStorage.getItem("open-party-lab.reconnect-session:"+code)).reconnectToken,code));
  await host.waitForFunction(()=>document.querySelectorAll(".opl-player-name").length===2);
  assert.equal((await host.locator(".opl-room-code").innerText()).trim(),code);
  console.log("PASS original participants enter "+game+" via in-lobby button and return with identical identities");
 }
 // Verify four native tournament games with two original participants and one waiting spectator.
 const thirdContext=await desktop.newContext({viewport:{width:390,height:844},hasTouch:true});
 const third=await thirdContext.newPage();third.on("pageerror",e=>errors.push("third "+e.message));
 await third.goto(base+"/controller/#join?room="+code+"&lang=en");
 await third.locator("form input").nth(0).fill(code);await third.locator("form input").nth(1).fill("Invite QA waiting");await third.locator('form button[type="submit"]').click();
 await host.locator(".opl-player-name").filter({hasText:"Invite QA waiting"}).waitFor();
 const endpoint=base+"/nangman-tournament/"+code,headers={origin:base,"content-type":"application/json"};
 async function post(data){const r=await ctx.request.post(endpoint,{headers,data});assert.equal(r.status(),200,await r.text());return r.json()}
 const names=phones.map((_,i)=>"Invite QA "+i);
 for(const [game,title] of [["air-hockey","3D 에어하키"],["drift-racer","3D 드리프트 레이서"],["flatterfluff","움직이는 표적 맞히기"],["chaos-kommando","지형 파괴 대전"]]){
  const tournament=(await post({action:"create",revision:0,game:title,size:2,players:ids.map((id,i)=>({id,name:names[i]}))})).tournament;
  const match=tournament.stages[0].matches[0];
  const params=new URLSearchParams({small:game,parent:code,revision:String(tournament.revision),match:match.id,instance:tournament.instance});
  const tv=host;await tv.goto(base+"/?"+params);
  await tv.locator(".hosted-create").click();
  await tv.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.querySelector(".opl-room-code")?.textContent?.trim()??""),null,{timeout:20000});
  const heat=(await tv.locator(".opl-room-code").innerText()).trim();assert.notEqual(heat,code);
  const tabs=[];
  for(const p of phones){
   await p.locator("[data-na-join-external]").waitFor({timeout:20000});
   const url=new URL(await p.locator("[data-na-join-external]").getAttribute("href"));
   assert.equal(url.searchParams.get("heatParent"),code);
   const opening=p.context().waitForEvent("page");await p.locator("[data-na-join-external]").click();const tab=await opening;
   tab.on("pageerror",e=>errors.push(game+" controller "+e.message));
   await tab.locator("[data-na-native-join]").click({timeout:20000});tabs.push(tab);
  }
  await tv.waitForFunction(()=>document.querySelectorAll(".opl-player-name").length===2);
  // Drift renders the selected vehicle inside its name element. Check exact names
  // against the authenticated heat session, and verify each visible row starts with its name.
  const heatSessions=await Promise.all(tabs.map(tab=>tab.evaluate(code=>JSON.parse(localStorage.getItem("open-party-lab.reconnect-session:"+code)),heat)));
  assert.deepEqual(heatSessions.map(s=>s.playerName).sort(),[...names].sort());
  assert.equal(new Set(heatSessions.map(s=>s.playerId)).size,2);
  const labels=await tv.locator(".opl-player-name").allTextContents();
  for(const name of names)assert.equal(labels.filter(label=>label.startsWith(name)).length,1);
  assert.equal(heatSessions.every(s=>s.roomCode===heat),true);
  assert.equal(await third.locator("[data-na-join-external]").count(),0,"waiting player cannot see heat invitation");
  if(game==="air-hockey"||game==="drift-racer"){
   for(const tab of tabs)await tab.getByRole("button",{name:"준비 완료",exact:true}).click({timeout:15000});
   await tv.waitForFunction(()=>document.querySelectorAll(".opl-badge-ready").length===2);
   await tv.locator('[data-action="start-round"]').click({timeout:15000});
   const gfx=tv.locator('canvas[data-na-graphics-game="'+game+'"]');
   await gfx.waitFor({state:"visible",timeout:30000});
   assert.ok(Number(await gfx.getAttribute("data-na-graphics-reset"))>=1);
   assert.equal(Number(await gfx.getAttribute("data-na-render-scale")),await tv.evaluate(cap=>Math.min(devicePixelRatio||1,cap),game==="air-hockey"?1.5:2));
   console.log("PASS "+game+" real renderer restores baseline on native round start");
   tv.once("dialog",d=>d.accept());
  }
  for(const tab of tabs)await tab.close();
  await tv.locator("#na-stay-menu").click();
  await host.waitForURL(u=>u.pathname==="/host"&&u.searchParams.get("room")===code);
  await host.locator('[data-na-special="fruit"]').waitFor({timeout:20000});
  assert.equal(await host.locator(".opl-player-name").count(),3);
  await post({action:"reset",revision:tournament.revision});
  for(const p of phones)await p.locator("[data-na-join-external]").waitFor({state:"hidden",timeout:15000});
  assert.deepEqual(await Promise.all(phones.map(identity)),ids);
  assert.equal((await host.locator(".opl-room-code").innerText()).trim(),code);
  console.log("PASS native "+game+" invitation, two real browser controllers, waiting player excluded, same parent room");
 }
 await thirdContext.close();
 assert.deepEqual(errors,[]);
}finally{await mobile.close();await desktop.close()}
