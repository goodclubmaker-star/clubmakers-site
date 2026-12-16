import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import ts from "typescript";
const source=readFileSync("apps/host/src/app/nangmanCues.ts","utf8").replace('import { readHostSoundEffectsVolume } from "./audioVolume.js";','const readHostSoundEffectsVolume=()=>1;');
const code=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext}}).outputText;
const {createCueTracker,createGameplayCueTracker,createNativeEffectTracker,createRoundBannerTracker,gameCueNotes,createOvertakeTracker,announcerPhrase,createComboTracker,nativeAccent,kartEngineMix}=await import("data:text/javascript;base64,"+Buffer.from(code).toString("base64"));
const cue=createCueTracker();
const a=(phase,remainingMs=null,active=true)=>cue({key:"R:1:tap-race",gameId:"tap-race",phase,remainingMs,active});
assert.equal(a("round_intro"),"ready");assert.equal(a("round_intro"),null);
assert.equal(a("countdown",2999),"tick");assert.equal(a("countdown",2500),null);
assert.equal(a("countdown",1999,false),null);assert.equal(a("countdown",1999),"tick");
assert.equal(a("countdown",999),"tick");assert.equal(a("playing"),"start");assert.equal(a("playing"),null);
assert.equal(a("locked"),"finish");assert.equal(a("result"),null);assert.equal(a("finished"),null);
for(const id of ["nangman-reaction","nangman-memory"]){
 const c=createCueTracker(),f=(phase,remainingMs)=>c({key:id,gameId:id,phase,remainingMs,active:true});
 assert.equal(f("round_intro"),null);assert.equal(f("countdown",2000),null);assert.equal(f("playing"),null);assert.equal(f("playing"),null);assert.equal(f("locked"),"finish");
}
const tenCue=createCueTracker(),tenBanner=createRoundBannerTracker();
for(const [phase,remaining,expectedCue,expectedBanner] of [
 ["round_intro",null,"ready","intro"],["countdown",2999,"tick","three"],["countdown",1999,"tick","two"],["countdown",999,"tick","one"],
 ["playing",null,"start","go"],["playing",10000,null,null],["playing",8000,null,null],["locked",null,"finish","finish"],["finished",null,null,null]
]){
 const input={key:"ten-public",gameId:"nangman-ten",phase,remainingMs:remaining,active:true};
 assert.equal(tenCue(input),expectedCue);assert.equal(tenBanner(input),expectedBanner);
}
for(const cue of ["ready","start","finish"])assert.ok(gameCueNotes(cue,"nangman-ten")?.length>=4);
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

const effect=createNativeEffectTracker();
const hockey=(score,now,phase="playing",active=true)=>effect({key:"hockey1",gameId:"air-hockey",phase,active,state:{scoresByPlayer:{a:score,b:0},paddles:{a:{name:"Player A"}}},now});
assert.equal(hockey(0,0),null);
assert.deepEqual(hockey(1,100),{kind:"goal",label:"GOAL!",name:"Player A"});
assert.equal(hockey(1,200),null);
assert.equal(hockey(2,300,"locked").kind,"goal");
assert.equal(hockey(3,400,"playing",false),null);
assert.equal(hockey(3,500),null);
const racers=[{playerId:"a",name:"A",isBot:false},{playerId:"bot",name:"Bot",isBot:true}];
const kart=(events,now,key="kart1",active=true)=>effect({key,gameId:"drift-racer",phase:"playing",active,state:{racers,events},now});
const ev=(seq,kind,playerId="a")=>({seq,kind,playerId});
assert.equal(kart([ev(1,"mini_turbo")],1000),null);
assert.equal(kart([ev(1,"mini_turbo"),ev(2,"boost_pad")],1600).kind,"boost");
assert.equal(kart([ev(2,"boost_pad")],1700),null);
assert.equal(kart([ev(3,"item_hit","bot")],2200),null);
assert.equal(kart([ev(4,"mini_turbo"),ev(5,"item_hit")],2300).kind,"hit");
assert.equal(kart([ev(6,"mini_turbo")],2400),null);
assert.equal(kart([ev(6,"mini_turbo"),ev(7,"finish")],2450).kind,"finish");
assert.equal(kart([ev(8,"final_lap")],3000,"kart2"),null);
assert.equal(kart([ev(9,"final_lap")],3600,"kart2").kind,"lap");
const driftCue=createCueTracker();
for(const phase of ["round_intro","countdown","playing","locked","finished"])assert.equal(driftCue({key:"drift",gameId:"drift-racer",phase,remainingMs:1000,active:true}),null);
console.log("PASS native goal score transitions, racer event priority, bot exclusion, duplicate/rate guards and original racing audio preservation");

