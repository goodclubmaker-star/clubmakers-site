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

 // Exercise the actual generated music routing function, not a duplicate lookup.
 const music=readFileSync("apps/host/src/app/backgroundMusic.ts","utf8");
 const start=music.indexOf("function resolveDesiredTrackId("),end=music.indexOf("\nfunction ",start+1);
 assert.ok(start>=0&&end>start);
 const groups=music.split("\n").filter(l=>/^const (raceGames|actionGames|quietGames|individualTracks) = /.test(l)).join("\n");
 const routing='const LOBBY_TRACK_ID="lobby";\n'+groups+"\n"+music.slice(start,end)+"\nexport {resolveDesiredTrackId};";
 const compiled=ts.transpileModule(routing,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const {resolveDesiredTrackId}=await import("data:text/javascript;base64,"+Buffer.from(compiled).toString("base64"));
 const choose=(id,phase="playing")=>resolveDesiredTrackId({room:{selectedGameId:id,currentRound:{phase}}});
 for(const [id,track] of [["drift-racer","na-kart"],["air-hockey","na-hockey"],["light-trails","na-trails"],["zeichnen-und-erraten","na-drawing"],["tap-race","na-race"],["nangman-stack","na-stack"],["nangman-rps","na-rps"],["nangman-fire","na-silent"]])assert.equal(choose(id),track);
 for(const id of ["nangman-reaction","nangman-ten"])for(const phase of ["round_intro","countdown","playing"])assert.equal(choose(id,phase),"na-silent");
 assert.equal(choose("drift-racer","countdown"),"na-silent");
 assert.equal(choose("nangman-fire","finished"),"na-result");
 assert.equal(choose(null),"lobby");
 // Guard the independent music ducking graph; actual listening is a device QA item.
 assert.ok(music.includes("this.masterGain.connect(this.duckGain)"));
 assert.ok(music.includes("this.duckGain.connect(this.audioContext.destination)"));
 assert.ok(music.includes('window.removeEventListener("nangman-music-duck",this.duckHandler)'));
 assert.ok(music.includes("Math.min(1800,duration)"));
 console.log("PASS genre music routing, microphone/timing silence, separate bounded ducking graph and cleanup");

 // P26: Christmas tracks replace lobby/preparation/result only. Timing-sensitive phases remain silent.
 const festive=(id,phase="playing")=>resolveDesiredTrackId({room:{selectedGameId:id,currentRound:{phase}}},true);
 assert.equal(festive(null),"na-xmas-lobby");
 assert.equal(festive("tap-race","countdown"),"na-silent");
 assert.equal(festive("tap-race","finished"),"na-xmas-result");
 assert.equal(festive("tap-race"),"na-race");
 assert.equal(festive("drift-racer"),"na-kart");
 assert.equal(festive("nangman-fire"),"na-silent");
 for(const id of ["nangman-reaction","nangman-ten"])for(const phase of ["round_intro","countdown","playing"])assert.equal(festive(id,phase),"na-silent");
 assert.ok(music.includes('window.removeEventListener("nangman-christmas-change",this.festiveHandler)'));
 console.log("PASS Christmas music routing preserves normal game tracks, sensitive silence and listener cleanup");

 // P37 arcade mix: guard the actual orchestration and keep the sensitive track routing unchanged.
 assert.ok(music.includes("arcadeDrive:true"));
 assert.ok(music.includes("bassGain:.17,drumGain:.26,leadGain:.105"));
 assert.ok(music.includes("barIndex%4===2?stepIndex+8:stepIndex"));
 assert.ok(music.includes("profile.rootMidi-24+barOffset"));
 assert.ok(music.includes('wave:"square",gain:.025'));
 assert.equal(choose("nangman-fire"),"na-silent");
 console.log("PASS arcade bass, percussion, phrase variation and octave layer contract; sensitive live game remains silent");

 // P37-E2: distinct playing tracks for all 13 music-enabled main games and both native games.
 const pairs=[["tap-race","na-race"],["light-trails","na-trails"],["zeichnen-und-erraten","na-drawing"],["nangman-mole","na-mole"],["nangman-numbers","na-numbers"],["nangman-odd","na-odd"],["nangman-stack","na-stack"],["nangman-lemon","na-lemon"],["nangman-lines","na-lines"],["nangman-rps","na-rps"],["nangman-parity","na-parity"],["nangman-direction","na-direction"],["nangman-color","na-color"],["drift-racer","na-kart"],["air-hockey","na-hockey"]];
 for(const [id,track] of pairs){assert.equal(choose(id),track);assert.equal(festive(id),track)}
 assert.equal(new Set(pairs.map(([id])=>choose(id))).size,15);
 // Evaluate actual profile definitions separately from browser-dependent engine.
 const profileStart=music.indexOf("const musicTemplates:"),profileEnd=music.indexOf("function resolveTemplate",profileStart);
 assert.ok(profileStart>=0&&profileEnd>profileStart);
 const definitions='const LOBBY_TRACK_ID="lobby",LOOKUP_DEFAULT_TRACK_ID="default";function createProfile(template,overrides){return {...template,...overrides}}\n'+music.slice(profileStart,profileEnd)+"\nexport {musicProfiles};";
 const compiledProfiles=ts.transpileModule(definitions,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const {musicProfiles}=await import("data:text/javascript;base64,"+Buffer.from(compiledProfiles).toString("base64"));
 const profiles=pairs.map(([,id])=>musicProfiles[id]);
 assert.ok(profiles.every(p=>p&&p.bpm>=90&&p.bpm<=180&&p.leadPattern.length>=16&&p.bars===8));
 assert.equal(new Set(profiles.map(p=>JSON.stringify(p.leadPattern))).size,15);
 assert.ok(profiles.every(p=>p.masterGain>0&&p.masterGain<=.28));
 assert.ok(music.includes("this.bufferCache.size>8"));
 assert.ok(music.includes("this.bufferCache.get(trackId)===promise"));
 console.log("PASS 15 unique live arrangements and motifs, Christmas preserves game identity, bounded 8-buffer cache");

 // P37-E3: the production arrangement uses warm stereo chord beds, not exposed square-wave lead.
 assert.ok(profiles.every(p=>p.warmEnsemble&&!p.arcadeDrive&&["sine","triangle"].includes(p.leadWave)&&p.leadGain<=.051));
 assert.ok(profiles.every(p=>p.bassWave==="triangle"));
 assert.ok(music.includes("profile.warmEnsemble ? .065 : .031"));
 assert.ok(music.includes("context.createDelay(.3)"));
 assert.ok(music.includes("!profile.warmEnsemble && !profile.legato"));
 assert.equal(musicProfiles["lobby"].bpm,112);
 assert.equal(musicProfiles["na-kart"].bpm,164);
 console.log("PASS chord-first warm arrangements across all 15 game tracks; retained original motifs and timing-safe routing");

 // P37-E4: exercise the actual production ensemble scheduling block.
 const ensembleStart=music.indexOf("        const sections: Array<");
 const ensembleEnd=music.indexOf("        // Rhythm section and melody",ensembleStart);
 assert.ok(ensembleStart>=0&&ensembleEnd>ensembleStart);
 const arrangement=ts.transpileModule("export function ensemble(profile,barOffset,voicing,beatDuration,isVariationSection){const time=0,context=null,masterGain=null,notes=[];const midiToFrequency=n=>440*Math.pow(2,(n-69)/12);const scheduleTone=(_c,_d,n)=>notes.push(n);"+music.slice(ensembleStart,ensembleEnd)+";return notes}",{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
 const {ensemble}=await import("data:text/javascript;base64,"+Buffer.from(arrangement).toString("base64"));
 for(const p of profiles){
  for(const offset of p.barProgression){
   const beat=60/p.bpm,notes=ensemble(p,offset,chordVoicing(p.harmony,offset),beat,false);
   assert.equal(notes.length,32);
   assert.ok(notes.every(n=>Number.isFinite(n.frequency)&&n.frequency>20&&n.frequency<5000&&n.gain>0&&n.pan>=-.9&&n.pan<=.9));
   assert.ok(notes.every(n=>n.time+n.attack<beat&&n.time+n.duration>beat*3),"all 32 sustained voices overlap");
   assert.ok(notes.reduce((sum,n)=>sum+n.gain,0)<.7,"ensemble gain budget");
  }
  assert.ok(p.leadGain<=.036);
 }
 console.log("PASS 32 simultaneous harmonic voices per bar, across 15 games, gain budget and sustained overlap");

 // P37-E5: verify game-specific orchestration and actual scheduled audio attributes.
 const signatures=new Set();
 for(const p of profiles){
  const c=p.ensembleColor;assert.ok(c&&c.weights.length===8&&c.weights.every(w=>Number.isFinite(w)&&w>0));
  for(const pattern of [p.kickPattern,p.snarePattern,p.hatPattern])assert.ok(pattern.length===16&&pattern.every(n=>n>=0&&n<=1));
  assert.ok(p.bassPattern.length===16&&p.bassPattern.every(n=>n===null||n===0||n===7));
  const notes=ensemble(p,0,chordVoicing(p.harmony,0),60/p.bpm,true);
  assert.equal(notes.length,32);
  assert.ok(notes.reduce((n,v)=>n+v.gain,0)<.7);
  signatures.add(JSON.stringify(notes.map(n=>[n.gain,n.lowpassHz,n.pan,n.attack])));
 }
 assert.equal(signatures.size,15,"distinct actual orchestration even when melody is removed");
 for(const field of ["kickPattern","hatPattern","bassPattern"])assert.equal(new Set(profiles.map(p=>JSON.stringify(p[field]))).size,15,field);
 console.log("PASS 15 distinct 32-voice orchestrations, percussion and bass patterns, with common gain budget");

 // P37-E6: authoritative phase boundaries and pre-rendering before GO.
 for(const [id,track] of pairs){
  assert.equal(choose(id,"round_intro"),"na-silent");
  assert.equal(choose(id,"countdown"),"na-silent");
  assert.equal(choose(id,"playing"),track);
  assert.equal(choose(id,"locked"),"na-result");
  assert.equal(festive(id,"round_intro"),"na-silent");
  assert.equal(festive(id,"playing"),track);
  assert.equal(festive(id,"finished"),"na-xmas-result");
 }
 assert.ok(music.includes('currentRound:{...round,phase:"playing"}'));
 assert.ok(music.includes('!this.bufferCache.has(next)'));
 console.log("PASS phase-dependent soundtrack silence, per-game GO route, result music and preparation pre-render");

 // P37-E7: final-sprint composition is selected only from authoritative current-round progress.
 const sprint=(count,phase="playing",roundNumber=7,gameId="tap-race")=>resolveDesiredTrackId({room:{selectedGameId:"tap-race",currentRound:{phase,roundNumber:7}},game:{gameId,roundNumber,state:{tapsByPlayer:{a:count,b:Math.min(20,count)},targetTaps:50}}});
 assert.equal(sprint(38),"na-race");assert.equal(sprint(39),"na-race-final");assert.equal(sprint(49),"na-race-final");
 assert.equal(sprint(49,"countdown"),"na-silent");assert.equal(sprint(49,"locked"),"na-result");
 assert.equal(sprint(49,"playing",6),"na-race");assert.equal(sprint(49,"playing",7,"air-hockey"),"na-race");
 const final=musicProfiles["na-race-final"],regular=musicProfiles["na-race"];
 assert.ok(final.warmEnsemble&&final.bpm>regular.bpm);
 for(const field of ["leadPattern","kickPattern","snarePattern","bassPattern","barProgression"])assert.notDeepEqual(final[field],regular[field]);
 assert.equal(ensemble(final,0,chordVoicing(final.harmony,0),60/final.bpm,true).length,32);
 console.log("PASS distinct final-sprint music, authoritative 78% trigger, stale round exclusion and 32-voice arrangement");

 // P37-E8: actual native final lap, not a speculative timer; stale snapshots ignored.
 const kartStage=(stage,phase="playing",roundNumber=7,gameId="drift-racer")=>resolveDesiredTrackId({room:{selectedGameId:"drift-racer",currentRound:{phase,roundNumber:7}},game:{gameId,roundNumber,state:{stage}}});
 assert.equal(kartStage("racing"),"na-kart");
 assert.equal(kartStage("final_lap"),"na-kart-final");
 assert.equal(kartStage("final_lap","countdown"),"na-silent");
 assert.equal(kartStage("final_lap","locked"),"na-result");
 assert.equal(kartStage("final_lap","playing",6),"na-kart");
 assert.equal(kartStage("final_lap","playing",7,"tap-race"),"na-kart");
 const kartFinal=musicProfiles["na-kart-final"],kartRegular=musicProfiles["na-kart"];
 assert.ok(kartFinal.warmEnsemble&&kartFinal.bpm>kartRegular.bpm);
 for(const field of ["leadPattern","kickPattern","snarePattern","bassPattern","barProgression"])assert.notDeepEqual(kartFinal[field],kartRegular[field]);
 assert.equal(ensemble(kartFinal,0,chordVoicing(kartFinal.harmony,0),60/kartFinal.bpm,true).length,32);
 console.log("PASS distinct kart final-lap soundtrack and authoritative stage selection");
