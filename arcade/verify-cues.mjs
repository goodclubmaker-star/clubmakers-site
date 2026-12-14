import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const source=readFileSync("apps/host/src/app/nangmanCues.ts","utf8").replace('import { readHostSoundEffectsVolume } from "./audioVolume.js";','const readHostSoundEffectsVolume=()=>1;');
const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {createCueTracker,createGameplayCueTracker}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
const cue=createCueTracker();
const a=(phase,remainingMs=null,active=true)=>cue({key:"R:1:tap-race",gameId:"tap-race",phase,remainingMs,active});
assert.equal(a("round_intro"),null);
assert.equal(a("countdown",2999),"tick");assert.equal(a("countdown",2500),null);
assert.equal(a("countdown",1999,false),null);assert.equal(a("countdown",1999),"tick");
assert.equal(a("countdown",999),"tick");assert.equal(a("playing"),"start");assert.equal(a("playing"),null);
assert.equal(a("locked"),"finish");assert.equal(a("result"),null);assert.equal(a("finished"),null);
for(const id of ["nangman-reaction","nangman-ten","nangman-memory"]){
 const c=createCueTracker(),f=(phase,remainingMs)=>c({key:id,gameId:id,phase,remainingMs,active:true});
 assert.equal(f("round_intro"),null);assert.equal(f("countdown",2000),null);assert.equal(f("playing"),null);assert.equal(f("playing"),null);assert.equal(f("locked"),"finish");
}
const late=createCueTracker();assert.equal(late({key:"late",gameId:"nangman-fire",phase:"finished",remainingMs:null,active:true}),null);
console.log("PASS phase cues, one countdown per second, single finish, no reaction/memory timing hints, no late replay");

const action=createGameplayCueTracker();
const race=(count,now,active=true)=>action({key:"race1",gameId:"tap-race",phase:"playing",active,state:{tapsByPlayer:{a:count}},now});
assert.equal(race(0,0),null);
assert.equal(race(10,300),"milestone");
assert.equal(race(11,400),null);
assert.equal(race(20,450),null);
assert.equal(race(30,700),"milestone");
assert.equal(race(40,900,false),null);
assert.equal(race(40,1100),null);
const q=(stage,turn,now)=>action({key:"quiz",gameId:"nangman-rps",phase:"playing",active:true,state:{stage,turn},now});
assert.equal(q("question",1,1200),null);
assert.equal(q("reveal",1,1600),"reveal");
assert.equal(q("reveal",1,2000),null);
assert.equal(q("question",2,3000),"advance");
assert.equal(action({key:"quiet",gameId:"nangman-ten",phase:"playing",active:true,state:{stage:"reveal",step:2},now:4000}),null);
console.log("PASS bounded game milestones, reveal/advance, pause rebaseline and timing silence");
