import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const source=readFileSync("apps/host/src/app/nangmanHarmony.ts","utf8");
const {outputText}=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}});
const {chordVoicing,scaleLead,bassNote}=await import("data:text/javascript;base64,"+Buffer.from(outputText).toString("base64"));
assert.deepEqual(chordVoicing("minor",0),[3,10,14,19]);
assert.deepEqual(chordVoicing("major",0),[4,11,14,19]);
assert.deepEqual(chordVoicing("minor",7),[4,10,14,19]);
for(const mode of ["major","minor"])for(const offset of [0,2,3,5,7])for(let note=-12;note<=24;note++){
 const n=scaleLead(mode,offset,note);
 assert.ok(Math.abs(n-note)<=2);
 const pc=((offset+n)%12+12)%12;
 const scale=mode==="major"?[0,2,4,5,7,9,11]:offset===7?[0,2,5,7,8,11]:[0,2,3,5,7,8,10];
 assert.ok(scale.includes(pc));
}
for(let step=0;step<16;step++){assert.ok([0,7].includes(bassNote(step,-5)));assert.equal(bassNote(step,0),0)}
assert.equal(bassNote(0,7),0);assert.equal(bassNote(8,7),0);
console.log("PASS major/minor/ninth voicing, dominant cadence, scale-constrained melody, root/fifth bass");
