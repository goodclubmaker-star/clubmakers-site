import {createBaseRoundState,transitionRoundState,roundPhaseDurations,type BaseRoundState,type PlayerInput,type ServerGame,type ServerGameContext} from "@open-party-lab/game-core";
import {manifest} from "../manifest.js";
type Entry={id:string;name:string;card:number[];marked:number;lines:number;near:number};
type Summary=Omit<Entry,"card">;
type State=BaseRoundState&{deck:number[];called:number[];nextAt:number;entries:Entry[];winners:string[]};
type Public={called:number[];entries:Summary[];winners:string[];card?:number[];drawIntervalMs:number};
const INTERVAL=2200;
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
 return {called:[...s.called],entries:s.entries.map(({card:_card,...e})=>e),winners:[...s.winners],drawIntervalMs:INTERVAL,...(id&&s.entries.some(e=>e.id===id)?{card:[...s.entries.find(e=>e.id===id)!.card]}:{})};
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
  return {...createBaseRoundState("round_intro",c.now,{durationMs:roundPhaseDurations.roundIntroMs,message:"먼저 한 줄을 완성하세요. 번호는 자동 체크됩니다."}),deck:shuffle(range(1,75)),called:[],nextAt:0,entries,winners:[]};
 },
 startRound(s,c){
  return transitionRoundState({...s,nextAt:c.now+INTERVAL},"playing",c.now,{startedAt:c.now,message:"첫 번째 번호를 기다려 주세요."});
 },
 handleInput(s){return s}, // No client-supplied draws, marks, or victory claims.
 tick(s,_d,c){
  if(s.phase!=="playing"||c.now<s.nextAt)return s;
  const n=s.deck[s.called.length];
  if(n===undefined)return transitionRoundState(s,"locked",c.now,{durationMs:roundPhaseDurations.lockedMs,message:"추첨 종료"});
  const called=[...s.called,n],set=new Set(called);
  const entries=s.entries.map(e=>update(e,set)),winners=entries.filter(e=>e.lines>0).map(e=>e.id);
  const next={...s,called,entries,winners,nextAt:c.now+INTERVAL,updatedAt:c.now,message:"번호 "+n};
  return winners.length?transitionRoundState(next,"locked",c.now,{durationMs:roundPhaseDurations.lockedMs,message:"빙고!"}):next;
 },
 isRoundFinished(s){return s.phase==="locked"},
 buildScore(s){return s.winners.map(playerId=>({playerId,delta:1,reason:manifest.displayName}))},
 toPublicState(s){return expose(s)},
 toControllerStateForPlayer(s,_c,id){return expose(s,id)}
};
