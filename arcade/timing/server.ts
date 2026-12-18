import {createBaseRoundState, transitionRoundState, roundPhaseDurations, type BaseRoundState, type PlayerInput, type ServerGame, type ServerGameContext} from "@open-party-lab/game-core";
import {manifest, mode} from "../manifest.js";

type Entry = {id:string;name:string;status:"waiting"|"early"|"done";ms:number|null};
type State = BaseRoundState & {cueAt:number;deadline:number;started:number;cue:boolean;entries:Entry[]};
type Public = Omit<State,"cueAt"|"deadline"|"started">;
const isReaction=mode==="reaction";
const instruction=isReaction?"초록 신호가 나오면 바로 누르세요.":"시작 신호부터 마음속으로 10초를 세세요.";
function finish(s:State,c:ServerGameContext):State {
  return transitionRoundState(s,"locked",c.now,{durationMs:roundPhaseDurations.lockedMs,message:"경기 종료"});
}
export const serverGame:ServerGame<State,PlayerInput,Public>={
  manifest,
  createInitialState(c){
    return {...createBaseRoundState("round_intro",c.now,{durationMs:roundPhaseDurations.roundIntroMs,message:instruction}),cueAt:0,deadline:0,started:0,cue:false,entries:c.players.map(p=>({id:p.id,name:p.name,status:"waiting",ms:null}))};
  },
  startRound(s,c){
    const cueAt=c.now+(isReaction?1800+Math.floor(Math.random()*3200):0);
    return transitionRoundState({...s,cueAt,deadline:cueAt+(isReaction?5000:18000),started:c.now,cue:!isReaction},"playing",c.now,{startedAt:c.now,message:isReaction?"아직 누르지 마세요.":"지금부터 10초!"});
  },
  handleInput(s,i,c){
    if(s.phase!=="playing"||i.type!=="tap"||c.now>=s.deadline)return s;
    const e=s.entries.find(p=>p.id===i.playerId);
    if(!e||e.status!=="waiting")return s;
    const early=isReaction&&!s.cue;
    const ms=early?null:Math.max(0,c.now-(isReaction?s.cueAt:s.started));
    const entries=s.entries.map(p=>p.id===i.playerId?{...p,status:early?"early" as const:"done" as const,ms}:p);
    const next={...s,entries,updatedAt:c.now};
    return entries.every(p=>p.status!=="waiting")?finish(next,c):next;
  },
  tick(s,_d,c){
    if(s.phase!=="playing")return s;
    if(c.now>=s.deadline)return finish(s,c);
    if(!s.cue&&c.now>=s.cueAt)return {...s,cue:true,cueAt:c.now,deadline:c.now+5000,updatedAt:c.now,message:"지금 누르세요!"};
    return s;
  },
  isRoundFinished(s){return s.phase==="locked"},
  buildScore(s){
    const entries=s.entries.filter(e=>e.status==="done"&&e.ms!==null);
    const error=(e:Entry)=>isReaction?e.ms!:Math.abs(e.ms!-10000);
    const min=Math.min(...entries.map(error));
    return entries.filter(e=>error(e)===min).map(e=>({playerId:e.id,delta:1,reason:manifest.displayName}));
  },
  toPublicState(s){
    const {cueAt,deadline,started,...publicState}=s;
    // Never expose the planned cue or other players' times while playing.
    return {...publicState,entries:publicState.entries.map(e=>({...e,ms:s.phase==="playing"?null:e.ms}))};
  },
  toControllerStateForPlayer(s,c,id){
    const p=this.toPublicState!(s,c);
    return {...p,entries:p.entries.filter(e=>e.id===id)};
  }
};
