import type {ControllerLayoutKey} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Entry={id:string;status:string;ms:number|null};
type Context={state:{player?:{id:string}|null;game?:{phase?:string;state?:unknown}|null};onInput(input:unknown):void};
export const controllerGame={
 id:manifest.id,layoutKey:"tap_mash" as ControllerLayoutKey,
 buildLayout({state,onInput}:Context){
  const g=(state.game?.state??{}) as {cue?:boolean;entries?:Entry[]};
  const e=g.entries?.find(x=>x.id===state.player?.id);
  const playing=state.game?.phase==="playing";
  const done=e?.status==="done"||e?.status==="early";
  const label=e?.status==="early"?"너무 빨랐어요":done?"기록 완료":!playing?"READY · 준비하세요":mode==="reaction"?(g.cue?"지금!":"신호 대기"):"START · 10초라고 느낄 때!";
  const signalTone=done?(e?.status==="early"?"stop":"complete"):!playing?"neutral":mode==="reaction"&&!g.cue?"stop":"go";
  return {kind:"tap_mash",signalTone,title:manifest.displayName,subtitle:label,buttonLabel:label,helperText:mode==="reaction"?"신호 전에 누르면 실격입니다.":"시계 없이 마음속으로 세어 보세요.",disabled:!playing||done||!e,progress:{current:done?1:0,max:1},rows:e?.ms!=null?[{label:"기록",value:(e.ms/1000).toFixed(3)+"초",highlighted:true}]:[],onPress:()=>onInput({type:"tap",playerId:state.player?.id??"",sentAt:Date.now()})};
 }
} as const;
