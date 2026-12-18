// Real browser smoke, not a claim of 15 physical devices or all gameplay UI coverage.
import assert from "node:assert/strict";
import {chromium,webkit} from "playwright";
import {mkdir,readFile} from "node:fs/promises";
const base="http://127.0.0.1:3000";
const artifacts=process.env.QA_ARTIFACTS??"./qa-artifacts";
await mkdir(artifacts,{recursive:true});
const desktop=await chromium.launch({headless:true});
const safari=await webkit.launch({headless:true});
const errors=[];
const pages=[];
async function loadedImage(page,selector){
 await page.waitForFunction(sel=>{const img=document.querySelector(sel);return img instanceof HTMLImageElement&&img.complete&&img.naturalWidth>0},selector,{timeout:15000});
}
async function progress(page,count){await page.waitForFunction(n=>Number(document.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow"))===n,count,{timeout:10000});}
function observe(page,label){pages.push({page,label});page.on("pageerror",e=>errors.push(label+": "+e.message));}
try{
 const hostContext=await desktop.newContext({viewport:{width:1920,height:1080},locale:"ko-KR"});
 const login=await hostContext.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});
 assert.equal(login.status(),303);
 const host=await hostContext.newPage();observe(host,"host");
 // P30: invalid existing room is a recoverable state, not infinite loading or automatic room creation.
 await host.goto(base+"/host?room=0000");
 const recovery=host.locator('#na-recovery[data-recovery="room-gone"]');
 await recovery.waitFor({timeout:20000});
 assert.match(await recovery.locator("[data-recovery-title]").innerText(),/기존 게임방이 없습니다/);
 await recovery.locator("[data-retry]").click();
 assert.equal(new URL(host.url()).searchParams.get("room"),"0000");
 await host.screenshot({path:artifacts+"/missing-room-recovery.png"});
 await recovery.locator("[data-new-room]").click();
 await host.locator(".hosted-create").click({timeout:15000});
 await host.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.querySelector(".opl-room-code")?.textContent?.trim()??""),null,{timeout:20000});
 const code=(await host.locator(".opl-room-code").innerText()).trim();
 assert.match(code,/^[A-Z0-9]{4}$/);
 await host.locator(".opl-tile").first().waitFor({timeout:15000});
 assert.equal(await host.locator(".opl-tile").count(),17);
 assert.equal(await host.locator(".opl-tile .na-game-art").count(),17);
 assert.equal(await host.locator(".opl-tile .na-tile-category").count(),17);
 assert.equal(await host.locator(".opl-tile .na-tile-input").count(),17);
 assert.equal(await host.locator(".opl-tile .na-game-art").evaluateAll(nodes=>new Set(nodes.map(n=>n.innerHTML)).size),17);
 assert.ok(await host.locator(".opl-tile .na-game-art").first().isVisible());

 for(const tile of await host.locator(".opl-tile").all()){
   const description=tile.locator(".na-tile-description");
   assert.ok(await description.isVisible());
   assert.ok((await description.innerText()).trim().length>0);
   const range=tile.locator(".na-player-range");
   assert.ok(await range.isVisible());
   assert.match((await range.innerText()).trim(),/^참여 (?:[1-9]\d*~)?15명$/);
 }
 assert.equal(await host.locator('[data-game-id="buzzwort"],[data-game-id="imposter"],[data-game-id="pantomime"],[data-game-id="nangman-memory"]').count(),0);
 await loadedImage(host,'.opl-brand img[src="/brand/logo.svg"]');
 await loadedImage(host,".opl-qr");
 await host.getByRole("button",{name:"참가 링크 복사",exact:true}).waitFor();
 await hostContext.grantPermissions(["clipboard-read","clipboard-write"]);
 await host.getByRole("button",{name:"참가 링크 복사",exact:true}).click();
 const copied=await host.evaluate(()=>navigator.clipboard.readText());
 assert.equal(new URL(copied).origin,base);
 assert.equal(new URLSearchParams(new URL(copied).hash.slice(6)).get("room"),code);
 await host.screenshot({path:artifacts+"/host-catalog.png"});
 // One operator drawer, one settings card, right side only.
 const drawer=host.locator("#na-remote.na-remote-dock");
 const drawerSummary=drawer.locator(":scope > details > summary");
 const settings=drawer.locator("[data-na-unified-settings]");
 assert.equal(await settings.count(),1);
 assert.equal(await settings.isVisible(),false);
 assert.equal(await drawer.evaluate(n=>getComputedStyle(n).right),"12px");
 await drawerSummary.click();
 await drawer.locator("[data-na-settings]").click();
 assert.ok(await settings.isVisible());
 assert.equal(await settings.locator('input[type="range"]').count(),2);
 assert.equal(await host.locator('input[type="range"]').count(),2);
 await host.screenshot({path:artifacts+"/unified-right-host-settings.png"});
 await drawer.locator("[data-na-settings]").click();
 assert.equal(await settings.isVisible(),false);
 await drawerSummary.click();
 console.log("PASS one right-side host drawer, shared audio and screen settings, no duplicate volume sliders");

 // P26: theme is opt-in, locally persistent and reduced-motion safe.
 const festiveButton=host.locator("button[data-na-christmas]");
 assert.equal(await festiveButton.getAttribute("aria-pressed"),"false");
 await festiveButton.click();
 assert.equal(await festiveButton.getAttribute("aria-pressed"),"true");
 assert.equal(await host.locator(".na-christmas-snow i").count(),24);
 assert.ok(await host.locator(".na-christmas-snow").isVisible());
 assert.equal(await host.evaluate(()=>localStorage.getItem("nangman.host.christmas")),"1");
 await host.screenshot({path:artifacts+"/christmas-lobby-tv.png"});
 await host.emulateMedia({reducedMotion:"reduce"});
 assert.equal(await host.locator(".na-christmas-snow").isVisible(),false);
 await host.emulateMedia({reducedMotion:"no-preference"});
 assert.ok(await host.locator(".na-christmas-snow").isVisible());
 await festiveButton.click();
 assert.equal(await host.locator(".na-christmas-snow").isVisible(),false);
 assert.equal(await festiveButton.getAttribute("aria-pressed"),"false");
 console.log("PASS optional Christmas lobby toggle, 24 bounded snowflakes, reduced motion and storage");

 // P23: the real catalog supports keyboard search, genre and motion filters without changing the server list.
 const visibleTiles=host.locator(".opl-tile:visible");
 assert.equal(await visibleTiles.count(),17);
 await host.locator('[data-na-filter="행운"]').click();
 assert.deepEqual(await visibleTiles.evaluateAll(nodes=>nodes.map(n=>n.dataset.gameId)),["nangman-bingo"]);
 await host.locator('[data-na-filter="motion"]').click();
 assert.deepEqual((await visibleTiles.evaluateAll(nodes=>nodes.map(n=>n.dataset.gameId))).sort(),["light-trails","nangman-fire"]);
 await host.locator('[data-na-search]').fill("입김");
 assert.deepEqual(await visibleTiles.evaluateAll(nodes=>nodes.map(n=>n.dataset.gameId)),["nangman-fire"]);
 await host.locator('[data-na-search]').fill("no matching game 12345");
 assert.equal(await visibleTiles.count(),0);
 assert.equal(await host.locator("[data-na-visible]").innerText(),"검색 결과가 없습니다.");
 await host.locator("[data-na-reset]").click();
 assert.equal(await visibleTiles.count(),17);
 await host.locator('[data-na-filter="스피드"]').click();
 assert.deepEqual((await visibleTiles.evaluateAll(nodes=>nodes.map(n=>n.dataset.gameId))).sort(),["light-trails","nangman-mole","tap-race"]);
 await host.locator("[data-na-reset]").click();
 await host.locator('[data-na-heat="air-hockey"]').click();
 assert.equal(await host.locator('#na-tournament input[name="game"]').inputValue(),"3D 에어하키");
 assert.equal(await host.locator('#na-tournament select[name="size"]').inputValue(),"2");
 await host.locator('[data-na-heat="drift-racer"]').click();
 assert.equal(await host.locator('#na-tournament input[name="game"]').inputValue(),"3D 드리프트 레이서");
 assert.equal(await host.locator('#na-tournament select[name="size"]').inputValue(),"4");
 const specials=host.locator("[data-na-special-games]");
 assert.equal(await specials.locator("[data-na-special]").count(),5);
 assert.equal(await specials.locator(".na-special-art svg").count(),5);
 assert.equal(await specials.locator(".na-special-control").count(),5);
 assert.equal(await specials.locator(".na-special-time").count(),5);
 assert.equal(await specials.locator(".na-special-desc").count(),5);
 for(const [id,name,href] of [["flatterfluff","움직이는 표적 맞히기","/?small=flatterfluff"],["chaos-kommando","지형 파괴 대전","/?small=chaos-kommando"],["fruit","과일 자르기","/fruit/games/fruit-ninja/index.html"],["derby","3D 홈런 더비","/derby/index.html"],["boxing","3D 복싱","/boxing/index.html?mode=versus"]]){
  const card=specials.locator('[data-na-special="'+id+'"]');
  assert.equal(await card.locator("a").getAttribute("href"),href);
  await card.locator("button").click();
  assert.equal(await host.locator('#na-tournament input[name="game"]').inputValue(),name);
  assert.equal(await host.locator('#na-tournament select[name="size"]').inputValue(),id==="boxing"?"2":"4");
 }
 console.log("PASS five separate QR game cards and manual 2/4-person tournament presets");
 await host.locator("#na-tournament > summary").click();
 await host.locator("#na-remote > details > summary").click();
 assert.equal(await visibleTiles.count(),17);
 console.log("PASS catalog genre/motion/search/reset, native presets and all 17 games preserved");

 // P33: a server restart without a checkpoint must not silently erase the old QR session.
 const lostContext=await desktop.newContext({viewport:{width:390,height:844},hasTouch:true,locale:"ko-KR"});
 const lost=await lostContext.newPage();observe(lost,"phone-lost-session");
 const missingToken="reconnect-qa-missing-session";
 await lost.addInitScript(({missingToken})=>{
  localStorage.setItem("open-party-lab.device-id","qa-lost-device");
  localStorage.setItem("open-party-lab.reconnect-session:0000",JSON.stringify({roomCode:"0000",playerId:"qa-lost-player",playerName:"QA lost",reconnectToken:missingToken,savedAt:Date.now()}));
 },{missingToken});
 await lost.goto(base+"/controller/#join?room=0000&lang=en");
 const phoneRecovery=lost.locator("[data-na-phone-recovery]");
 await phoneRecovery.filter({hasText:"기존 참가 정보를 서버에서 찾지 못했습니다"}).waitFor({timeout:20000});
 await phoneRecovery.locator("[data-na-phone-retry]").click();
 await phoneRecovery.filter({hasText:"기존 참가 정보를 서버에서 찾지 못했습니다"}).waitFor({timeout:15000});
 assert.equal(await lost.evaluate(()=>JSON.parse(localStorage.getItem("open-party-lab.reconnect-session:0000")).reconnectToken),missingToken);
 await lost.screenshot({path:artifacts+"/phone-session-recovery.png"});
 await lostContext.close();
 console.log("PASS missing server-side session shows actionable recovery, manual retry and preserves scoped token");
 const phonePages=[];
 for(const [browser,label,width,height] of [[desktop,"chromium",360,800],[safari,"webkit",390,844]]){
   const ctx=await browser.newContext({viewport:{width,height},hasTouch:true,locale:"ko-KR"});
   const page=await ctx.newPage();observe(page,label);
   await page.goto(base+"/controller/#join?room="+code+"&lang=en");
   await page.locator("form input").nth(0).fill(code);
   await page.locator("form input").nth(1).fill("QA-"+label);
   await page.locator('form button[type="submit"]').click({timeout:15000});
   await host.locator(".opl-player-name").filter({hasText:"QA-"+label}).waitFor({timeout:15000});
   phonePages.push({page,label});
 }
 // P48-A: both native small games select inside the existing room, no new QR.
 for(const id of ["flatterfluff","chaos-kommando"]){
   await host.locator('[data-na-special="'+id+'"] [data-na-direct]').click();
   await host.locator(".na-setup-player-range").waitFor({state:"visible"});
   assert.equal((await host.locator(".opl-room-code").innerText()).trim(),code);
   assert.equal(await host.locator(".opl-player-name").count(),2);
   await host.locator("#na-stay-menu").click();
   await host.locator('[data-na-special="'+id+'"]').waitFor({state:"visible"});
 }
 console.log("PASS native target and terrain game selection in unchanged main lobby");
 // P22: real same-browser tabs with shared device ID and separate room sessions.
 const heatHost=await hostContext.newPage();observe(heatHost,"native-heat-host");
 await heatHost.goto(base+"/?small=air-hockey");
 await heatHost.locator(".hosted-create").click({timeout:15000});
 await heatHost.waitForFunction(()=>/^[A-Z0-9]{4}$/.test(document.querySelector(".opl-room-code")?.textContent?.trim()??""),null,{timeout:20000});
 const heatCode=(await heatHost.locator(".opl-room-code").innerText()).trim();
 assert.notEqual(heatCode,code);
 const mainPhone=phonePages[0].page;
 const heatPhone=await mainPhone.context().newPage();observe(heatPhone,"same-device-heat");
 const prefix="open-party-lab.reconnect-session";
 const deviceBefore=await mainPhone.evaluate(()=>localStorage.getItem("open-party-lab.device-id"));
 await heatPhone.goto(base+"/controller/#join?room="+heatCode+"&lang=en");
 await heatPhone.locator("form input").nth(0).fill(heatCode);
 await heatPhone.locator("form input").nth(1).fill("QA-heat");
 await heatPhone.locator('form button[type="submit"]').click({timeout:15000});
 await heatHost.locator(".opl-player-name").filter({hasText:"QA-heat"}).waitFor({timeout:15000});
 assert.equal(await host.locator(".opl-player-name").count(),2);
 const saved=await heatPhone.evaluate(({prefix,code,heatCode})=>({main:JSON.parse(localStorage.getItem(prefix+":"+code)),heat:JSON.parse(localStorage.getItem(prefix+":"+heatCode)),device:localStorage.getItem("open-party-lab.device-id")}),{prefix,code,heatCode});
 assert.equal(saved.main.roomCode,code);assert.equal(saved.heat.roomCode,heatCode);
 assert.notEqual(saved.main.reconnectToken,saved.heat.reconnectToken);
 assert.equal(saved.device,deviceBefore);
 await mainPhone.reload();
 await mainPhone.getByRole("button",{name:"준비 완료",exact:true}).waitFor({timeout:15000});
 await heatPhone.reload();
 await heatPhone.getByRole("button",{name:"준비 완료",exact:true}).waitFor({timeout:15000});
 assert.equal(await host.locator(".opl-player-name").count(),2);
 assert.equal(await heatHost.locator(".opl-player-name").count(),1);
 await heatPhone.close();await heatHost.close();
 console.log("PASS same browser main and native heat QR sessions, distinct tokens and reload in both tabs");
 // An independent phone is a second authenticated host, not a player.
 const rc=await desktop.newContext({viewport:{width:390,height:844},hasTouch:true});
 const remote=await rc.newPage();observe(remote,"admin-phone");
 const remoteUrl=base+"/host?room="+code+"&remote=1";
 await remote.goto(remoteUrl);
 await remote.locator(".na-remote-login").waitFor({state:"visible"});
 assert.equal(await remote.locator('#na-remote button[data-op="start"]').isDisabled(),true);
 const remoteLogin=await rc.request.post(base+"/nangman-admin?room="+code,{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});
 assert.equal(remoteLogin.status(),303);
 assert.equal(remoteLogin.headers().location,"/host?room="+code+"&remote=1");
 await remote.goto(remoteUrl);
 await remote.locator("#na-remote .na-remote-status").first().filter({hasText:"● 연결됨"}).waitFor({timeout:15000});
 await remote.getByRole("combobox",{name:"게임 선택",exact:true}).selectOption("tap-race");
 await host.locator(".na-setup-player-range").waitFor({state:"visible"});
 await remote.waitForTimeout(500);
 await remote.locator('[data-op="menu"]').click();
 await host.locator('[data-game-id="tap-race"]').waitFor({state:"visible"});
 assert.equal(await host.locator(".opl-player-name").count(),2);
 // Both authenticated surfaces see the same tournament and retain both lobby players.
 await remote.locator("#na-tournament > summary").click();
 await remote.locator('#na-tournament [data-voice-game="입김 열기구"]').click();
 assert.equal(await remote.locator('#na-tournament input[name="game"]').inputValue(),"입김 열기구");
 assert.equal(await remote.locator('#na-tournament select[name="size"]').inputValue(),"4");
 await remote.locator('#na-tournament [data-voice-game="박수 리듬"]').click();
 assert.equal(await remote.locator('#na-tournament input[name="game"]').inputValue(),"박수 리듬");
 await remote.locator('#na-tournament a[href="https://sanand0.github.io/mobile-games/voice-choir/"]').waitFor({state:"visible"});
 for(const link of await remote.locator('#na-tournament a[target="_blank"]').all()){
  assert.equal(await link.getAttribute("rel"),"noopener noreferrer");
 }

 const motion=remote.locator('#na-tournament [data-motion-game="틸트 아레나"]');
 await motion.click();
 assert.equal(await remote.locator('#na-tournament input[name="game"]').inputValue(),"틸트 아레나");
 assert.equal(await remote.locator('#na-tournament select[name="size"]').inputValue(),"4");
 await remote.locator('#na-tournament [data-motion-game="Kaleydo 테니스"]').click();
 assert.equal(await remote.locator('#na-tournament select[name="size"]').inputValue(),"2");
 assert.equal(await remote.locator('#na-tournament a[href="https://kaleydo.world/"]').getAttribute("rel"),"noopener noreferrer");
 await remote.locator('#na-tournament a[href="https://sanand0.github.io/mobile-games/tidel-garden/"]').waitFor({state:"visible"});

 await remote.locator('#na-tournament input[name="game"]').fill("QA 카트 경주");
 await remote.locator('#na-tournament select[name="size"]').selectOption("2");
 await remote.getByRole("button",{name:"자동 조 편성",exact:true}).click();
 await remote.locator("#na-tournament [data-current]").waitFor();
 await host.locator("#na-remote > details > summary").click();
 await host.locator("#na-tournament > summary").click();
 await host.locator("#na-tournament [data-current]").waitFor();
 assert.equal(await host.locator("#na-tournament [data-current] button").count(),2);
 await host.locator("[data-show-ceremony]").click();
 await host.locator("#na-ceremony h1").filter({hasText:"결승전"}).waitFor();
 await host.screenshot({path:artifacts+"/tournament-final-tv.png"});

 remote.once("dialog",dialog=>dialog.accept());
 await remote.locator("#na-tournament [data-current] button").first().click();
 await host.locator("#na-tournament [data-champion]").waitFor({state:"attached",timeout:10000});

 await host.locator("#na-ceremony .na-ceremony-name").waitFor({timeout:10000});
 assert.match(await host.locator("#na-ceremony .na-ceremony-name").innerText(),/^QA-(chromium|webkit)$/);
 assert.equal(await host.locator("#na-ceremony .na-ceremony-grid").first().locator("article[data-winner]").count(),1);
 assert.equal(await host.locator("#na-ceremony .na-ceremony-grid").first().locator("article").count(),2);
 assert.equal(await host.locator("#na-ceremony [data-overall-ranking] article").count(),2);
 await host.screenshot({path:artifacts+"/tournament-champion.png"});
 await host.emulateMedia({reducedMotion:"reduce"});
 await host.locator("#na-ceremony [data-celebrate]").click();
 assert.equal(await host.locator("#na-ceremony .na-confetti i").count(),0);
 await host.keyboard.press("Escape");
 assert.equal(await host.locator("#na-ceremony").isVisible(),false);
 assert.equal(await host.locator("#na-ceremony .na-confetti i").count(),0);
 await host.emulateMedia({reducedMotion:"no-preference"});
 // P27: the completed tournament is available in the event-wide award screen and downloads.
 await host.locator("[data-event-results]").click();
 const awards=host.locator("dialog.na-event-results");
 await awards.locator("tbody tr").first().waitFor();
 assert.equal(await awards.locator("tbody tr").count(),2);
 assert.equal(await awards.locator('.na-event-podium article[data-rank="1"]').count(),1);
 await host.screenshot({path:artifacts+"/event-awards-tv.png"});
 const jsonDownload=host.waitForEvent("download");
 await awards.locator("[data-event-json]").click();
 const savedJson=await jsonDownload;
 assert.match(savedJson.suggestedFilename(),/\.json$/);
 const exported=JSON.parse(await readFile(await savedJson.path(),"utf8"));
 assert.equal(exported.roomCode,code);assert.equal(exported.records.length,1);
 assert.equal(exported.standings[0].gold,1);assert.equal(exported.standings[1].silver,1);
 const csvDownload=host.waitForEvent("download");
 await awards.locator("[data-event-csv]").click();
 const savedCsv=await csvDownload;
 assert.match(savedCsv.suggestedFilename(),/\.csv$/);
 const csvText=await readFile(await savedCsv.path(),"utf8");
 assert.ok(csvText.includes("참가자")&&csvText.includes("QA-chromium")&&csvText.includes("QA-webkit"));
 await awards.locator("[data-event-close]").click();
 assert.equal(await awards.isVisible(),false);
 console.log("PASS event-wide awards podium and actual JSON/CSV browser downloads");
 await host.waitForFunction(code=>{try{return JSON.parse(localStorage.getItem("nangman.completed-results.backup")??"[]").some(b=>b.roomCode===code&&b.results.records.length>=1)}catch{return false}},code,{timeout:15000});
 const cached=await host.evaluate(code=>JSON.parse(localStorage.getItem("nangman.completed-results.backup")).find(b=>b.roomCode===code),code);
 assert.equal(cached.results.roomCode,code);
 assert.ok(cached.results.records.some(r=>r.kind==="tournament"));
 console.log("PASS browser emergency backup captures actual completed tournament records");


 await host.locator("#na-remote > details > summary").click();
 await remote.screenshot({path:artifacts+"/admin-phone-remote.png"});
 await rc.close();
 await festiveButton.click();
 await host.locator('[data-game-id="tap-race"]').click();
 await host.locator(".na-setup-player-range").waitFor({state:"visible"});
 assert.equal(await host.locator(".na-christmas-snow").isVisible(),false);
 assert.equal(await host.locator(".na-christmas-snow").getAttribute("hidden"),"");
 console.log("PASS snow removed before game starts");
 assert.match(await host.locator(".na-setup-player-range").innerText(),/^참여 인원: (?:[1-9]\d*~)?15명$/);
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
   const tap=page.getByRole("button",{name:"연타!",exact:true});
   await tap.tap({timeout:20000});
   await progress(page,1);
 }
 for(const {page,label} of phonePages)await page.screenshot({path:artifacts+"/phone-"+label+"-playing.png"});
 await host.screenshot({path:artifacts+"/host-playing.png"});
 // Finish by real touch events, not synthetic socket traffic; verify result artwork is actually visible.
 const winner=phonePages[0].page;
 const button=winner.getByRole("button",{name:"연타!",exact:true});
 for(let n=2;n<=50;n++){await button.tap({timeout:10000});await progress(winner,n);}
 const badge=host.locator('aside[aria-label="낭만공작소 작품 소개"]');
 await badge.waitFor({state:"visible",timeout:30000});
 await loadedImage(host,'aside[aria-label="낭만공작소 작품 소개"] img:nth-of-type(2)');
 await host.screenshot({path:artifacts+"/host-finished-brand.png"});
 assert.deepEqual(errors,[]);
 console.log("PASS Chromium TV, Chromium/WebKit mobile join and ready, 17 real catalog entries, actual Tap Race touch input and finish, result brand image, QR/logo and mobile width");
} catch(error){
 for(const {page,label} of pages){await page.screenshot({path:artifacts+"/failure-"+label+".png",fullPage:true}).catch(()=>{});console.error(label, (await page.locator("body").innerText().catch(()=>"")).slice(0,1200));}
 throw error;
} finally{await desktop.close();await safari.close()}