const banner=createRoundBannerTracker();
const frame=(phase,remainingMs=null,active=true,key="round1",gameId="tap-race")=>banner({key,gameId,phase,remainingMs,active});
assert.equal(frame("round_intro"),"intro");
assert.equal(frame("round_intro"),null);
assert.equal(frame("countdown",2900),"three");
assert.equal(frame("countdown",2800),null);
assert.equal(frame("countdown",1800),"two");
assert.equal(frame("countdown",800),"one");
assert.equal(frame("playing"),"go");
assert.equal(frame("playing"),null);
assert.equal(frame("locked"),"finish");
assert.equal(frame("result"),null);
assert.equal(frame("finished"),null);
assert.equal(frame("playing",null,true,"round2"),null);
assert.equal(frame("playing",null,false,"round2"),null);
assert.equal(frame("playing",null,true,"round2"),null);
for(const id of ["nangman-reaction","nangman-fire","drift-racer","air-hockey","light-trails"]){
 const b=createRoundBannerTracker();
 for(const phase of ["round_intro","countdown","playing","locked","finished"])assert.equal(b({key:id,gameId:id,phase,remainingMs:900,active:true}),null);
}
console.log("PASS one-shot round banners, no late playing replay, timing/microphone and native overlay exclusions");

const fireCue=createCueTracker();
for(const phase of ["round_intro","countdown","playing","playing"])assert.equal(fireCue({key:"fire-quiet",gameId:"nangman-fire",phase,remainingMs:900,active:true}),null);
assert.equal(fireCue({key:"fire-quiet",gameId:"nangman-fire",phase:"locked",remainingMs:null,active:true}),"finish");
assert.ok(source.includes('kind==="finish"||kind==="goal"?14:8'));
assert.ok(source.includes('clearFx();fx.remove()'));
console.log("PASS microphone-sensitive live game remains silent; bounded depth accents and cleanup guards");

