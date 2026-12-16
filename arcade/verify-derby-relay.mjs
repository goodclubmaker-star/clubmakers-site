import assert from "node:assert/strict";
import {WebSocket} from "ws";
import {io} from "socket.io-client";
import {randomUUID} from "node:crypto";
import {sanitizeDerbyPad} from "./apps/server/dist/network/socket/derbyRelay.js";
const base="http://127.0.0.1:3000",origin=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN).origin,wsbase=base.replace("http:","ws:")+"/derby/ws";
const sockets=[],peers=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
const login=await fetch(base+"/nangman-admin",{method:"POST",headers:{origin},body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});
assert.equal(login.status,303);const cookie=login.headers.get("set-cookie").split(";")[0];
function connect(query,admin=false,customOrigin=origin){
 const ws=new WebSocket(wsbase+"?"+query,{headers:{origin:customOrigin,...(admin?{cookie}:{})}});peers.push(ws);ws.on("error",()=>{});return ws;
}
function receive(ws,pred,ms=6000){return new Promise((resolve,reject)=>{const t=setTimeout(()=>{ws.off("message",h);reject(Error("derby message timeout"))},ms);function h(raw){let m;try{m=JSON.parse(String(raw))}catch{return}if(pred(m)){clearTimeout(t);ws.off("message",h);resolve(m)}}ws.on("message",h)})}
async function denied(query,admin=false,customOrigin=origin){const ws=connect(query,admin,customOrigin);await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error("denial timeout")),5000);ws.once("error",()=>{clearTimeout(t);resolve()});ws.once("open",()=>{clearTimeout(t);reject(Error("unexpected admission"))})})}
async function host(){const ws=connect("role=tv",true),m=await receive(ws,x=>x.type==="hello");const key=new URL(m.joinUrl).hash.slice(1);assert.match(key,/^[a-f0-9]{48}$/);return {ws,key}}
async function phone(h,pid){const joined=receive(h.ws,x=>x.type==="pad-join"&&x.pid===pid);const ws=connect("role=pad&key="+h.key+"&pid="+pid+"&name=Player");const m=await receive(ws,x=>x.type==="link");assert.equal(m.transport,"ws");await joined;return ws}
const send=(ws,m)=>ws.send(JSON.stringify(m));
try{
 assert.equal((await fetch(base+"/derby/index.html",{redirect:"manual"})).status,302);
 for(const path of ["index.html","controller.html","LICENSE-Kaleydo.txt"]){const r=await fetch(base+"/derby/"+path,{headers:{cookie}});assert.equal(r.status,200,path);if(path.endsWith(".html")){const s=await r.text();assert.ok(s.includes("/derby/assets/"),"prefixed build assets");}}
 const tv=await (await fetch(base+"/derby/index.html",{headers:{cookie}})).text();
 const pad=await (await fetch(base+"/derby/controller.html",{headers:{cookie}})).text();
 assert.match(tv,/<a id="nangman-derby-menu" href="\/host"/,"TV can return to arcade host");
 assert.doesNotMatch(pad,/id="nangman-derby-menu"/,"phone controller does not receive host navigation");
 assert.equal((await fetch(base+"/derby/nonexistent.js")).status,404);
 assert.equal((await (await fetch(base+"/derby/api/info")).json()).cloud,false);
 assert.equal(sanitizeDerbyPad({type:"btn",b:"home",down:true}),null);assert.equal(sanitizeDerbyPad({type:"ori",s:[0,0,0],n:[0,0,"bad"]}),null);
 assert.equal(sanitizeDerbyPad({type:"swing",power:999,age:999}).power,1);
 await denied("role=tv&parent=ZZZZ&revision=1&match=1-1&instance=invalid",true);
 await denied("role=tv");await denied("role=tv",true,"https://invalid.example");await denied("role=pad&key="+"0".repeat(48)+"&pid=bad000");
 const a=await host(),b=await host();assert.notEqual(a.key,b.key);
 const phones=[];for(let i=0;i<4;i++)phones.push(await phone(a,"player"+i));
 await denied("role=pad&key="+a.key+"&pid=player9");
 const other=await phone(b,"other01");let leaks=0;
 b.ws.on("message",raw=>{if(JSON.parse(String(raw)).type==="pad")leaks++});other.on("message",raw=>{if(JSON.parse(String(raw)).type==="fx")leaks++});
 const swing=receive(a.ws,x=>x.type==="pad"&&x.msg.type==="swing");send(phones[0],{type:"swing",pid:"player2",power:.8,spin:.3,peak:15,age:50,lat:15,seq:1});const got=await swing;assert.equal(got.pid,"player0");assert.equal(got.msg.power,.8);
 const fx=receive(phones[1],x=>x.type==="fx");send(a.ws,{type:"to-pad",pid:"player1",msg:{type:"fx",fx:"perfect"}});assert.equal((await fx).fx,"perfect");
 const bat=receive(phones[0],x=>x.type==="mode");send(a.ws,{type:"to-pad",pid:"player0",msg:{type:"mode",mode:"bat"}});await bat;
 const leave=receive(a.ws,x=>x.type==="pad-leave");phones[3].close();await leave;await denied("role=pad&key="+a.key+"&pid=player9");
 await sleep(100);assert.equal(leaks,0);
 const bye=receive(phones[0],x=>x.type==="bye");a.ws.close();await bye;assert.equal(b.ws.readyState,1);
 // An actual parent lobby and two authenticated practice participants. Verify
 // that an early/invalid start cannot be confused with server approval.
 async function mainSocket(admin=false){
  const s=io(base,{autoConnect:false,forceNew:true,transports:["websocket"],extraHeaders:{origin,...(admin?{cookie}:{})}});sockets.push(s);
  await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error("main socket timeout")),10000);s.once("server:hello",()=>{clearTimeout(t);resolve()});s.connect()});return s
 }
 const ack=(s,e,p)=>new Promise((resolve,reject)=>s.timeout(5000).emit(e,p,(err,x)=>err?reject(err):resolve(x)));
 const main=await mainSocket(true),created=await ack(main,"room:create",{hostName:"Derby QA",language:"en"});assert.ok(created.ok);
 const parent=created.data.room.code,players=[];
 for(let i=0;i<2;i++){const deviceId=randomUUID(),s=await mainSocket(),joined=await ack(s,"room:join",{roomCode:parent,deviceId,playerName:"QA "+i});assert.ok(joined.ok);players.push({deviceId,reconnectToken:joined.data.reconnectToken})}
 const practice=connect("role=tv&practiceParent="+parent+"&expected=2",true),hello=await receive(practice,x=>x.type==="hello"),key=new URL(hello.joinUrl).hash.slice(1);
 async function start(requestId,pitches){const reply=receive(practice,x=>x.type==="arcade-start-ack"&&x.requestId===requestId);send(practice,{type:"arcade-start",requestId,pitches});return (await reply).ok}
 assert.equal(await start(1,5),false);
 for(let i=0;i<2;i++){const ws=connect("role=pad&key="+key+"&pid=authqa"+i);await new Promise((resolve,reject)=>{ws.once("open",resolve);ws.once("error",reject)});const paired=receive(ws,x=>x.type==="link");send(ws,{type:"arcade-auth",...players[i]});await paired}
 assert.equal(await start(2,6),false);assert.equal(await start(3,5),true);assert.equal(await start(4,5),false);
 practice.close();
 console.log("PASS existing lobby derby start ack: missing participants and invalid/duplicate starts denied");
 console.log("PASS Derby real WebSocket relay: separate QR keys, 4 phones, host authorization, server identity, normalized swing, private FX, no late entry or cross-room traffic");
}finally{for(const p of peers)p.terminate();for(const s of sockets)s.close()}
