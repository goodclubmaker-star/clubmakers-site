import assert from "node:assert/strict";
import {io} from "socket.io-client";
import {boxingInput} from "./apps/server/dist/network/socket/boxingRelay.js";
const base="http://127.0.0.1:3000",origin=new URL(process.env.PUBLIC_CONTROLLER_ORIGIN).origin,sockets=[];
const login=await fetch(base+"/nangman-admin",{method:"POST",headers:{origin},body:new URLSearchParams({secret:process.env.NANGMAN_ADMIN_SECRET}),redirect:"manual"});assert.equal(login.status,303);
const cookie=login.headers.get("set-cookie").split(";")[0];
function make(auth,admin=false){const s=io(base+"/nangman-boxing",{auth,transports:["websocket"],autoConnect:false,forceNew:true,reconnection:false,extraHeaders:{origin,...(admin?{cookie}:{})}});sockets.push(s);return s}
function event(s,name,pred=()=>true,ms=6000){return new Promise((resolve,reject)=>{const t=setTimeout(()=>{s.off(name,h);reject(Error("boxing timeout "+name))},ms);function h(v){if(pred(v)){clearTimeout(t);s.off(name,h);resolve(v)}}s.on(name,h)})}
async function host(mode="ai"){const s=make({role:"host",mode},true),p=event(s,"pairing");s.connect();const pair=await p;assert.match(pair.qr,/^data:image\/png;base64,/);return {s,token:new URL(pair.url).hash.slice(1)}}
async function phone(h){const s=make({role:"phone",token:h.token}),p=event(s,"joined");s.connect();s.assigned=await p;return s}
async function deny(auth){const s=make(auth),p=event(s,"connect_error");s.connect();await p;assert.equal(s.connected,false)}
const start=s=>new Promise((r,j)=>s.timeout(3000).emit("start",(err,v)=>err?j(err):r(v)));
try{
 assert.equal((await fetch(base+"/boxing/index.html",{redirect:"manual"})).status,302);
 const page=await fetch(base+"/boxing/index.html",{headers:{cookie}});assert.equal(page.status,200);assert.match(await page.text(),/\/boxing\/assets\//);
 assert.equal((await fetch(base+"/boxing/controller.html")).status,200);
 assert.equal((await fetch(base+"/boxing/not-present.js")).status,404);
 assert.equal(boxingInput({code:"F5",down:true}),null);assert.equal(boxingInput({code:"KeyJ",down:"true"}),null);
 assert.deepEqual(boxingInput({code:"KeyJ",down:true,slot:99}),{code:"KeyJ",down:true});
 await deny({role:"host"});await deny({role:"phone",token:"0".repeat(48)});
 const invalid=make({role:"host",mode:"versus",heat:{parent:"ZZZZ",revision:"1",match:"1-1",instance:"invalid"}},true),rejected=event(invalid,"connect_error");invalid.connect();await rejected;assert.equal(invalid.connected,false);
 const a=await host(),b=await host();assert.notEqual(a.token,b.token);assert.equal(await start(a.s),false);
 const p=await phone(a),other=await phone(b);await deny({role:"phone",token:a.token});
 let leaked=0,pre=0;const before=()=>pre++;a.s.on("input",before);b.s.on("input",()=>leaked++);
 p.emit("input",{code:"KeyJ",down:true});await new Promise(r=>setTimeout(r,120));assert.equal(pre,0);a.s.off("input",before);
 const cmd=(s,name,value)=>new Promise((r,j)=>s.timeout(3000).emit(name,value,(err,v)=>err?j(err):r(v)));
 assert.equal(await cmd(a.s,"boxing-start",{roundMs:1000,rounds:1}),false);
 assert.equal(await start(a.s),true);
 assert.equal(await cmd(a.s,"boxing-result",{kind:"ko",winner:0,round:1}),false);
 const punch=event(a.s,"input");p.emit("input",{code:"KeyJ",down:true});assert.deepEqual(await punch,{code:"KeyJ",down:true,slot:0});
 const guard=event(a.s,"input");p.emit("input",{code:"Space",down:true});assert.deepEqual(await guard,{code:"Space",down:true,slot:0});
 const release=event(a.s,"release");p.disconnect();assert.deepEqual(await release,{slot:0});
 await deny({role:"phone",token:a.token});assert.equal(leaked,0);assert.equal(other.connected,true);
 console.log("PASS boxing relay: private QR, one phone, host-only start, pre-start rejection, key whitelist, disconnect release, room isolation");
 const duel=await host("versus"),red=await phone(duel);
 assert.deepEqual(red.assigned,{slot:0,total:2});assert.equal(await start(duel.s),false);
 const blue=await phone(duel);assert.deepEqual(blue.assigned,{slot:1,total:2});
 await deny({role:"phone",token:duel.token});assert.equal(await start(duel.s),true);
 const redHit=event(duel.s,"input",p=>p.slot===0),blueHit=event(duel.s,"input",p=>p.slot===1);
 red.emit("input",{code:"KeyJ",down:true,slot:1});blue.emit("input",{code:"KeyK",down:true,slot:0});
 assert.deepEqual(await redHit,{code:"KeyJ",down:true,slot:0});
 assert.deepEqual(await blueHit,{code:"KeyK",down:true,slot:1});
 const ended=event(red,"ended");blue.disconnect();await ended;
 await deny({role:"phone",token:duel.token});
 console.log("PASS two-phone boxing: two assigned slots, both required to start, forged identity ignored, third entrant rejected and disconnect ends trial");
}finally{for(const s of sockets)s.disconnect()}
