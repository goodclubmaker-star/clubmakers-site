import type {ControllerLayoutKey} from "@open-party-lab/game-core";
import {manifest} from "../manifest.js";
type Q={prompt:string;hint:string;ink?:string;answer?:string;options:{id:string;label:string}[]};
type S={turn?:number;stage?:string;question?:Q;entries?:{id:string;score:number;choice?:string;lastPoints?:number}[]};
type C={state:{player?:{id:string}|null;game?:{phase?:string;state?:unknown}|null};onInput(input:unknown):void};
export const controllerGame={id:manifest.id,layoutKey:"choice" as ControllerLayoutKey,buildLayout({state,onInput}:C){
 const s=(state.game?.state??{}) as S,q=s.question,e=s.entries?.find(p=>p.id===state.player?.id);
 const active=state.game?.phase==="playing"&&s.stage==="question"&&e?.choice===undefined;
 return {kind:"choice",title:q?.prompt??manifest.displayName,accentColor:q?.ink,subtitle:manifest.displayName+" · "+(s.turn??1)+"/3",helperText:q?.hint,disabled:!active,choices:(q?.options??[]).map(o=>({id:o.id,label:o.label,description:e?.choice===o.id?"내 선택":q?.answer===o.id?"정답 / 컴퓨터 선택":undefined,onSelect:()=>onInput({type:"choice",choice:o.id,turn:s.turn,playerId:state.player?.id??"",sentAt:Date.now()})})),stats:[{label:"게임 점수",value:String(e?.score??0)},{label:"상태",value:e?.choice===undefined?"선택 대기":s.stage==="reveal"?"+"+(e.lastPoints??0)+"점":"선택 완료"}]};
}} as const;
