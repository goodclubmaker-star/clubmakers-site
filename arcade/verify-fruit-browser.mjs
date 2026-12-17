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
 const duration=host.locator("#fruit-duration");
 assert.equal(await duration.inputValue(),"60");
 assert.deepEqual(await duration.locator("option").evaluateAll(nodes=>nodes.map(n=>n.value)),["30","60","90"]);
 await duration.selectOption("90");assert.equal(await host.locator("#fruit-start").textContent(),"90초 경기 시작");
 await duration.selectOption("30");assert.equal(await host.locator("#fruit-start").textContent(),"30초 경기 시작");
 await host.screenshot({path:artifacts+"/fruit-lobby-qr.png"});
 // Reuse real engine geometry over repeated bombs and cut halves instead of allocating per spawn.
 const resources=await host.evaluate(()=>{
  const {game,meshes,syncScene,pruneMeshes}=window.__openwii;
  const bombGeo=new Set(),bombMat=new Set(),halfGeo=new Set();
  for(let i=0;i<24;i++){
   const now=performance.now();game.spawn(true,now);syncScene(now);
   meshes.get(game.fruits.at(-1).id).traverse(o=>{if(o.geometry)bombGeo.add(o.geometry);if(o.material)bombMat.add(o.material)});
   game.fruits.length=0;pruneMeshes();
   game.spawn(false,now);game.slice(game.fruits.at(-1),0,now);game.fruits.length=0;syncScene(now);
   for(const half of game.halves)meshes.get(half.id).traverse(o=>{if(o.geometry)halfGeo.add(o.geometry)});
   game.halves.length=0;game.particles.length=0;pruneMeshes();
  }
  return {bombGeo:bombGeo.size,bombMat:bombMat.size,halfGeo:halfGeo.size,leftover:meshes.size};
 });
 assert.deepEqual(resources,{bombGeo:3,bombMat:3,halfGeo:2,leftover:0});
 console.log("PASS 24 bomb and cut-fruit cycles share geometry/materials and remove transient meshes");
 await host.evaluate(()=>window.__openwii.renderer.setPixelRatio(.5));
 await host.locator("#fruit-start").click();await host.waitForFunction(()=>window.__openwii.game.state.phase==="playing",null,{timeout:15000});
 assert.equal(await host.evaluate(()=>window.__openwii.renderer.getPixelRatio()),await host.evaluate(()=>Math.min(devicePixelRatio||1,2)));
 assert.equal(await host.locator("#game").getAttribute("data-na-graphics-reset"),"1");
 console.log("PASS fruit original render scale restored on actual round start");
 await host.waitForFunction(()=>{const s=document.querySelector("#fruit-clock")?.textContent??"";return /^\d+초$/.test(s)},null,{timeout:5000});
 // Inspect the actual monotonic deadline, not the time lost to headless GPU scheduling.
 const timing=await host.locator("#fruit-clock").evaluate(n=>({duration:Number(n.dataset.durationMs),start:Number(n.dataset.startedAtMs),deadline:Number(n.dataset.deadlineMs),now:performance.now(),remaining:Number(n.textContent.replace("초",""))}));
 assert.equal(timing.duration,30000);assert.equal(timing.deadline-timing.start,30000);
 assert.ok(timing.start<=timing.now&&timing.now<timing.deadline,JSON.stringify(timing));
 assert.ok(timing.remaining>=Math.max(0,Math.ceil((timing.deadline-timing.now)/1000))&&timing.remaining<=30,JSON.stringify(timing));
 console.log("PASS actual 30-second monotonic deadline; observed remaining",timing.remaining);
 assert.equal(await duration.isDisabled(),true);
 // Real phone page touch input must reach the correct original engine slot.
 await phone.locator("#fruit-touch-toggle").click();
 const pad=phone.locator("#fruit-touch-pad");await pad.waitFor();
 const rect=await pad.boundingBox();assert.ok(rect);
 await phone.mouse.move(rect.x+rect.width*.2,rect.y+rect.height*.4);await phone.mouse.down();
 await phone.mouse.move(rect.x+rect.width*.75,rect.y+rect.height*.6,{steps:8});
 await host.waitForFunction(()=>{const p=window.__openwii.inputs.get(0)?.pointer;return p?.live&&p.pos.x>.65&&p.pos.y>.5},null,{timeout:10000});
 await phone.mouse.up();
 await host.waitForFunction(()=>!window.__openwii.inputs.get(0)?.pointer.live,null,{timeout:5000});
 console.log("PASS actual WebKit touch drag moves original fruit blade and release stops it");
 await host.waitForFunction(()=>window.__openwii.game.fruits.length>0,null,{timeout:15000});
 await host.screenshot({path:artifacts+"/fruit-original-three-scene.png"});
 await phone.close();
 await host.waitForFunction(()=>document.querySelector("#fruit-clock")?.textContent==="중단",null,{timeout:10000});
 assert.equal(await host.evaluate(()=>window.__openwii.game.state.phase),"over");
 assert.equal(await duration.isDisabled(),false);assert.equal(await duration.inputValue(),"30");
 assert.deepEqual(errors,[]);
 console.log("PASS original Three.js fruit renderer, private QR, actual WebKit controller page, host countdown, fruit spawn and disconnect stop; physical IMU not exercised");
}finally{await mobile.close();await desktop.close()}
