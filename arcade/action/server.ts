import {createBaseRoundState,transitionRoundState,roundPhaseDurations,type BaseRoundState,type PlayerInput,type ServerGame,type ServerGameContext} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Block={left:number;width:number};
type Entry={id:string;name:string;score:number;attempts:number;lastStep:number;blocks:Block[];heat:number;direction:string;board:boolean[];lines:number};
type State=BaseRoundState&{stage:"play"|"reveal";step:number;deadline:number;stepStarted:number;position:number;entries:Entry[]};
type Public=Omit<State,"deadline"|"stepStarted">;
type Input=PlayerInput&{action?:string;step?:number;cell?:number};
const timing=mode==="stack"||mode==="lemon";
const width=40;
const duration=mode==="fire"?20000:mode==="lines"?30000:5000;
function initialBoard(){return [true,false,true,false,false,true,false,true,true,true,false,false,false,false,true,true]}
function finish(s:State,c:ServerGameContext):State{return transitionRoundState(s,"locked",c.now,{durationMs:roundPhaseDurations.lockedMs,message:"경기 종료"})}
function moving(s:State,now:number){const period=Math.max(1400,2600-(s.step-1)*180);const t=((Math.max(0,now-s.stepStarted)%period)/period)*2;return Math.round((t<=1?t:2-t)*100)}
function reveal(s:State,c:ServerGameContext):State{return {...s,stage:"reveal",deadline:c.now+1000,updatedAt:c.now}}
function clearLines(board:boolean[]){
 const complete:number[][]=[];
 for(let n=0;n<4;n++){const row=[0,1,2,3].map(i=>n*4+i),col=[0,1,2,3].map(i=>i*4+n);if(row.every(i=>board[i]))complete.push(row);if(col.every(i=>board[i]))complete.push(col)}
 const cleared=new Set(complete.flat());return {board:board.map((v,i)=>cleared.has(i)?false:v),lines:complete.length};
}
export const serverGame:ServerGame<State,Input,Public>={
 manifest,
 createInitialState(c){return {...createBaseRoundState("round_intro",c.now,{durationMs:roundPhaseDurations.roundIntroMs,message:"준비하세요"}),stage:"play",step:1,deadline:0,stepStarted:0,position:0,entries:c.players.map(p=>({id:p.id,name:p.name,score:0,attempts:0,lastStep:0,blocks:[{left:30,width}],heat:0,direction:"right",board:initialBoard(),lines:0}))}},
 startRound(s,c){return transitionRoundState({...s,deadline:c.now+duration,stepStarted:c.now},"playing",c.now,{startedAt:c.now,message:"시작!"})},
 handleInput(s,i,c){
  if(s.phase!=="playing"||s.stage!=="play"||c.now>=s.deadline||i.type!=="action"||i.step!==s.step)return s;
  const e=s.entries.find(p=>p.id===i.playerId);if(!e)return s;
  let next:Entry;
  if(timing){
   if(i.action!=="press"||e.lastStep===s.step)return s;
   if(mode==="stack"){
    const base=e.blocks[e.blocks.length-1],left=s.position*(100-base.width)/100;
    const overlapLeft=Math.max(left,base.left),overlap=Math.max(0,Math.min(left+base.width,base.left+base.width)-overlapLeft);
    next={...e,lastStep:s.step,attempts:e.attempts+1,blocks:overlap>=3?[...e.blocks,{left:overlapLeft,width:overlap}]:e.blocks,score:e.score+(overlap>=3?Math.round(overlap/width*100):0)};
   }else{
    const points=Math.max(0,100-Math.abs(s.position-70)*5);
    next={...e,lastStep:s.step,attempts:e.attempts+1,score:e.score+points};
   }
  }else if(mode==="fire"){
   if(i.action!==e.direction||e.heat>=100)return s;
   const heat=Math.min(100,e.heat+5);next={...e,heat,score:heat,attempts:e.attempts+1,direction:e.direction==="right"?"left":"right"};
  }else{
   if(i.action!=="fill"||!Number.isInteger(i.cell)||i.cell!<0||i.cell!>=16||e.board[i.cell!]||e.attempts>=8)return s;
   const board=[...e.board];board[i.cell!]=true;const result=clearLines(board);
   next={...e,...result,lines:e.lines+result.lines,score:e.score+result.lines*100,attempts:e.attempts+1};
  }
  const out={...s,entries:s.entries.map(p=>p.id===e.id?next:p),updatedAt:c.now};
  if(timing&&out.entries.every(p=>p.lastStep===s.step))return reveal(out,c);
  if(mode==="fire"&&out.entries.every(p=>p.heat===100)||mode==="lines"&&out.entries.every(p=>p.attempts===8))return finish(out,c);
  return out;
 },
 tick(s,_d,c){
  if(s.phase!=="playing")return s;
  if(c.now>=s.deadline){
   if(!timing)return finish(s,c);
   if(s.stage==="play")return reveal(s,c);
   if(s.step===5)return finish(s,c);
   return {...s,stage:"play",step:s.step+1,stepStarted:c.now,deadline:c.now+duration,position:0,updatedAt:c.now,message:"다음 도전"};
  }
  if(timing&&s.stage==="play"&&c.now-s.updatedAt>=90){const position=moving(s,c.now);return {...s,position,updatedAt:c.now}}
  return s;
 },
 isRoundFinished(s){return s.phase==="locked"},
 buildScore(s){const best=Math.max(0,...s.entries.map(e=>e.score));return best?s.entries.filter(e=>e.score===best).map(e=>({playerId:e.id,delta:1,reason:manifest.displayName})):[]},
 toPublicState(s){const {deadline,stepStarted,...rest}=s;return rest},
 toControllerStateForPlayer(s,_c,id){const {deadline,stepStarted,...rest}=s;return {...rest,entries:rest.entries.filter(e=>e.id===id)}}
};
