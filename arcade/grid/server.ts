import {createBaseRoundState,transitionRoundState,roundPhaseDurations,type BaseRoundState,type PlayerInput,type ServerGame,type ServerGameContext} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Cell={id:string;label:string;color?:string};
type Entry={id:string;name:string;score:number;progress:number;mistakes:number;lastStep:number;finishMs:number|null};
type State=BaseRoundState&{stage:"show"|"play"|"reveal";step:number;deadline:number;started:number;cells:Cell[];sequence:string[];target:string;entries:Entry[]};
type Public=Omit<State,"sequence"|"target"|"deadline"|"started">&{flash?:string;target?:string};
type Input=PlayerInput&{cell?:string;step?:number};
const serial=mode==="numbers"||mode==="memory";
const count=mode==="mole"?9:16;
const turns=mode==="odd"?3:6;
const ids=Array.from({length:count},(_,i)=>String(i));
function shuffle<T>(items:readonly T[]):T[]{const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function board(step:number){
 const target=ids[Math.floor(Math.random()*ids.length)];
 const hues=[135,195,280];const hue=hues[(step-1)%3];
 const labels=shuffle(Array.from({length:count},(_,i)=>String(i+1)));
 const cells=ids.map((id,i)=>({id,label:mode==="numbers"?labels[i]:mode==="mole"&&id===target?"🐹":"",color:mode==="odd"?"hsl("+hue+" 65% "+(id===target?54:45)+"%)":undefined}));
 return {cells,target};
}
function end(s:State,c:ServerGameContext):State{return transitionRoundState(s,"locked",c.now,{durationMs:roundPhaseDurations.lockedMs,message:"경기 종료"})}
function advance(s:State,c:ServerGameContext):State{
 if(s.step>=turns)return end(s,c);
 const step=s.step+1;
 return {...s,...board(step),step,stage:"play",deadline:c.now+(mode==="mole"?2200:7000),updatedAt:c.now,message:"다음 칸"};
}
function expose(s:State):Public{
 const {sequence,target,deadline,started,...rest}=s;
 const flash=mode==="memory"&&s.stage==="show"?sequence[s.step-1]:undefined;
 return {...rest,flash,...(mode==="mole"&&s.stage==="play"?{target}:{}),...(mode==="odd"&&s.stage==="reveal"?{target}:{})};
}
export const serverGame:ServerGame<State,Input,Public>={
 manifest,
 createInitialState(c){return {...createBaseRoundState("round_intro",c.now,{durationMs:roundPhaseDurations.roundIntroMs,message:"준비하세요"}),...board(1),sequence:shuffle(ids).slice(0,5),stage:"show",step:1,deadline:0,started:0,entries:c.players.map(p=>({id:p.id,name:p.name,score:0,progress:0,mistakes:0,lastStep:0,finishMs:null}))}},
 startRound(s,c){return transitionRoundState({...s,stage:mode==="memory"?"show":"play",deadline:c.now+(mode==="memory"?900:mode==="numbers"?35000:mode==="mole"?2200:7000),started:c.now},"playing",c.now,{startedAt:c.now,message:"시작!"})},
 handleInput(s,i,c){
  if(s.phase!=="playing"||s.stage!=="play"||c.now>=s.deadline||i.type!=="grid"||i.step!==s.step||typeof i.cell!=="string"||!ids.includes(i.cell))return s;
  const e=s.entries.find(p=>p.id===i.playerId);if(!e||e.finishMs!==null||(!serial&&e.lastStep===s.step))return s;
  const correct=mode==="numbers"?s.cells.find(x=>x.id===i.cell)?.label===String(e.progress+1):mode==="memory"?s.sequence[e.progress]===i.cell:s.target===i.cell;
  const progress=e.progress+(correct?1:0);
  const finish=serial&&progress===(mode==="numbers"?16:5);
  const entry={...e,progress,score:e.score+(correct?1:0),mistakes:e.mistakes+(correct?0:1),lastStep:s.step,finishMs:finish?c.now-s.started:null};
  const next={...s,entries:s.entries.map(p=>p.id===e.id?entry:p),updatedAt:c.now};
  if(serial&&next.entries.every(p=>p.finishMs!==null))return end(next,c);
  if(!serial&&next.entries.every(p=>p.lastStep===s.step))return {...next,stage:"reveal",deadline:c.now+800};
  return next;
 },
 tick(s,_d,c){
  if(s.phase!=="playing"||c.now<s.deadline)return s;
  if(mode==="memory"&&s.stage==="show"){
   if(s.step<s.sequence.length)return {...s,step:s.step+1,deadline:c.now+900,updatedAt:c.now};
   return {...s,stage:"play",step:s.sequence.length+1,started:c.now,deadline:c.now+18000,updatedAt:c.now,message:"순서대로 누르세요"};
  }
  if(serial)return end(s,c);
  if(s.stage==="play")return {...s,stage:"reveal",deadline:c.now+800,updatedAt:c.now};
  return advance(s,c);
 },
 isRoundFinished(s){return s.phase==="locked"},
 buildScore(s){const eligible=s.entries.filter(e=>e.score>0).sort((a,b)=>b.score-a.score||a.mistakes-b.mistakes||(a.finishMs??Infinity)-(b.finishMs??Infinity));const best=eligible[0];return best?eligible.filter(e=>e.score===best.score&&e.mistakes===best.mistakes&&e.finishMs===best.finishMs).map(e=>({playerId:e.id,delta:1,reason:manifest.displayName})):[]},
 toPublicState(s){return expose(s)},
 toControllerStateForPlayer(s,_c,id){const p=expose(s);return {...p,entries:p.entries.filter(e=>e.id===id)}}
};
