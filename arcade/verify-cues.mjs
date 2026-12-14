import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const source=readFileSync("apps/host/src/app/nangmanCues.ts","utf8").replace('import { readHostSoundEffectsVolume } from "./audioVolume.js";','const readHostSoundEffectsVolume=()=>1;');
const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {createCueTracker}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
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
