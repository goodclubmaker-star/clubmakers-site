import type {ControllerLayoutKey} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Entry={id:string;score:number;attempts:number;lastStep:number;blocks:{left:number;width:number}[];heat:number;direction:string;board:boolean[];lines:number};
type S={stage?:string;step?:number;position?:number;entries?:Entry[]};
type C={state:{player?:{id:string}|null;game?:{phase?:string;state?:unknown}|null};onInput(input:unknown):void};
export const controllerGame={id:manifest.id,layoutKey:"choice" as ControllerLayoutKey,buildLayout({state,onInput}:C){
 const s=(state.game?.state??{}) as S,e=s.entries?.find(p=>p.id===state.player?.id);
 const timing=mode==="stack"||mode==="lemon";
 const active=state.game?.phase==="playing"&&s.stage==="play"&&!!e&&(!timing||e.lastStep!==s.step)&&(mode!=="fire"||e.heat<100)&&(mode!=="lines"||e.attempts<8);
 const send=(action:string,cell?:number)=>onInput({type:"action",action,cell,step:s.step,playerId:state.player?.id??"",sentAt:Date.now()});
 const choices=mode==="lines"?(e?.board??[]).map((filled,i)=>({id:String(i),label:filled?"■":"·",ariaLabel:"칸 "+(i+1)+(filled?" 채워짐":" 비어 있음"),backgroundColor:filled?"#a67926":"#315546",disabled:filled,onSelect:()=>send("fill",i)})):mode==="fire"?["left","right"].map(d=>({id:d,label:d==="left"?"← 왼쪽":"오른쪽 →",disabled:d!==e?.direction,onSelect:()=>send(d)})):[{id:"press",label:mode==="stack"?"블록 놓기":"레몬 짜기",onSelect:()=>send("press")}];
 const base=e?.blocks[e.blocks.length-1];
 return {kind:"choice",title:manifest.displayName,subtitle:timing?(s.step??1)+"/5":mode==="fire"?"좌우로 번갈아 문지르기":"8번의 터치로 줄 지우기",helperText:mode==="stack"?"움직이는 블록을 아래 블록과 맞추세요.":mode==="lemon"?"금색 구간의 중앙에서 누르세요.":mode==="fire"?"화살표 방향으로 문지르거나 버튼을 누르세요.":"빈칸을 채워 가로 또는 세로 한 줄을 완성하세요.",disabled:!active,gridColumns:mode==="lines"?4:mode==="fire"?2:undefined,choices,meter:timing?{position:s.position??0,target:mode==="stack"&&base?base.left/Math.max(1,100-base.width)*100:70,blocks:mode==="stack"?e?.blocks:undefined}:mode==="fire"?{position:e?.heat??0,heat:true}:undefined,swipe:mode==="fire"&&active?(d:string)=>send(d):undefined,stats:[{label:"점수",value:String(e?.score??0)},{label:mode==="lines"?"남은 터치":mode==="fire"?"불꽃":mode==="stack"?"쌓은 블록":"시도",value:mode==="lines"?String(8-(e?.attempts??0)):mode==="fire"?(e?.heat??0)+"%":mode==="stack"?String(Math.max(0,(e?.blocks.length??1)-1)):String(e?.attempts??0)}]};
}} as const;
