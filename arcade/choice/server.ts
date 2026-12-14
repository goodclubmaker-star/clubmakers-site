import {createBaseRoundState,transitionRoundState,roundPhaseDurations,type BaseRoundState,type PlayerInput,type ServerGame,type ServerGameContext} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Option={id:string;label:string};
type Question={prompt:string;hint:string;options:Option[];answer:string;ink?:string};
type Entry={id:string;name:string;score:number;choice?:string;lastPoints?:number};
type State=BaseRoundState&{turn:number;stage:"question"|"reveal";deadline:number;question:Question;entries:Entry[]};
type Public=Omit<State,"question"|"deadline">&{question:Omit<Question,"answer">&{answer?:string}};
type Input=PlayerInput&{choice?:string;turn?:number};
const turns=3;
const pick=<T,>(a:readonly T[]):T=>a[Math.floor(Math.random()*a.length)]!;
const opts=(...labels:string[]):Option[]=>labels.map((label,i)=>({id:String(i),label}));
const colors=[{name:"빨강",hex:"#dc4545"},{name:"파랑",hex:"#3678ed"},{name:"노랑",hex:"#e7bc32"},{name:"초록",hex:"#37a56d"}];
function question():Question{
 if(mode==="rps")return {prompt:"가위 · 바위 · 보",hint:"컴퓨터와 대결! 이기면 2점, 비기면 1점",options:opts("✌ 가위","✊ 바위","✋ 보"),answer:pick(["0","1","2"])};
 if(mode==="parity"){const a=1+Math.floor(Math.random()*30),b=1+Math.floor(Math.random()*30);return {prompt:a+" + "+b+" = ?",hint:"계산 결과가 홀수인지 짝수인지 선택",options:opts("홀수","짝수"),answer:(a+b)%2?"0":"1"}}
 if(mode==="direction"){const left=Math.random()<.5,opposite=Math.random()<.5;return {prompt:left?"⬅":"➡",hint:opposite?"화살표의 반대 방향!":"화살표와 같은 방향!",options:opts("왼쪽","오른쪽"),answer:String(left===opposite?1:0)}}
 const ink=pick(colors),word=pick(colors.filter(c=>c.name!==ink.name));return {prompt:word.name,hint:"글자의 뜻이 아니라 실제 글자색을 고르세요!",options:opts(...colors.map(c=>c.name)),answer:String(colors.indexOf(ink)),ink:ink.hex};
}
function end(s:State,c:ServerGameContext):State{return transitionRoundState(s,"locked",c.now,{durationMs:roundPhaseDurations.lockedMs,message:"경기 종료"})}
function reveal(s:State,c:ServerGameContext):State{
 const entries=s.entries.map(e=>{
  let points=0;
  if(e.choice!==undefined){points=mode==="rps"?e.choice===s.question.answer?1:(Number(e.choice)-Number(s.question.answer)+3)%3===1?2:0:e.choice===s.question.answer?1:0}
  return {...e,score:e.score+points,lastPoints:points};
 });
 return {...s,entries,stage:"reveal",deadline:c.now+1800,updatedAt:c.now,message:"정답 공개"};
}
function publicState(s:State,player?:string):Public{
 const {deadline,question:{answer,...q},...rest}=s;
 const revealed=s.stage==="reveal"||s.phase==="locked"||s.phase==="result"||s.phase==="scoreboard"||s.phase==="finished";
 return {...rest,question:{...q,...(revealed?{answer}:{})},entries:s.entries.map(e=>({...e,choice:revealed||e.id===player?e.choice:e.choice===undefined?undefined:"submitted",lastPoints:revealed?e.lastPoints:undefined}))};
}
export const serverGame:ServerGame<State,Input,Public>={
 manifest,
 createInitialState(c){return {...createBaseRoundState("round_intro",c.now,{durationMs:roundPhaseDurations.roundIntroMs,message:"세 문제에 도전하세요!"}),turn:1,stage:"question",deadline:0,question:question(),entries:c.players.map(p=>({id:p.id,name:p.name,score:0}))}},
 startRound(s,c){return transitionRoundState({...s,deadline:c.now+8000},"playing",c.now,{startedAt:c.now,message:"선택하세요!"})},
 handleInput(s,i,c){
  if(s.phase!=="playing"||s.stage!=="question"||c.now>=s.deadline||i.type!=="choice"||i.turn!==s.turn||!s.question.options.some(o=>o.id===i.choice))return s;
  const e=s.entries.find(p=>p.id===i.playerId);if(!e||e.choice!==undefined)return s;
  const n={...s,entries:s.entries.map(p=>p.id===i.playerId?{...p,choice:i.choice}:p),updatedAt:c.now};
  return n.entries.every(p=>p.choice!==undefined)?reveal(n,c):n;
 },
 tick(s,_d,c){
  if(s.phase!=="playing"||c.now<s.deadline)return s;
  if(s.stage==="question")return reveal(s,c);
  if(s.turn>=turns)return end(s,c);
  return {...s,turn:s.turn+1,stage:"question",question:question(),deadline:c.now+8000,entries:s.entries.map(e=>({...e,choice:undefined,lastPoints:undefined})),updatedAt:c.now,message:"다음 문제"};
 },
 isRoundFinished(s){return s.phase==="locked"},
 buildScore(s){const best=Math.max(0,...s.entries.map(e=>e.score));return best>0?s.entries.filter(e=>e.score===best).map(e=>({playerId:e.id,delta:1,reason:manifest.displayName})):[]},
 toPublicState(s){return publicState(s)},
 toControllerStateForPlayer(s,_c,id){return publicState(s,id)}
};
