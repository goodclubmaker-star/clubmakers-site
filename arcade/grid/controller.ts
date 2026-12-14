import type {ControllerLayoutKey} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Entry={id:string;score:number;progress:number;mistakes:number;lastStep:number;finishMs:number|null};
type S={stage?:string;step?:number;flash?:string;target?:string;cells?:{id:string;label:string;color?:string}[];entries?:Entry[]};
type C={state:{player?:{id:string}|null;game?:{phase?:string;state?:unknown}|null};onInput(input:unknown):void};
export const controllerGame={id:manifest.id,layoutKey:"choice" as ControllerLayoutKey,buildLayout({state,onInput}:C){
 const s=(state.game?.state??{}) as S,e=s.entries?.find(p=>p.id===state.player?.id);
 const serial=mode==="numbers"||mode==="memory";
 const active=state.game?.phase==="playing"&&s.stage==="play"&&!!e&&e.finishMs===null&&(serial||e.lastStep!==s.step);
 const title=mode==="numbers"?"다음 숫자 "+((e?.progress??0)+1):mode==="memory"?(s.stage==="show"?"빛나는 칸을 기억하세요":"기억한 순서대로 누르세요"):mode==="mole"?"두더지를 잡으세요!":"다른 색을 찾아요!";
 return {kind:"choice",title:manifest.displayName,subtitle:title,helperText:s.stage==="reveal"?"다음 칸을 준비하세요.":undefined,gridColumns:mode==="mole"?3:4,disabled:!active,choices:(s.cells??[]).map(cell=>({id:cell.id,label:cell.label||(mode==="memory"?"·":" "),ariaLabel:"칸 "+(Number(cell.id)+1),backgroundColor:cell.color??(s.flash===cell.id?"#f5ce81":undefined),disabled:mode==="numbers"&&Number(cell.label)<=(e?.progress??0),onSelect:()=>onInput({type:"grid",cell:cell.id,step:s.step,playerId:state.player?.id??"",sentAt:Date.now()})})),stats:[{label:"정답",value:String(e?.score??0)},{label:"실수",value:String(e?.mistakes??0)},{label:"상태",value:e?.finishMs!=null?"완료":s.stage==="show"?"기억 중":s.stage==="reveal"?"정답 공개":active?"터치하세요":"대기"}]};
}} as const;
