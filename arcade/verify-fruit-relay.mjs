// Real socket QA of the isolated four-slot OpenWii trial.
import assert from "node:assert/strict";
import {io} from "socket.io-client";
import {sanitizeFruitSample} from "./apps/server/dist/network/socket/fruitRelay.js";
const base="http://127.0.0.1:3000",origin=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN).origin;
const sockets=[],sleep=ms=>new Promise(r=>setTimeout(r,ms));
const login=await fetch(base+"/nangman-admin",{method:"POST",headers:{origin},body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});
assert.equal(login.status,303);const cookie=login.headers.get("set-cookie").split(";")[0];
function socket(auth,admin=false){const s=io(base+"/nangman-fruit",{auth,transports:["websocket"],autoConnect:false,forceNew:true,reconnection:false,extraHeaders:{origin,...(admin?{cookie}:{})}});sockets.push(s);return s}
function event(s,name,pred=()=>true,ms=7000){return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{s.off(name,h);reject(Error("timeout "+name))},ms);function h(v){if(pred(v)){clearTimeout(timer);s.off(name,h);resolve(v)}}s.on(name,h)})}
async function host(){const s=socket({role:"game"},true),p=event(s,"pairing");s.connect();const pair=await p;assert.match(pair.qr,/^data:image\/png;base64,/);const token=new URL(pair.url).hash.slice(1);assert.match(token,/^[a-f0-9]{48}$/);return {s,token}}
async function phone(token){const s=socket({role:"controller",token}),p=event(s,"slot");s.connect();return {s,slot:(await p).slot}}
async function denied(auth){const s=socket(auth),p=event(s,"connect_error");s.connect();await p;assert.equal(s.connected,false)}
const lock=(s,value)=>new Promise((r,j)=>s.timeout(3000).emit("round-lock",value,(err,v)=>err?j(err):r(v)));
try{
 for(const [path,kind] of [["/fruit/games/fruit-ninja/index.html",/text\/html/],["/fruit/games/fruit-ninja/game.js",/javascript/],["/fruit/games/fruit-ninja/logic.js",/javascript/],["/fruit/core/pointer.js",/javascript/],["/fruit/controller.html",/text\/html/],["/fruit/controller.js",/javascript/],["/fruit/vendor/three/three.module.js",/javascript/],["/fruit/LICENSE-OpenWii.txt",/.+/]]){
  const r=await fetch(base+path);assert.equal(r.status,200,path);assert.match(r.headers.get("content-type"),kind);assert.equal(r.headers.get("cache-control"),"no-cache");
 }
 assert.equal((await fetch(base+"/fruit/not-present.js")).status,404);
 assert.equal(sanitizeFruitSample({alpha:"no",beta:0,gamma:0}),null);
 assert.equal(sanitizeFruitSample({quat:[0,0,0,0]}),null);
 assert.equal(sanitizeFruitSample({alpha:0,beta:0,gamma:0,motion:{rx:999999}}).motion.rx,2500);
 await denied({role:"game"});await denied({role:"controller",token:"0".repeat(48)});
 const a=await host(),b=await host();assert.notEqual(a.token,b.token);
 const phones=[];for(let i=0;i<4;i++){const p=await phone(a.token);assert.equal(p.slot,i);phones.push(p)}
 const other=await phone(b.token);assert.equal(other.slot,0);await denied({role:"controller",token:a.token});
 let leaks=0;b.s.on("orientation",()=>leaks++);a.s.on("command",()=>leaks++);other.s.on("feedback",()=>leaks++);
 const sample={alpha:11,beta:22,gamma:33,heading:null,motion:{ax:1,ay:2,az:3,rx:10,ry:20,rz:30},slot:3};
 const orientation=event(a.s,"orientation");phones[0].s.emit("orientation",sample);assert.equal((await orientation).slot,0);
 phones[0].s.emit("command",{type:"button",button:"B"});phones[0].s.emit("command",{type:"start"});
 const feedback=event(phones[1].s,"feedback");a.s.emit("feedback",{type:"slice",slot:1,combo:3});assert.equal((await feedback).combo,3);
 await sleep(100);assert.equal(leaks,0);
 const command=(s,name,value)=>new Promise((resolve,reject)=>s.timeout(3000).emit(name,value,(err,v)=>err?reject(err):resolve(v)));
 assert.equal(await command(a.s,"fruit-start",15),false);
 assert.equal(await command(a.s,"fruit-start",30),true);
 assert.equal(await command(a.s,"fruit-start",60),false);
 assert.equal(await command(a.s,"fruit-result",[{slot:0,score:50}]),false);
 assert.equal(await lock(a.s,false),true);
 const invalid=socket({role:"game",heat:{parent:"ZZZZ",revision:"1",match:"1-1",instance:"invalid"}},true),rejected=event(invalid,"connect_error");invalid.connect();await rejected;assert.equal(invalid.connected,false);
 assert.equal(await lock(a.s,true),true);
 const interrupted=event(a.s,"round-interrupted");phones[3].s.disconnect();await interrupted;
 const p=await phone(a.token);assert.equal(p.slot,3);
 const ended=event(phones[0].s,"fruit-closed");a.s.disconnect();await ended;
 await denied({role:"controller",token:a.token});assert.equal(b.s.connected,true);
 console.log("PASS isolated OpenWii fruit trial: original assets, admin role, random QR, four slots, sanitized motion, private feedback, host-only start, interruption, no cross-room data");
}finally{for(const s of sockets)s.disconnect()}