const gameIds=["tap-race","nangman-mole","nangman-numbers","nangman-odd","nangman-stack","nangman-lemon","nangman-lines","nangman-rps","nangman-parity","nangman-direction","nangman-color"];
for(const id of gameIds){
 const tracker=createCueTracker(),f=(phase,remainingMs=null)=>tracker({key:id,gameId:id,phase,remainingMs,active:true});
 assert.equal(f("round_intro"),"ready");assert.equal(f("countdown",2900),"tick");assert.equal(f("countdown",1900),"tick");assert.equal(f("countdown",900),"tick");assert.equal(f("playing"),"start");assert.equal(f("locked"),"finish");assert.equal(f("finished"),null);
 const ticks=[3,2,1].map(n=>gameCueNotes("tick",id,n)[0][0]);assert.ok(ticks[0]<ticks[1]&&ticks[1]<ticks[2]);
 for(const c of ["ready","start","finish","success","miss"]){const notes=gameCueNotes(c,id);assert.ok(notes.length>=2&&notes.every(n=>n[0]>20&&n[0]<5000&&n[1]>=0&&n[2]>0&&n[3]>0&&n[3]<.1))}
}
for(const cue of ["ready","start","finish"])assert.equal(new Set(gameIds.map(id=>JSON.stringify(gameCueNotes(cue,id)))).size,gameIds.length);
const outcomes=createGameplayCueTracker(),out=(entries,now)=>outcomes({key:"mole",gameId:"nangman-mole",phase:"playing",active:true,state:{stage:"play",step:1,entries},now});
assert.equal(out([{score:0,mistakes:0}],0),null);
assert.equal(out([{score:1,mistakes:0}],300),"success");
assert.equal(out([{score:1,mistakes:1}],650),"miss");
assert.equal(out([{score:1,mistakes:1}],1000),null);
const direct=createRoundBannerTracker();assert.equal(direct({key:"direct",gameId:"tap-race",phase:"round_intro",remainingMs:null,active:true}),"intro");assert.equal(direct({key:"direct",gameId:"tap-race",phase:"playing",remainingMs:null,active:true}),"go");
console.log("PASS game-specific READY, ascending 3-2-1, GO/finish stingers, confirmed success/miss and direct GO");

 // P37-E7: real leader change, not a tie, not the first leader, bounded repeats.
 const pass=createOvertakeTracker();
 const racePass=(a,b,now,key="race-7",phase="playing")=>pass(key,phase,"tap-race",{tapsByPlayer:{a,b}},now);
 assert.equal(racePass(0,0,0),false);assert.equal(racePass(5,4,100),false);
 assert.equal(racePass(5,5,200),false);assert.equal(racePass(5,6,300),true);
 assert.equal(racePass(7,6,400),false);assert.equal(racePass(7,8,2200),true);
 assert.equal(racePass(8,8,2300),false);assert.equal(racePass(8,9,2400,"new"),false);
 assert.equal(racePass(10,9,2500,"new","locked"),false);
 assert.deepEqual(["ready","tick","tick","tick","start"].map((cue,i)=>announcerPhrase(cue,[3,3,2,1,1][i])),["Ready!","Three!","Two!","One!","Go!"]);
 assert.equal(announcerPhrase("finish",1),null);assert.equal(announcerPhrase("tick",0),null);
 assert.ok(source.includes("v.localService"));assert.ok(source.includes("cancelSpeech();stop();"));
 assert.ok(source.includes('readHostSoundEffectsVolume()===0'));
 console.log("PASS confirmed overtakes, tie/duplicate suppression, local-only countdown speech and cancellation guards");

 // P37-E8: personal streaks, misses, ambiguous snapshots, and bounded engine mix.
 const combos=createComboTracker();
 const streak=(score,mistakes,now,key="combo",phase="playing")=>combos(key,"nangman-numbers",phase,{entries:[{id:"a",score,mistakes}]},now);
 assert.equal(streak(0,0,0),0);
 assert.equal(streak(1,0,300),0);assert.equal(streak(2,0,600),0);assert.equal(streak(3,0,900),3);
 assert.equal(streak(3,0,1000),0);assert.equal(streak(3,1,1200),0);
 assert.equal(streak(4,1,1500),0);assert.equal(streak(5,1,1800),0);assert.equal(streak(6,1,2300),3);
 assert.equal(streak(9,1,4000),0);assert.equal(streak(10,1,4300),0);
 assert.equal(streak(11,1,4500,"new"),0);assert.equal(streak(12,1,4700,"new"),0);
 assert.equal(streak(13,1,4900,"new","locked"),0);
 const separate=createComboTracker();
 for(let i=0;i<4;i++)assert.equal(separate("team","nangman-mole","playing",{entries:Array.from({length:4},(_,j)=>({id:String(j),score:i>j?1:0,mistakes:0}))},i*300),0);
 const kartMix=(speed,boostActive=false,isBot=false,finished=false)=>kartEngineMix({racers:[{speed,boostActive,isBot,finished}]});
 assert.equal(kartMix(500,false,true),null);assert.equal(kartMix(500,false,false,true),null);
 assert.ok(kartMix(900).hz>kartMix(0).hz);assert.ok(kartMix(900,true).hz>kartMix(900).hz);
 assert.deepEqual(kartMix(100000),kartMix(1170));
 assert.equal(kartMix(NaN),null);
 assert.ok(nativeAccent("turbo").to>nativeAccent("turbo").from);
 assert.ok(nativeAccent("impact").to<nativeAccent("impact").from);
 assert.equal(nativeAccent("start"),null);
 assert.ok(source.includes("stopEngine();cancelSpeech();"));
 console.log("PASS personal combos, reset/miss/coalesced update guards, speed-linked engine mix and native turbo/impact/lap accents");
