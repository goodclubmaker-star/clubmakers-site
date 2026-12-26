// Original short synthesized cues. Game clocks and scores remain server-authoritative.
import type { HostSocketClient, HostAppState } from "./hostSocketClient.js";
import { readHostSoundEffectsVolume } from "./audioVolume.js";
export type Cue = "turbo" | "impact" | "lap" | "combo" | "ready" | "success" | "miss" | "tick" | "start" | "finish" | "milestone" | "reveal" | "advance" | "goal";
export type CueInput = {key:string;gameId:string;phase:string;remainingMs:number|null;active:boolean};
const quiet = new Set(["nangman-reaction","nangman-ten","nangman-memory"]);
export function createCueTracker(){
 let key="",phase="",lastCount=4,finished=false;
 return (s:CueInput):Cue|null=>{
  if(!s.active||!s.key)return null;
  const changed=s.key!==key;
  if(changed){key=s.key;phase="";lastCount=4;finished=false}
  const previous=phase;phase=s.phase;
  // Only one finish cue per round, even as result/scoreboard/finished follow one another.
  if(["locked","result","scoreboard","finished"].includes(phase)){
   if(finished)return null;finished=true;
   return s.gameId!=="drift-racer"&&!changed&&["playing","countdown","round_intro"].includes(previous)?"finish":null;
  }
  // Ten-second precision needs a public start signal, but no periodic timing hints during play.
  if(quiet.has(s.gameId)&&s.gameId!=="nangman-ten"||s.gameId==="nangman-fire")return null;
  // Preserve existing third-party effects: enhance our games and the original tap race only.
  if(!s.gameId.startsWith("nangman-")&&s.gameId!=="tap-race")return null;
  if(phase==="round_intro"&&previous!=="round_intro")return "ready";
  if(phase==="countdown"&&s.remainingMs!==null){
   const n=Math.ceil(s.remainingMs/1000);
   if(n>=1&&n<=3&&n<lastCount){lastCount=n;return "tick"}
  }
  if(phase==="playing"&&!changed&&["countdown","round_intro"].includes(previous))return "start";
  return null;
 };
}
// Match visual transitions and milestone sounds, not every individual input.
export function createGameplayCueTracker(){
 let key="",stage="",step=-1,milestone=-1,lastAt=-Infinity,score=0,mistakes=0,attempts=0;
 return (input:{key:string;gameId:string;phase:string;active:boolean;state:unknown;now:number}):Cue|null=>{
  const {gameId,phase,active,now}=input;
  if(!active||phase!=="playing"||quiet.has(gameId)||gameId==="nangman-fire"){key="";return null}
  const s=(input.state??{}) as {stage?:string;step?:number;turn?:number;entries?:{score?:number;mistakes?:number;attempts?:number}[];tapsByPlayer?:Record<string,number>;targetTaps?:number};
  const currentStage=s.stage??"",currentStep=s.step??s.turn??0;
  let nextMilestone=0;
  if(gameId==="tap-race")nextMilestone=Math.floor(Math.max(0,...Object.values(s.tapsByPlayer??{}))/10);
  else if(gameId==="nangman-fire")nextMilestone=Math.floor(Math.max(0,...(s.entries??[]).map(e=>e.score??0))/25);
  else if(gameId==="nangman-numbers")nextMilestone=Math.floor(Math.max(0,...(s.entries??[]).map(e=>e.score??0))/4);
  else if(gameId==="nangman-lines")nextMilestone=Math.floor(Math.max(0,...(s.entries??[]).map(e=>e.score??0))/100);
  const entries=s.entries??[];
  const totalScore=entries.reduce((n,e)=>n+(e.score??0),0);
  const totalMistakes=entries.reduce((n,e)=>n+(e.mistakes??0),0);
  const totalAttempts=entries.reduce((n,e)=>n+(e.attempts??0),0);
  if(key!==input.key){key=input.key;stage=currentStage;step=currentStep;milestone=nextMilestone;lastAt=now;score=totalScore;mistakes=totalMistakes;attempts=totalAttempts;return null}
  const interactive=["nangman-mole","nangman-numbers","nangman-stack","nangman-lemon","nangman-lines"].includes(gameId);
  const success=interactive&&totalScore>score;
  const miss=interactive&&(totalMistakes>mistakes||(["nangman-stack","nangman-lemon"].includes(gameId)&&totalAttempts>attempts&&!success));
  score=totalScore;mistakes=totalMistakes;attempts=totalAttempts;
  const revealed=currentStage==="reveal"&&stage!=="reveal";
  const advanced=currentStep>step&&currentStage!=="reveal";
  const hit=nextMilestone>milestone;
  stage=currentStage;step=currentStep;milestone=Math.max(milestone,nextMilestone);
  if(now-lastAt<250)return null;
  const cue=revealed?"reveal":advanced?"advance":hit?"milestone":success?"success":miss?"miss":null;
  if(cue)lastAt=now;
  return cue;
 };
}
// Native game events are read-only: no change to physics, controls or scores.
type NativeEffect={kind:"goal"|"boost"|"hit"|"lap"|"finish";label:string;name:string};
export function createNativeEffectTracker(){
 let key="",seq=-1,scores:Record<string,number>={},lastAt=-Infinity;
 return (input:{key:string;gameId:string;phase:string;active:boolean;state:unknown;now:number}):NativeEffect|null=>{
  if(!input.active||!["air-hockey","drift-racer"].includes(input.gameId)||!input.state){key="";return null}
  const state=input.state as {scoresByPlayer?:Record<string,number>;paddles?:Record<string,{name:string}>;racers?:{playerId:string;name:string;isBot?:boolean}[];events?:{seq:number;kind:string;playerId:string;targetId?:string}[]};
  const events=(state.events??[]).filter(e=>Number.isSafeInteger(e.seq));
  const high=Math.max(seq,...events.map(e=>e.seq));
  const currentScores=state.scoresByPlayer??{};
  if(key!==input.key){key=input.key;seq=Math.max(-1,...events.map(e=>e.seq));scores={...currentScores};lastAt=-Infinity;return null}
  if(!["playing","locked"].includes(input.phase)){seq=high;scores={...currentScores};return null}
  let effect:NativeEffect|null=null;
  if(input.gameId==="air-hockey"){
   const id=Object.keys(currentScores).find(id=>currentScores[id]>(scores[id]??0));
   if(id)effect={kind:"goal",label:"GOAL!",name:state.paddles?.[id]?.name??""};
  }else{
   const labels:Record<string,{kind:NativeEffect["kind"];label:string;priority:number}>={
    finish:{kind:"finish",label:"FINISH!",priority:5},final_lap:{kind:"lap",label:"FINAL LAP",priority:4},
    item_hit:{kind:"hit",label:"HIT!",priority:3},blue_shell:{kind:"hit",label:"IMPACT!",priority:3},lightning:{kind:"hit",label:"LIGHTNING!",priority:3},
    rocket_start:{kind:"boost",label:"ROCKET START",priority:2},mini_turbo:{kind:"boost",label:"TURBO!",priority:2},boost_pad:{kind:"boost",label:"BOOST!",priority:2},trick:{kind:"boost",label:"TRICK!",priority:2},
    lap:{kind:"lap",label:"LAP COMPLETE",priority:1}
   };
   const fresh=events.filter(e=>e.seq>seq&&labels[e.kind]&&state.racers?.some(r=>r.playerId===e.playerId&&!r.isBot));
   fresh.sort((a,b)=>labels[b.kind].priority-labels[a.kind].priority||b.seq-a.seq);
   const e=fresh[0];if(e){const meta=labels[e.kind];effect={kind:meta.kind,label:meta.label,name:state.racers?.find(r=>r.playerId===e.playerId)?.name??""}}
  }
  seq=high;scores={...currentScores};
  if(!effect)return null;
  if(input.now-lastAt<550&&effect.kind!=="goal"&&effect.kind!=="finish")return null;
  lastAt=input.now;return effect;
 };
}
// P24: decorative transitions only; never delay play or expose timing cues.
export type RoundBanner="intro"|"three"|"two"|"one"|"go"|"finish";
export function createRoundBannerTracker(){
 let key="",previous="",count=4,finished=false;
 return (s:CueInput):RoundBanner|null=>{
  if(!s.active||!s.key){key="";previous="";return null}
  const changed=key!==s.key;
  if(changed){key=s.key;previous="";count=4;finished=false}
  const prev=previous;previous=s.phase;
  const safe=(!quiet.has(s.gameId)||s.gameId==="nangman-ten")&&(s.gameId.startsWith("nangman-")||s.gameId==="tap-race")&&s.gameId!=="nangman-fire";
  if(!safe)return null;
  if(s.phase==="round_intro"&&prev!=="round_intro")return "intro";
  if(s.phase==="countdown"&&s.remainingMs!==null){
   const n=Math.ceil(s.remainingMs/1000);
   if(n>=1&&n<=3&&n<count){count=n;return n===3?"three":n===2?"two":"one"}
  }
  if(s.phase==="playing"&&!changed&&["round_intro","countdown"].includes(prev))return "go";
  if(["locked","result","scoreboard","finished"].includes(s.phase)&&!finished){
   finished=true;
   if(!changed&&prev==="playing")return "finish";
  }
  return null;
 };
}
// Musical stingers use the game's own key and rhythmic character, not a single generic jingle.
const cueStyles:Record<string,[number,number,OscillatorType]> = {
 "nangman-ten":[65,.095,"sine"],"tap-race":[57,.085,"triangle"],"nangman-mole":[64,.07,"sine"],"nangman-numbers":[67,.10,"triangle"],
 "nangman-odd":[57,.14,"sine"],"nangman-stack":[48,.115,"triangle"],"nangman-lemon":[67,.09,"sine"],
 "nangman-lines":[53,.08,"triangle"],"nangman-rps":[62,.105,"triangle"],"nangman-parity":[64,.13,"sine"],
 "nangman-direction":[59,.075,"triangle"],"nangman-color":[72,.12,"sine"],"air-hockey":[62,.095,"triangle"]
};
export function gameCueNotes(cue:Cue,gameId:string,count=3):[number,number,number,number][]|null{
 const [root,beat]=cueStyles[gameId]??[60,.11,"triangle"];
 const note=(m:number,t:number,d:number,g:number):[number,number,number,number]=>[440*Math.pow(2,(m-69)/12),t,d,g];
 const minor=["tap-race","nangman-stack","nangman-lines","nangman-odd","nangman-direction"].includes(gameId);
 const chord=(offset:number,t:number,d:number,g:number)=>[0,minor&&offset===0?3:4,7,12].map(i=>note(root+offset+i,t,d,g));
 if(cue==="ready")return [...chord(-12,0,.24,.028),...chord(0,beat*2,.32,.032)];
 if(cue==="tick"){const n=Math.max(1,Math.min(3,count));return [note(root-12+(3-n)*5,0,.13,.068),note(root+(3-n)*5,0,.095,.03)]}
 if(cue==="start")return [...chord(0,0,.27,.038),...chord(7,beat,.25,.030),...chord(12,beat*2,.38,.035)];
 if(cue==="turbo")return [note(root-12,0,.16,.025),note(root,0,.16,.035),note(root+7,.08,.22,.035),note(root+12,.15,.24,.035)];
 if(cue==="impact")return [note(root-12,0,.16,.045),note(root-18,0,.21,.03)];
 if(cue==="lap"||cue==="combo")return [...chord(0,0,.18,.03),...chord(12,beat,.32,.035)];
 if(cue==="success")return [note(root+7,0,.095,.045),note(root+12,beat*.55,.13,.035)];
 if(cue==="miss")return [note(root,0,.13,.038),note(root-3,beat*.5,.15,.027)];
 if(cue==="finish"&&cueStyles[gameId])return [...chord(-12,0,.30,.025),...chord(5,beat*2,.35,.026),...chord(12,beat*4,.60,.032)];
 return null;
}
// Read only the public scoreboard. Ignore ties, initial leaders and stale snapshots.
export function createOvertakeTracker(){
 let key="",leader="",lastAt=-Infinity;
 return (roundKey:string,phase:string,gameId:string,snapshot:unknown,now:number):boolean=>{
  if(!roundKey||phase!=="playing"||!["tap-race","air-hockey"].includes(gameId)){key="";leader="";return false}
  const s=(snapshot??{}) as {tapsByPlayer?:Record<string,number>;scoresByPlayer?:Record<string,number>};
  const scores=Object.entries(gameId==="tap-race"?s.tapsByPlayer??{}:s.scoresByPlayer??{}).sort((a,b)=>b[1]-a[1]);
  const current=scores.length>1&&scores[0][1]>scores[1][1]?scores[0][0]:"";
  if(key!==roundKey){key=roundKey;leader=current;lastAt=-Infinity;return false}
  if(!current)return false;
  const changed=!!leader&&leader!==current;leader=current;
  if(changed&&now-lastAt>=1800){lastAt=now;return true}
  return false;
 };
}
// A combo is consecutive confirmed successful attempts by ONE player, not total room scores.
export function createComboTracker(){
 let key="",lastAt=-Infinity;
 const players=new Map<string,{score:number;attempts:number;mistakes:number;streak:number}>();
 return (roundKey:string,gameId:string,phase:string,snapshot:unknown,now:number):number=>{
  if(!roundKey||phase!=="playing"||!["nangman-mole","nangman-numbers","nangman-stack","nangman-lemon"].includes(gameId)){key="";players.clear();return 0}
  if(!snapshot)return 0;
  const entries=(snapshot as {entries?:{id:string;score:number;attempts?:number;mistakes?:number}[]}).entries??[];
  const fresh=key!==roundKey;if(fresh){key=roundKey;players.clear();lastAt=-Infinity}
  let best=0;
  for(const e of entries){
   const old=players.get(e.id),attempts=e.attempts??e.score+(e.mistakes??0),mistakes=e.mistakes??0;
   const next={score:e.score,attempts,mistakes,streak:old?.streak??0};
   if(old&&attempts!==old.attempts){
    if(attempts===old.attempts+1&&e.score>old.score&&mistakes===old.mistakes){
     next.streak++;if(next.streak%3===0)best=Math.max(best,next.streak);
    }else next.streak=0; // ambiguous/coalesced updates never invent a combo
   }
   players.set(e.id,next);
  }
  if(best&&now-lastAt>=1400){lastAt=now;return best}
  return 0;
 };
}
export function kartEngineMix(snapshot:unknown):{hz:number;gain:number;cutoff:number}|null{
 const racers=((snapshot??{}) as {racers?:{isBot:boolean;finished:boolean;speed:number;boostActive:boolean}[]}).racers??[];
 const active=racers.filter(r=>!r.isBot&&!r.finished&&Number.isFinite(r.speed));
 if(!active.length)return null;
 const speed=Math.min(1.3,active.reduce((n,r)=>n+Math.max(0,r.speed),0)/active.length/900);
 const boost=active.some(r=>r.boostActive);
 return {hz:48+speed*105+(boost?14:0),gain:.012+speed*.020,cutoff:180+speed*430+(boost?90:0)};
}
export function nativeAccent(cue:Cue):{from:number;to:number;duration:number;gain:number}|null{
 if(cue==="turbo")return {from:100,to:540,duration:.28,gain:.065};
 if(cue==="impact")return {from:220,to:42,duration:.20,gain:.095};
 if(cue==="lap")return {from:260,to:520,duration:.16,gain:.045};
 return null;
}
export function announcerPhrase(cue:Cue,count:number):string|null{
 return cue==="ready"?"Ready!":cue==="tick"?(count===3?"Three!":count===2?"Two!":count===1?"One!":null):cue==="start"?"Go!":null;
}
export function mountNangmanCues(client:HostSocketClient):()=>void{
 let context:AudioContext|null=null;
 let state:HostAppState=client.getState();
 const tracker=createCueTracker();
 const gameplay=createGameplayCueTracker();
 const native=createNativeEffectTracker();
 const bannerTrack=createRoundBannerTracker();
 const overtake=createOvertakeTracker();
 const combo=createComboTracker();
 const banner=document.createElement("div");
 banner.id="na-round-banner";banner.hidden=true;banner.setAttribute("aria-hidden","true");
 banner.style.cssText="position:fixed;z-index:999;top:4%;left:50%;transform:translateX(-50%);max-width:70vw;pointer-events:none;text-align:center;color:#fff5d8;background:linear-gradient(120deg,#172d29f5,#324a40f5);border:1px solid #f5ce81;border-radius:14px;padding:9px 28px;box-shadow:0 5px 24px #0005;font:900 clamp(22px,3vw,46px) system-ui;letter-spacing:.04em";
 const bannerTitle=document.createElement("div"),bannerCaption=document.createElement("div");
 bannerCaption.style.cssText="font:700 clamp(11px,1.2vw,17px) system-ui;letter-spacing:0;color:#d6e6d8;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
 banner.append(bannerTitle,bannerCaption);document.body.append(banner);
 // Short, bounded depth accents. No full-screen flashing or continuous overlay work.
 const fx=document.createElement("div");fx.id="na-depth-fx";fx.setAttribute("aria-hidden","true");
 fx.style.cssText="position:fixed;inset:0;overflow:hidden;pointer-events:none;z-index:998;perspective:700px";document.body.append(fx);
 function clearFx(){for(const child of [...fx.children]){child.getAnimations().forEach(a=>a.cancel());child.remove()}}
 function burst(kind:"go"|"finish"|"goal"|"boost"|"hit"|"lap"){
  clearFx();if(document.hidden||window.matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const colors=kind==="hit"?["#ff9e72","#ffcf93"]:kind==="boost"?["#6ee6df","#d4fff4"]:["#f7cf7b","#fff2bc","#8be8ba"];
  const count=kind==="finish"||kind==="goal"?14:8;
  for(let i=0;i<count;i++){
   const p=document.createElement("i"),angle=2*Math.PI*i/count;
   p.style.cssText="position:absolute;left:50%;top:"+(kind==="go"?"9%":"82%")+";width:"+(kind==="finish"?12:8)+"px;height:"+(kind==="finish"?22:16)+"px;background:"+colors[i%colors.length]+";border-radius:2px;box-shadow:0 0 8px "+colors[i%colors.length];
   fx.append(p);
   const x=Math.cos(angle)*(100+i%4*35),y=Math.sin(angle)*(45+i%3*14);
   const anim=p.animate([{opacity:.9,transform:"translate3d(0,0,0) scale(.5) rotate(0deg)"},{opacity:0,transform:"translate3d("+x+"px,"+y+"px,70px) scale(1.1) rotate("+(100+i*31)+"deg)"}],{duration:500+i%3*80,easing:"cubic-bezier(.15,.6,.4,1)"});
   anim.onfinish=()=>p.remove();anim.oncancel=()=>p.remove();
  }
 }
 let bannerTimer=0,bannerKey="",driftFanfareKey="";
 function clearBanner(){window.clearTimeout(bannerTimer);banner.hidden=true;banner.getAnimations().forEach(a=>a.cancel())}
 function showBanner(kind:RoundBanner,title:string){
  clearBanner();banner.dataset.phase=kind;
  bannerTitle.textContent={intro:"GET READY",three:"3",two:"2",one:"1",go:"GO!",finish:"ROUND CLEAR"}[kind];
  bannerCaption.textContent=title;
  banner.style.borderColor=kind==="go"?"#8be8ba":kind==="one"?"#ffab82":"#f5ce81";
  banner.hidden=false;
  if(kind==="go"||kind==="finish")burst(kind);
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)banner.animate([{opacity:0,transform:"translateX(-50%) translateY(-10px)"},{opacity:1,transform:"translateX(-50%) translateY(0)"}],{duration:140,easing:"ease-out"});
  bannerTimer=window.setTimeout(clearBanner,kind==="intro"?800:kind==="go"?420:kind==="finish"?800:650);
 }
 const overlay=document.createElement("div");
 overlay.id="na-native-effect";overlay.hidden=true;overlay.setAttribute("aria-hidden","true");
 overlay.style.cssText="position:fixed;z-index:1000;bottom:10%;left:50%;transform:translateX(-50%);max-width:75vw;pointer-events:none;text-align:center;border:2px solid #f7cf7b;border-radius:18px;padding:12px 28px;background:#102432ed;color:#fff4d2;box-shadow:0 8px 34px #0006;font:900 clamp(24px,4vw,64px) system-ui;letter-spacing:.04em";
 const label=document.createElement("div"),name=document.createElement("div");
 name.style.cssText="font:700 clamp(14px,1.6vw,24px) system-ui;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#f9dfab";
 overlay.append(label,name);document.body.append(overlay);
 let effectTimer=0;
 const clearEffect=()=>{clearTimeout(effectTimer);overlay.hidden=true;overlay.getAnimations().forEach(a=>a.cancel())};
 function showEffect(e:NativeEffect){
  clearEffect();overlay.dataset.effect=e.kind;label.textContent=e.label;name.textContent=e.name;
  overlay.style.borderColor=e.kind==="hit"?"#ff9e72":e.kind==="boost"?"#72e6e2":"#f7cf7b";
  overlay.hidden=false;
  burst(e.kind);
  if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)overlay.animate([{opacity:0,transform:"translateX(-50%) translateY(12px)"},{opacity:1,transform:"translateX(-50%) translateY(0)"}],{duration:180,easing:"ease-out"});
  effectTimer=window.setTimeout(clearEffect,e.kind==="goal"||e.kind==="finish"?1350:900);
 }
 const voices=new Set<AudioScheduledSourceNode>();
 let spoken:SpeechSynthesisUtterance|null=null;
 let speechTimer=0;
 let noise:AudioBuffer|null=null;
 let crowdAt=-Infinity;
 const cancelSpeech=()=>{window.clearTimeout(speechTimer);if(spoken){spoken=null;try{window.speechSynthesis.cancel()}catch{}}};
 function announce(cue:Cue,count:number){
  const phrase=announcerPhrase(cue,count);
  if(!phrase||typeof SpeechSynthesisUtterance==="undefined"||!window.speechSynthesis||readHostSoundEffectsVolume()===0)return;
  // Local English voice only; never request a remote speech service or queue a stale count.
  const voice=window.speechSynthesis.getVoices().find(v=>v.localService&&/^en(-|_)/i.test(v.lang));
  if(!voice)return;
  cancelSpeech();const u=new SpeechSynthesisUtterance(phrase);spoken=u;
  u.voice=voice;u.lang=voice.lang;u.rate=1.18;u.pitch=.88;u.volume=Math.min(.85,readHostSoundEffectsVolume()*.85);
  const ended=()=>{if(spoken===u){spoken=null;window.clearTimeout(speechTimer)}};
  u.onend=ended;u.onerror=ended;
  speechTimer=window.setTimeout(()=>{if(spoken===u)cancelSpeech()},cue==="ready"?780:620);
  try{window.speechSynthesis.speak(u)}catch{cancelSpeech()}
 }
 // A short synthetic crowd wash plus irregular claps, mixed through the existing SFX volume bus.
 function crowd(kind:"goal"|"finish"|"overtake"){
  if(!context||context.state!=="running"||readHostSoundEffectsVolume()===0||performance.now()-crowdAt<1300)return;
  crowdAt=performance.now();const a=context,t=a.currentTime+.025;
  if(!noise){noise=a.createBuffer(1,Math.ceil(a.sampleRate*1.5),a.sampleRate);const d=noise.getChannelData(0);let seed=4271;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=seed/2147483648-1}}
  const hit=(start:number,duration:number,hz:number,level:number,pan:number,wash=false)=>{
   const src=a.createBufferSource(),filter=a.createBiquadFilter(),g=a.createGain(),p=a.createStereoPanner();src.buffer=noise;filter.type="bandpass";filter.frequency.value=hz;filter.Q.value=wash ? .8:.65;p.pan.value=pan;
   g.gain.setValueAtTime(.0001,start);g.gain.linearRampToValueAtTime(level,start+(wash ? .12:.007));g.gain.exponentialRampToValueAtTime(.0001,start+duration);
   src.connect(filter);filter.connect(g);g.connect(p);p.connect(a.destination);voices.add(src);src.onended=()=>{voices.delete(src);src.disconnect();filter.disconnect();g.disconnect();p.disconnect()};
   src.start(start,0);src.stop(start+duration+.01);
  };
  const duration=kind==="overtake" ? .7:1.15;
  for(let i=0;i<3;i++)hit(t+i*.035,duration,[520,920,1450][i],kind==="overtake" ? .022:.036,(i-1)*.55,true);
  for(let i=0;i<(kind==="overtake"?6:11);i++)hit(t+.05+i*.075+(i%3)*.016,.11,1800+i%4*310,.035,(i%5-2)*.35);
 }
 // One shared low engine bed follows the average human kart speed; no per-kart voices.
 let engine:{low:OscillatorNode;high:OscillatorNode;filter:BiquadFilterNode;gain:GainNode}|null=null;
 let engineAt=-Infinity;
 function stopEngine(){
  if(!engine)return;
  const e=engine;engine=null;
  for(const o of [e.low,e.high]){try{o.stop()}catch{}o.disconnect()}
  e.filter.disconnect();e.gain.disconnect();
 }
 function updateEngine(snapshot:unknown){
  const mix=kartEngineMix(snapshot);
  if(!mix||!context||context.state!=="running"||readHostSoundEffectsVolume()===0){stopEngine();return}
  if(performance.now()-engineAt<90&&engine)return;
  engineAt=performance.now();const a=context,t=a.currentTime;
  if(!engine){
   const low=a.createOscillator(),high=a.createOscillator(),filter=a.createBiquadFilter(),gain=a.createGain();
   low.type="triangle";high.type="sawtooth";filter.type="lowpass";filter.Q.value=.6;gain.gain.value=0;
   low.frequency.value=mix.hz;high.frequency.value=mix.hz*2.01;filter.frequency.value=mix.cutoff;
   low.connect(filter);high.connect(filter);filter.connect(gain);gain.connect(a.destination);low.start();high.start();
   engine={low,high,filter,gain};
  }
  engine.low.frequency.setTargetAtTime(mix.hz,t,.09);engine.high.frequency.setTargetAtTime(mix.hz*2.01,t,.09);
  engine.filter.frequency.setTargetAtTime(mix.cutoff,t,.12);engine.gain.gain.setTargetAtTime(mix.gain,t,.09);
 }
 const stop=()=>{for(const voice of voices){try{voice.stop()}catch{}}voices.clear()};
 const unlock=()=>{
  if(!context){try{context=new AudioContext()}catch{return}}
  if(context.state==="suspended")void context.resume().catch(()=>{});
 };
 const events=["pointerdown","keydown","touchstart"] as const;
 events.forEach(e=>window.addEventListener(e,unlock,{passive:true}));
 function play(cue:Cue,gameId:string,count=3){
  if(!context||context.state!=="running"||readHostSoundEffectsVolume()===0)return;
  const audio=context;
  if(cue==="finish"||cue==="goal"||cue==="start"||cue==="reveal"||cue==="ready")window.dispatchEvent(new CustomEvent("nangman-music-duck",{detail:cue==="finish"?1200:cue==="goal"?700:420}));
  stop();
  announce(cue,count);
  const now=audio.currentTime+.015;
  // A compact ascending start and a harmonized finish, with soft envelopes.
  const notes: [number,number,number,number][] = gameCueNotes(cue,gameId,count) ?? (cue==="tick"?[[392,0,.085,.065]]:
   cue==="start"?[[392,0,.11,.075],[523.25,.10,.13,.075],[783.99,.20,.23,.065]]:
   cue==="milestone"?[[659.25,0,.08,.055],[987.77,.065,.14,.045]]:
   cue==="reveal"?[[440,0,.10,.04],[554.37,.08,.10,.04],[659.25,.16,.16,.045]]:
   cue==="advance"?[[523.25,0,.085,.045],[698.46,.07,.13,.045]]:
   cue==="goal"?[[392,0,.16,.075],[587.33,.08,.18,.075],[783.99,.16,.28,.07],[293.66,.16,.28,.04],[987.77,.25,.28,.04]]:
   [[523.25,0,.15,.065],[659.25,.12,.15,.065],[783.99,.24,.24,.065],
    [261.63,.0,.32,.045],[392,.0,.32,.027],[329.63,.0,.32,.025],
    [196,.24,.29,.04],[493.88,.24,.29,.03],[698.46,.24,.29,.03],
    [261.63,.46,.56,.043],[523.25,.46,.56,.032],[659.25,.46,.56,.033],[783.99,.46,.56,.035],[1046.5,.46,.56,.05],[1174.66,.46,.46,.019]]);
  for(const [frequency,offset,duration,level] of notes){
   const o=audio.createOscillator(),g=audio.createGain(),t=now+offset;
   o.type=cue==="tick"||cue==="miss"?"sine":cueStyles[gameId]?.[2]??(frequency<300?"sine":"triangle");o.frequency.setValueAtTime(frequency,t);
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   o.connect(g);g.connect(audio.destination); // existing host effects bus controls output
   voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};
   o.start(t);o.stop(t+duration+.01);
  }
  const accent=nativeAccent(cue);
  if(accent){const o=audio.createOscillator(),g=audio.createGain(),t=now;o.type=cue==="turbo"?"triangle":"sine";o.frequency.setValueAtTime(accent.from,t);o.frequency.exponentialRampToValueAtTime(accent.to,t+accent.duration*.85);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(accent.gain,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+accent.duration);o.connect(g);g.connect(audio.destination);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};o.start(t);o.stop(t+accent.duration+.01)}
  // A low, short swept transient adds physical impact without external audio assets.
  if(cue==="start"||cue==="goal"||cue==="finish"||cue==="reveal"){
   const o=audio.createOscillator(),g=audio.createGain(),t=now;
   o.type="sine";o.frequency.setValueAtTime(cue==="goal"?165:125,t);o.frequency.exponentialRampToValueAtTime(46,t+.13);
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.085,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.16);
   o.connect(g);g.connect(audio.destination);voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};o.start(t);o.stop(t+.17);
  }
 }
 function sync(){
  const room=state.room,r=room?.currentRound;
  if(!state.connected||!r||room?.pausedBy||document.hidden){stopEngine();cancelSpeech();overtake("","","",null,performance.now());combo("","","",null,performance.now());clearFx();clearBanner();bannerTrack({key:"",gameId:"",phase:"",remainingMs:null,active:false});bannerKey="";clearEffect();native({key:"",gameId:"",phase:"",active:false,state:null,now:performance.now()});gameplay({key:"",gameId:"",phase:"",active:false,state:null,now:performance.now()});stop();return}
  const remaining=r.phaseEndsAt===null?null:Math.max(0,r.phaseEndsAt-client.getServerTime());
  const roundKey=room!.code+":"+r.roundNumber+":"+r.gameId;
  if(bannerKey!==roundKey){cancelSpeech();clearFx();clearBanner();clearEffect();bannerKey=roundKey}
  if(readHostSoundEffectsVolume()===0)cancelSpeech();
  const input={key:roundKey,gameId:r.gameId,phase:r.phase,remainingMs:remaining,active:true};
  const transition=bannerTrack(input);
  if(transition)showBanner(transition,room!.availableGames.find(g=>g.id===r.gameId)?.displayName??"");
  else if(r.phase==="playing"&&banner.dataset.phase!=="go")clearBanner();
  const trackedCue=tracker(input);
  const driftFinish=r.gameId==="drift-racer"&&!!r.nangmanResult&&driftFanfareKey!==roundKey;
  if(driftFinish)driftFanfareKey=roundKey;
  const cue=driftFinish?"finish":trackedCue;
  const actionCue=gameplay({key:room!.code+":"+r.roundNumber+":"+r.gameId,gameId:r.gameId,phase:r.phase,active:true,state:state.game?.gameId===r.gameId&&state.game.roundNumber===r.roundNumber?state.game.state:null,now:performance.now()});
  const snapshot=state.game?.gameId===r.gameId&&state.game.roundNumber===r.roundNumber?state.game.state:null;
  if(r.gameId==="drift-racer"&&r.phase==="playing")updateEngine(snapshot);else stopEngine();
  const effect=native({key:room!.code+":"+r.roundNumber+":"+r.gameId,gameId:r.gameId,phase:r.phase,active:true,state:snapshot,now:performance.now()});
  if(!["playing","locked"].includes(r.phase))clearEffect();
  if(effect){showEffect(effect);if(r.gameId==="drift-racer"&&readHostSoundEffectsVolume()>0)window.dispatchEvent(new CustomEvent("nangman-music-duck",{detail:effect.kind==="finish"?1200:effect.kind==="hit"?500:300}))}
  const passed=overtake(roundKey,r.phase,r.gameId,snapshot,performance.now());
  const streak=combo(roundKey,r.gameId,r.phase,snapshot,performance.now());
  if(cue)play(cue,r.gameId,remaining===null?3:Math.ceil(remaining/1000));
  else if(effect?.kind==="goal")play("goal",r.gameId);
  else if(effect?.kind==="boost")play("turbo",r.gameId);
  else if(effect?.kind==="hit")play("impact",r.gameId);
  else if(effect?.kind==="lap")play("lap",r.gameId);
  else if(streak){showEffect({kind:"boost",label:streak+" COMBO!",name:"연속 성공"});play("combo",r.gameId)}
  else if(actionCue&&r.gameId!=="nangman-fire")play(actionCue,r.gameId);
  if(effect?.kind==="goal"||effect?.kind==="finish")crowd(effect.kind);
  else if(cue==="finish"&&!quiet.has(r.gameId)&&r.gameId!=="nangman-fire")crowd("finish");
  else if(passed)crowd("overtake");
 }
 const unsub=client.subscribe(s=>{state=s;sync()});
 const timer=window.setInterval(sync,100);
 const hide=()=>{if(document.hidden){stopEngine();cancelSpeech();stop();clearFx();clearEffect();clearBanner()}};
 document.addEventListener("visibilitychange",hide);
 return()=>{unsub();clearInterval(timer);stopEngine();cancelSpeech();stop();clearEffect();clearBanner();banner.remove();overlay.remove();clearFx();fx.remove();events.forEach(e=>window.removeEventListener(e,unlock));document.removeEventListener("visibilitychange",hide);void context?.close().catch(()=>{})};
}
