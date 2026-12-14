// Original short synthesized cues. Game clocks and scores remain server-authoritative.
import type { HostSocketClient, HostAppState } from "./hostSocketClient.js";
import { readHostSoundEffectsVolume } from "./audioVolume.js";
export type Cue = "tick" | "start" | "finish" | "milestone" | "reveal" | "advance";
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
   return !changed&&["playing","countdown","round_intro"].includes(previous)?"finish":null;
  }
  if(quiet.has(s.gameId))return null;
  // Preserve existing third-party effects: enhance our games and the original tap race only.
  if(!s.gameId.startsWith("nangman-")&&s.gameId!=="tap-race")return null;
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
 let key="",stage="",step=-1,milestone=-1,lastAt=-Infinity;
 return (input:{key:string;gameId:string;phase:string;active:boolean;state:unknown;now:number}):Cue|null=>{
  const {gameId,phase,active,now}=input;
  if(!active||phase!=="playing"||quiet.has(gameId)){key="";return null}
  const s=(input.state??{}) as {stage?:string;step?:number;turn?:number;entries?:{score?:number}[];tapsByPlayer?:Record<string,number>;targetTaps?:number};
  const currentStage=s.stage??"",currentStep=s.step??s.turn??0;
  let nextMilestone=0;
  if(gameId==="tap-race")nextMilestone=Math.floor(Math.max(0,...Object.values(s.tapsByPlayer??{}))/10);
  else if(gameId==="nangman-fire")nextMilestone=Math.floor(Math.max(0,...(s.entries??[]).map(e=>e.score??0))/25);
  else if(gameId==="nangman-numbers")nextMilestone=Math.floor(Math.max(0,...(s.entries??[]).map(e=>e.score??0))/4);
  else if(gameId==="nangman-lines")nextMilestone=Math.floor(Math.max(0,...(s.entries??[]).map(e=>e.score??0))/100);
  if(key!==input.key){key=input.key;stage=currentStage;step=currentStep;milestone=nextMilestone;lastAt=now;return null}
  const revealed=currentStage==="reveal"&&stage!=="reveal";
  const advanced=currentStep>step&&currentStage!=="reveal";
  const hit=nextMilestone>milestone;
  stage=currentStage;step=currentStep;milestone=Math.max(milestone,nextMilestone);
  if(now-lastAt<250)return null;
  const cue=revealed?"reveal":advanced?"advance":hit?"milestone":null;
  if(cue)lastAt=now;
  return cue;
 };
}
export function mountNangmanCues(client:HostSocketClient):()=>void{
 let context:AudioContext|null=null;
 let state:HostAppState=client.getState();
 const tracker=createCueTracker();
 const gameplay=createGameplayCueTracker();
 const voices=new Set<OscillatorNode>();
 const stop=()=>{for(const voice of voices){try{voice.stop()}catch{}}voices.clear()};
 const unlock=()=>{
  if(!context){try{context=new AudioContext()}catch{return}}
  if(context.state==="suspended")void context.resume().catch(()=>{});
 };
 const events=["pointerdown","keydown","touchstart"] as const;
 events.forEach(e=>window.addEventListener(e,unlock,{passive:true}));
 function play(cue:Cue){
  if(!context||context.state!=="running"||readHostSoundEffectsVolume()===0)return;
  const audio=context;
  stop();
  const now=audio.currentTime+.015;
  // A compact ascending start and a harmonized finish, with soft envelopes.
  const notes: [number,number,number,number][] = cue==="tick"?[[392,0,.085,.065]]:
   cue==="start"?[[392,0,.11,.075],[523.25,.10,.13,.075],[783.99,.20,.23,.065]]:
   cue==="milestone"?[[659.25,0,.08,.055],[987.77,.065,.14,.045]]:
   cue==="reveal"?[[440,0,.10,.04],[554.37,.08,.10,.04],[659.25,.16,.16,.045]]:
   cue==="advance"?[[523.25,0,.085,.045],[698.46,.07,.13,.045]]:
   [[523.25,0,.15,.065],[659.25,.12,.15,.065],[783.99,.24,.24,.065],
    [261.63,.0,.32,.045],[392,.0,.32,.027],[329.63,.0,.32,.025],
    [196,.24,.29,.04],[493.88,.24,.29,.03],[698.46,.24,.29,.03],
    [261.63,.46,.56,.043],[523.25,.46,.56,.032],[659.25,.46,.56,.033],[783.99,.46,.56,.035],[1046.5,.46,.56,.05],[1174.66,.46,.46,.019]];
  for(const [frequency,offset,duration,level] of notes){
   const o=audio.createOscillator(),g=audio.createGain(),t=now+offset;
   o.type="triangle";o.frequency.setValueAtTime(frequency,t);
   g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(level,t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   o.connect(g);g.connect(audio.destination); // existing host effects bus controls output
   voices.add(o);o.onended=()=>{voices.delete(o);o.disconnect();g.disconnect()};
   o.start(t);o.stop(t+duration+.01);
  }
 }
 function sync(){
  const room=state.room,r=room?.currentRound;
  if(!state.connected||!r||room?.pausedBy||document.hidden){gameplay({key:"",gameId:"",phase:"",active:false,state:null,now:performance.now()});stop();return}
  const remaining=r.phaseEndsAt===null?null:Math.max(0,r.phaseEndsAt-client.getServerTime());
  const cue=tracker({key:room!.code+":"+r.roundNumber+":"+r.gameId,gameId:r.gameId,phase:r.phase,remainingMs:remaining,active:true});
  const actionCue=gameplay({key:room!.code+":"+r.roundNumber+":"+r.gameId,gameId:r.gameId,phase:r.phase,active:true,state:state.game?.gameId===r.gameId&&state.game.roundNumber===r.roundNumber?state.game.state:null,now:performance.now()});
  if(cue)play(cue);else if(actionCue)play(actionCue);
 }
 const unsub=client.subscribe(s=>{state=s;sync()});
 const timer=window.setInterval(sync,100);
 const hide=()=>{if(document.hidden)stop()};
 document.addEventListener("visibilitychange",hide);
 return()=>{unsub();clearInterval(timer);stop();events.forEach(e=>window.removeEventListener(e,unlock));document.removeEventListener("visibilitychange",hide);void context?.close().catch(()=>{})};
}
