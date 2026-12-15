// Chromium software-WebGL smoke of the original fruit renderer and actual controller page.
import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
import {mkdir} from "node:fs/promises";
const base="http://127.0.0.1:3000",artifacts=process.env.QA_ARTIFACTS??"./qa-artifacts";
await mkdir(artifacts,{recursive:true});
const desktop=await chromium.launch({headless:true,args:["--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"]});
const mobile=await webkit.launch({headless:true});
const errors=[];
try{
 const hostContext=await desktop.newContext({viewport:{width:1280,height:720}});
 const login=await hostContext.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});assert.equal(login.status(),303);
 const host=await hostContext.newPage();host.on("pageerror",e=>errors.push(e.message));
 await host.goto(base+"/fruit/games/fruit-ninja/index.html");
 await host.waitForFunction(()=>!!window.__openwii?.renderer&&!!document.querySelector("#fruit-join")?.getAttribute("href"),null,{timeout:30000});
 assert.equal(await host.evaluate(()=>window.__openwii.game.state.phase),"idle");
 await host.locator("#fruit-qr").waitFor({state:"visible"});
 const url=await host.locator("#fruit-join").getAttribute("href");
 const phone=await mobile.newPage({viewport:{width:390,height:844}});phone.on("pageerror",e=>errors.push(e.message));
 await phone.goto(url);await host.waitForFunction(()=>window.__openwii.link.controllers===1,null,{timeout:15000});
 await host.screenshot({path:artifacts+"/fruit-lobby-qr.png"});
 await host.locator("#fruit-start").click();await host.waitForFunction(()=>window.__openwii.game.state.phase==="playing",null,{timeout:15000});
 await host.waitForFunction(()=>window.__openwii.game.fruits.length>0,null,{timeout:15000});
 await host.screenshot({path:artifacts+"/fruit-original-three-scene.png"});
 await phone.close();
 await host.waitForFunction(()=>document.querySelector("#fruit-clock")?.textContent==="중단",null,{timeout:10000});
 assert.equal(await host.evaluate(()=>window.__openwii.game.state.phase),"over");
 assert.deepEqual(errors,[]);
 console.log("PASS original Three.js fruit renderer, private QR, actual WebKit controller page, host countdown, fruit spawn and disconnect stop; physical IMU not exercised");
}finally{await mobile.close();await desktop.close()}
