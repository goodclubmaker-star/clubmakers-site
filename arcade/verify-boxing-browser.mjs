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
 const phone=await mobile.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});phone.on("pageerror",e=>errors.push(e.message));
 await phone.goto(await host.locator("#box-join").getAttribute("href"));
 await host.locator("#box-start").click();
 await phone.waitForFunction(()=>!document.querySelector('[data-key="KeyJ"]').disabled);
 await host.waitForFunction(()=>document.querySelector("#box-status")?.parentElement?.dataset.phase==="round");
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
}finally{await mobile.close();await desktop.close()}
