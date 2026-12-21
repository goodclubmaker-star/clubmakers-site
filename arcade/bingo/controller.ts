import type {ControllerLayoutKey} from "@open-party-lab/game-core";
import {manifest} from "../manifest.js";
type Entry={id:string;name:string;marked:number;lines:number;near:number};
type State={called?:number[];card?:number[];entries?:Entry[];winners?:string[];turnPlayerId?:string|null;turn?:number;turnSeconds?:number};
type C={state:{player?:{id:string}|null;game?:{phase?:string;state?:unknown}|null};onInput(input:unknown):void};
const label=(n:number)=>["B","I","N","G","O"][Math.floor((n-1)/15)]+" "+n;
export const controllerGame={id:manifest.id,layoutKey:"choice" as ControllerLayoutKey,buildLayout({state,onInput}:C){
 const s=(state.game?.state??{}) as State,called=new Set(s.called??[]),last=s.called?.at(-1);
 const id=state.player?.id,e=s.entries?.find(p=>p.id===id),won=!!id&&s.winners?.includes(id);
 const ended=(s.winners?.length??0)>0;
 const active=state.game?.phase==="playing"&&!ended&&id===s.turnPlayerId,player=s.entries?.find(p=>p.id===s.turnPlayerId)?.name??"참가자";
 return {kind:"choice",title:manifest.displayName,subtitle:won?"빙고! 축하합니다":ended?"빙고 종료":active?"내 차례! 번호 하나를 선택하세요":player+"님의 차례",helperText:(last?"최근 번호 "+label(last)+" · ":"")+"차례당 "+(s.turnSeconds??20)+"초 · 한 줄 완성 시 승리",gridColumns:5,disabled:!active,
 choices:(s.card??[]).map((n,i)=>{const mark=n===0||called.has(n);return {id:String(i),label:n===0?"FREE":String(n)+(mark?" ✓":""),ariaLabel:n===0?"무료 칸":String(n)+(mark?" 표시 완료":" 미추첨"),backgroundColor:mark?"#217a60":undefined,disabled:mark||!active,onSelect:()=>{if(active&&!mark)onInput({type:"bingo-pick",number:n,turn:s.turn})}}}),
 stats:[{label:"체크",value:(e?.marked??1)+"/25"},{label:"완성에 가까운 줄",value:(e?.near??1)+"/5"},{label:"추첨",value:String(s.called?.length??0)}]};
}} as const;
