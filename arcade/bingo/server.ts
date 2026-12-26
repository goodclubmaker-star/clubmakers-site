import {createBaseRoundState,transitionRoundState,roundPhaseDurations,type BaseRoundState,type PlayerInput,type ServerGame,type ServerGameContext} from "@open-party-lab/game-core";
import {manifest} from "../manifest.js";
type Entry={id:string;name:string;card:number[];marked:number;lines:number;near:number};
type Summary=Omit<Entry,"card">;
type State=BaseRoundState&{called:number[];turnIndex:number;turn:number;turnEndsAt:number;entries:Entry[];winners:string[]};
type Public={called:number[];entries:Summary[];winners:string[];card?:number[];turnPlayerId:string|null;turn:number;turnEndsAt:number;turnSeconds:number};
const TURN_MS=20_000;
const range=(first:number,n:number)=>Array.from({length:n},(_,i)=>first+i);
function shuffle<T>(values:T[]):T[]{const a=[...values];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
const LINES=[
 ...range(0,5).map(r=>range(r*5,5)),
 ...range(0,5).map(c=>range(0,5).map(r=>r*5+c)),
 [0,6,12,18,24],[4,8,12,16,20]
];
function card():number[]{
 const cols=range(0,5).map(c=>shuffle(range(c*15+1,15)).slice(0,5));
 return range(0,25).map(i=>i===12?0:cols[i%5][Math.floor(i/5)]);
}
function update(e:Entry,called:Set<number>):Entry{
 const marked=(n:number)=>n===0||called.has(n);
 const counts=LINES.map(line=>line.filter(i=>marked(e.card[i])).length);
 return {...e,marked:e.card.filter(marked).length,lines:counts.filter(n=>n===5).length,near:Math.max(...counts)};
}
function expose(s:State,id?:string):Public{
 return {called:[...s.called],entries:s.entries.map(({card:_card,...e})=>e),winners:[...s.winners],turnPlayerId:s.entries[s.turnIndex]?.id??null,turn:s.turn,turnEndsAt:s.turnEndsAt,turnSeconds:TURN_MS/1000,...(id&&s.entries.some(e=>e.id===id)?{card:[...s.entries.find(e=>e.id===id)!.card]}:{})};
}
function nextIndex(s:State,c:ServerGameContext):number{
 for(let i=1;i<=s.entries.length;i++){const index=(s.turnIndex+i)%s.entries.length;if(c.players.some(p=>p.id===s.entries[index].id&&p.connected))return index}
 return s.turnIndex;
}
export const serverGame:ServerGame<State,PlayerInput,Public>={
 manifest,
 createInitialState(c){
  const keys=new Set<string>();
  const entries=c.players.map(p=>{
   let numbers=card();while(keys.has(numbers.join(",")))numbers=card();
   keys.add(numbers.join(","));
   return {id:p.id,name:p.name,card:numbers,marked:1,lines:0,near:1};
  });
  return {...createBaseRoundState("round_intro",c.now,{durationMs:roundPhaseDurations.roundIntroMs,message:"자기 차례에 빙고판의 번호를 선택하세요."}),called:[],turnIndex:0,turn:1,turnEndsAt:0,entries,winners:[]};
 },
 startRound(s,c){
  return transitionRoundState({...s,turnEndsAt:c.now+TURN_MS},"playing",c.now,{startedAt:c.now,message:"첫 번째 참가자의 차례입니다."});
 },
 handleInput(s,input,c){
  const pick=input as PlayerInput&{type?:string;number?:number;turn?:number};
  const e=s.entries[s.turnIndex];
  if(s.phase!=="playing"||c.now>=s.turnEndsAt||!e||pick.type!=="bingo-pick"||pick.playerId!==e.id||pick.turn!==s.turn||!Number.isInteger(pick.number)||!e.card.includes(pick.number!)||pick.number===0||s.called.includes(pick.number!))return s;
  const n=pick.number!,called=[...s.called,n],set=new Set(called);
  const entries=s.entries.map(entry=>update(entry,set)),winners=entries.filter(entry=>entry.lines>0).map(entry=>entry.id);
  const next={...s,called,entries,winners,turnIndex:nextIndex(s,c),turn:s.turn+1,turnEndsAt:c.now+TURN_MS,updatedAt:c.now,message:"번호 "+n};
  return winners.length?transitionRoundState(next,"locked",c.now,{durationMs:roundPhaseDurations.lockedMs,message:"빙고!"}):next;
 },
 tick(s,_d,c){
  if(s.phase!=="playing"||!s.entries.length)return s;
  const current=s.entries[s.turnIndex];
  if(c.now<s.turnEndsAt&&c.players.some(p=>p.id===current?.id&&p.connected))return s;
  const index=nextIndex(s,c);
  // An absent player is skipped; the server never selects a number.
  if(!c.players.some(p=>p.id===s.entries[index]?.id&&p.connected))return s;
  return {...s,turnIndex:index,turn:s.turn+1,turnEndsAt:c.now+TURN_MS,updatedAt:c.now,message:"다음 참가자의 차례"};
 },
 isRoundFinished(s){return s.phase==="locked"},
 buildScore(s){return s.winners.map(playerId=>({playerId,delta:1,reason:manifest.displayName}))},
 toPublicState(s){return expose(s)},
 toControllerStateForPlayer(s,_c,id){return expose(s,id)}
};
