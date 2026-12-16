// P47-A: actual hosted UI and server; synthetic socket entrants, manual rankings, no sensor accuracy claim.
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {mkdir,readFile} from "node:fs/promises";
import {chromium} from "playwright";
import {io} from "socket.io-client";
const base="http://127.0.0.1:3000",artifacts=process.env.QA_ARTIFACTS??"./qa-artifacts";
await mkdir(artifacts,{recursive:true});
const browser=await chromium.launch({headless:true}),sockets=[],errors=[];
const ack=(s,e,p)=>new Promise((resolve,reject)=>s.timeout(10000).emit(e,p,(err,v)=>err?reject(err):resolve(v)));
async function connect(cookie){
 const s=io(base,{autoConnect:false,forceNew:true,transports:["websocket"],extraHeaders:{origin:base,...(cookie?{cookie}:{})}});
 sockets.push(s);
 await new Promise((r,j)=>{const t=setTimeout(()=>j(Error("socket timeout")),10000);s.once("server:hello",()=>{clearTimeout(t);r()});s.once("connect_error",e=>{clearTimeout(t);j(e)});s.connect()});return s;
}
try{
 const context=await browser.newContext({viewport:{width:1920,height:1080},locale:"ko-KR",reducedMotion:"reduce",acceptDownloads:true});
 const login=await context.request.post(base+"/nangman-admin",{form:{secret:process.env.NANGMAN_ADMIN_SECRET},maxRedirects:0});assert.equal(login.status(),303);
 const cookie=(await context.cookies()).map(c=>c.name+"="+c.value).join("; ");
 const admin=await connect(cookie),created=await ack(admin,"room:create",{hostName:"Event QA",language:"en"});assert.ok(created.ok);
 const code=created.data.room.code,endpoint=base+"/nangman-tournament/"+code;
 const players=[];
 for(let i=0;i<15;i++){const s=await connect(),name="행사 참가자 "+(i+1),j=await ack(s,"room:join",{roomCode:code,playerName:name,deviceId:randomUUID()});assert.ok(j.ok);players.push({id:j.data.player.id,name})}
 const host=await context.newPage();host.on("pageerror",e=>errors.push(e.message));await host.goto(base+"/host?room="+code);
 await host.locator(".opl-room-code").waitFor();await host.waitForFunction(()=>document.querySelectorAll(".opl-player-name").length===15);
 await host.locator("#na-remote > details > summary").click();
 const agenda=host.locator("#na-agenda");await agenda.locator("summary").click();
 const capture=agenda.locator("[data-agenda-capture]");await host.waitForFunction(()=>!document.querySelector("[data-agenda-capture]")?.disabled);
 await capture.click();
 assert.match(await agenda.locator("[data-agenda-roster]").innerText(),/15 \/ 15명/);
 // Keep target and fruit only for this end-to-end event.
 for(const title of ["지형 파괴 대전","3D 홈런 더비","3D 복싱"]){await agenda.locator("[data-agenda-games] > div").filter({hasText:title}).getByRole("button",{name:"삭제",exact:true}).click()}
 await agenda.locator("[data-agenda-save]").click();
 await host.waitForFunction(()=>document.querySelector("[data-agenda-status]")?.textContent?.includes("저장된 행사 일정"));
 const headers={origin:base,"content-type":"application/json"};
 async function get(query=""){const r=await context.request.get(endpoint+query);assert.equal(r.status(),200);return r.json()}
 async function post(body){const r=await context.request.post(endpoint,{headers,data:body});assert.equal(r.status(),200,await r.text());return r.json()}
 let saved=(await get("?agenda=1")).agenda;assert.equal(saved.players.length,15);assert.deepEqual(saved.games,["움직이는 표적 맞히기","과일 자르기"]);
 const begin=agenda.locator("[data-agenda-start]");await host.waitForFunction(()=>!document.querySelector("[data-agenda-start]")?.disabled);
 host.once("dialog",d=>d.accept());await begin.click();
 await host.waitForFunction(()=>document.querySelector("[data-agenda-progress]")?.textContent?.includes("현재 종목"));
 const tv=host.locator("#na-event-tv");await agenda.locator("[data-agenda-tv]").click();await tv.waitFor({state:"visible"});
 await host.waitForFunction(()=>document.querySelectorAll("#na-event-tv [data-tv-names] strong").length===4);
 assert.equal(await tv.getAttribute("data-theme"),"christmas");assert.equal(await tv.locator("[data-event-garland] i").count(),24);
 const theme=tv.locator("[data-event-theme]");await theme.selectOption("classic");assert.equal(await tv.getAttribute("data-theme"),"classic");
 await theme.selectOption("christmas");
 assert.ok(await tv.locator("[data-tv-ceremony]").isDisabled());
 await host.screenshot({path:artifacts+"/event-waiting-15.png"});
 const start=tv.locator("[data-tv-start]"),stop=tv.locator("[data-tv-stop]");
 await start.click();assert.match(await tv.locator("[data-tv-clock]").innerText(),/^(10|9)$/);
 await stop.click();assert.equal(await tv.locator("[data-tv-clock]").innerText(),"준비");
 await start.click();
 let t=(await get()).tournament,m=t.stages.at(-1).matches.find(m=>!m.winner);
 t=(await post({action:"ranking",revision:t.revision,match:m.id,ranking:m.players.map(p=>p.id)})).tournament;
 await host.waitForFunction(()=>document.querySelector("#na-event-tv [data-tv-clock]")?.textContent==="준비");
 await host.waitForFunction(()=>document.querySelector("#na-event-tv [data-tv-stage]")?.textContent?.includes("2 / 4조"));
 while(!t.champion){m=t.stages.at(-1).matches.find(m=>!m.winner);t=(await post({action:"ranking",revision:t.revision,match:m.id,ranking:m.players.map(p=>p.id)})).tournament}
 await tv.locator("[data-tv-medals]").click();
 await host.waitForFunction(()=>document.querySelector("#na-event-tv [data-medal-note]")?.textContent?.includes("1개 종목 확정"));
 assert.equal(await tv.locator("[data-medal-rows] tr").count(),15);
 assert.ok(await tv.locator("[data-tv-ceremony]").isDisabled());
 await host.screenshot({path:artifacts+"/event-medal-board-15.png"});
 saved=(await get("?agenda=1")).agenda;
 t=(await post({action:"agenda-start",agendaRevision:saved.revision,revision:t.revision})).tournament;
 while(!t.champion){m=t.stages.at(-1).matches.find(m=>!m.winner);t=(await post({action:"ranking",revision:t.revision,match:m.id,ranking:m.players.map(p=>p.id)})).tournament}
 await host.waitForFunction(()=>!document.querySelector("#na-event-tv [data-tv-ceremony]")?.disabled);
 await tv.locator("[data-tv-ceremony]").click();await tv.locator("[data-tv-podium]").waitFor({state:"visible"});
 assert.ok(await tv.locator("[data-ceremony-podium] article[data-rank='1']").isVisible());
 assert.equal(await tv.locator("[data-event-confetti] i").count(),0,"reduced motion");
 await host.screenshot({path:artifacts+"/event-final-podium.png"});
 const downloading=host.waitForEvent("download");await tv.locator("[data-final-save]").click();const download=await downloading;
 const final=JSON.parse(await readFile(await download.path(),"utf8"));
 assert.equal(final.roster.length,15);assert.equal(final.records.length,2);assert.equal(final.standings.length,15);assert.equal(final.standings.reduce((n,p)=>n+p.gold,0),2);
 await tv.locator("[data-tv-close]").click();assert.equal(await tv.isVisible(),false);
 assert.deepEqual(errors,[]);
 console.log("PASS 15 socket entrants, saved two-sport event, real TV countdown reset, themes, medal board, ceremony, final download");
}finally{for(const s of sockets)s.close();await browser.close()}
