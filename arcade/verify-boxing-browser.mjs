import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
const base="http://127.0.0.1:3000";
const desktop=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const mobile=await webkit.launch({headless:true});
try{
 const ctx=await desktop.newContext({viewport:{width:1280,height:720}});
 const res=await ctx.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});assert.equal(res.status(),303);
 const host=await ctx.newPage(),errors=[];host.on("pageerror",e=>errors.push(e.message));
 await host.goto(base+"/boxing/index.html");await host.locator("#box-join").waitFor({state:"visible",timeout:30000});
 await host.locator("canvas").waitFor({state:"visible"});
 assert.equal(await host.locator("#box-duration").inputValue(),"60");assert.equal(await host.locator("#box-rounds").inputValue(),"3");
 await host.locator("#box-duration").selectOption("30");await host.locator("#box-rounds").selectOption("1");
 const phone=await mobile.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});phone.on("pageerror",e=>errors.push(e.message));
 await phone.goto(await host.locator("#box-join").getAttribute("href"));
 await host.locator("#box-start").click();
 await phone.waitForFunction(()=>!document.querySelector('[data-key="KeyJ"]').disabled);
 await host.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.phase==="round");
 assert.equal(await host.locator("#box-status + details").getAttribute("open"),null);
 assert.equal(await host.locator("#box-duration").isDisabled(),true);assert.equal(await host.locator("#box-rounds").isDisabled(),true);
 const gfx=host.locator('canvas[data-na-graphics-game="boxing"]');
 await gfx.waitFor({timeout:10000});
 assert.equal(await gfx.getAttribute("data-na-graphics-reset"),"1");
 assert.equal(Number(await gfx.getAttribute("data-na-render-scale")),await host.evaluate(()=>Math.min(devicePixelRatio||1,1.75)));
 console.log("PASS boxing original render scale restored exactly once before first round");
 const clock=await host.locator("#box-status").evaluate(n=>Number(n.parentElement.dataset.clockMs));assert.ok(clock>25000&&clock<=30000);
 await phone.locator('[data-key="KeyJ"]').tap();
 await host.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.lastPunch==="jab",{},{timeout:10000});
 // Verify a held defense enters the original input stream and pointer release clears it.
 const guard=await phone.locator('[data-key="Space"]').boundingBox();assert.ok(guard);
 await phone.mouse.move(guard.x+guard.width/2,guard.y+guard.height/2);await phone.mouse.down();
 await host.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.guard==="true");
 await phone.mouse.up();
 await host.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.guard==="false");
 await phone.close();
 await host.waitForFunction(()=>document.querySelector("#box-status").textContent.includes("중단"));
 assert.deepEqual(errors,[]);
 console.log("PASS original 3D boxing renderer, phone touch page, start and disconnect abort; no physical motion test");
 await host.goto(base+"/boxing/index.html?mode=versus");
 await host.locator("#box-join").waitFor({state:"visible",timeout:30000});
 await host.locator("#box-duration").selectOption("45");await host.locator("#box-rounds").selectOption("2");
 const duelURL=await host.locator("#box-join").getAttribute("href");
 const red=await mobile.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 const blue=await mobile.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 red.on("pageerror",e=>errors.push(e.message));blue.on("pageerror",e=>errors.push(e.message));
 // Simulate granted permission and inject sensor samples, not real IMU hardware.
 await red.addInitScript(()=>{Object.defineProperty(window,"DeviceMotionEvent",{configurable:true,value:class extends Event{static async requestPermission(){return "granted"}}})});
 await red.goto(duelURL);await red.waitForFunction(()=>document.querySelector("h1")?.textContent.includes("빨강"));
 assert.equal(await host.locator("#box-start").isDisabled(),true);
 await blue.goto(duelURL);await blue.waitForFunction(()=>document.querySelector("h1")?.textContent.includes("파랑"));
 await host.locator("#box-start").click();
 await host.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.phase==="round");
 const duelClock=await host.locator("#box-status").evaluate(n=>Number(n.parentElement.dataset.clockMs));assert.ok(duelClock>40000&&duelClock<=45000);
 await red.locator('[data-key="KeyJ"]').tap();await blue.locator('[data-key="KeyK"]').tap();
 await host.waitForFunction(()=>{const d=document.querySelector("#box-status")?.parentElement?.dataset;return d?.lastPunch0==="jab"&&d?.lastPunch1==="cross"},null,{timeout:15000});
 await red.locator("#motion-enable").tap();
 await red.waitForFunction(()=>document.querySelector("#motion-enable")?.textContent==="센서 끄기");
 await red.locator("#motion-punch").selectOption("KeyU");
 const sample=async(x,n)=>red.evaluate(async({x,n})=>{
  for(let i=0;i<n;i++){
   const e=new Event("devicemotion");Object.defineProperty(e,"acceleration",{value:{x,y:0,z:0}});window.dispatchEvent(e);
   await new Promise(r=>setTimeout(r,25));
  }
 },{x,n});
 await sample(0,20);
 await red.locator("#motion-arm").tap();
 await sample(4,3);
 await host.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.lastPunch0==="leftHook",null,{timeout:10000});
 const count=await host.evaluate(()=>document.querySelector("#box-status").parentElement.dataset.punchCount0);
 await sample(4,6);
 assert.equal(await host.evaluate(()=>document.querySelector("#box-status").parentElement.dataset.punchCount0),count);
 console.log("PASS simulated accelerometer permission, calibration, chosen hook and one-shot original-engine delivery");
 await blue.close();await host.waitForFunction(()=>document.querySelector("#box-status").textContent.includes("중단"));
 await red.close();assert.deepEqual(errors,[]);
 console.log("PASS original Match engine accepts red jab and blue cross independently; disconnected player stops versus trial");
}finally{await mobile.close();await desktop.close()}
