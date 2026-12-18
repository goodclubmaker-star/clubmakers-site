import type {ControllerLayoutKey} from "@open-party-lab/game-core";
import {manifest} from "../manifest.js";
type Entry={id:string;marked:number;lines:number;near:number};
type State={called?:number[];card?:number[];entries?:Entry[];winners?:string[]};
type C={state:{player?:{id:string}|null;game?:{phase?:string;state?:unknown}|null};onInput(input:unknown):void};
const label=(n:number)=>["B","I","N","G","O"][Math.floor((n-1)/15)]+" "+n;
export const controllerGame={id:manifest.id,layoutKey:"choice" as ControllerLayoutKey,buildLayout({state}:C){
 const s=(state.game?.state??{}) as State,called=new Set(s.called??[]),last=s.called?.at(-1);
 const id=state.player?.id,e=s.entries?.find(p=>p.id===id),won=!!id&&s.winners?.includes(id);
 const ended=(s.winners?.length??0)>0;
 return {kind:"choice",title:manifest.displayName,subtitle:won?"빙고! 축하합니다":ended?"추첨 종료":last?"이번 번호 · "+label(last):"추첨을 기다려 주세요",helperText:"번호는 자동으로 표시됩니다 · 가로·세로·대각선 한 줄!",gridColumns:5,disabled:true,
 choices:(s.card??[]).map((n,i)=>{const mark=n===0||called.has(n);return {id:String(i),label:n===0?"FREE":String(n)+(mark?" ✓":""),ariaLabel:n===0?"무료 칸":String(n)+(mark?" 표시 완료":" 미추첨"),backgroundColor:mark?"#217a60":undefined,disabled:false,onSelect:()=>{}}}),
 stats:[{label:"체크",value:(e?.marked??1)+"/25"},{label:"완성에 가까운 줄",value:(e?.near??1)+"/5"},{label:"추첨",value:String(s.called?.length??0)}]};
}} as const;
