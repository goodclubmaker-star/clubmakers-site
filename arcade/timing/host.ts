import type {HostGame,HostGameStateSource} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Entry={id:string;name:string;status:string;ms:number|null};
type Snapshot={game?:{gameId?:string;phase?:string;state?:{cue?:boolean;entries?:Entry[]}}|null};
function mount(root:unknown,source:HostGameStateSource){
 if(!(root instanceof HTMLElement))return ()=>{};
 const panel=document.createElement("section");
 panel.style.cssText="position:absolute;inset:0;overflow:auto;padding:clamp(16px,4vw,60px);background:#112820;color:#fff5dc;font:600 18px system-ui;text-align:center;box-sizing:border-box";
 const heading=document.createElement("h1");heading.textContent=manifest.displayName;heading.style.cssText="font-size:clamp(30px,5vw,66px);margin:0 0 12px";
 const signal=document.createElement("div");signal.setAttribute("role","status");signal.style.cssText="border-radius:24px;padding:24px;font-size:clamp(28px,5vw,64px);margin:10px auto 24px;max-width:850px";
 const grid=document.createElement("div");grid.style.cssText="display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;max-width:1300px;margin:auto";
 panel.append(heading,signal,grid);root.append(panel);
 let lastPhase="",startAt=-Infinity;
 const render=(raw:unknown)=>{
  const g=(raw as Snapshot|null)?.game;if(g?.gameId!==manifest.id)return;
  const playing=g.phase==="playing";const results=["locked","result","scoreboard","finished"].includes(g.phase??"");
  const entries=g.state?.entries??[];
  if(playing&&lastPhase!==g.phase)startAt=performance.now();lastPhase=g.phase??"";
  signal.dataset.timingPhase=results?"result":playing?"playing":"ready";
  signal.textContent=results?"STOP · 결과 발표":!playing?"READY · 준비하세요":mode==="reaction"?(g.state?.cue?"지금!":"신호를 기다리세요"):performance.now()-startAt<700?"START! · 지금부터 10초":"마음속으로 10초";
  signal.style.background=playing&&mode==="reaction"?(g.state?.cue?"#186b39":"#842e35"):"#355345";
  const error=(e:Entry)=>e.ms===null?Infinity:mode==="reaction"?e.ms:Math.abs(e.ms-10000);
  const ordered=results?[...entries].sort((a,b)=>error(a)-error(b)):entries;
  grid.replaceChildren(...ordered.map(e=>{
   const card=document.createElement("div");card.style.cssText="padding:12px;background:#203c32;border:1px solid #7c987a;border-radius:12px;min-width:0";
   const name=document.createElement("div");name.textContent=e.name;name.style.cssText="overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
   const score=document.createElement("strong");score.style.color="#f5ce81";
   score.textContent=e.status==="early"?"실격":results?(e.ms===null?"미참가":(e.ms/1000).toFixed(3)+"초"+(mode==="ten"?" · 오차 "+(error(e)/1000).toFixed(3)+"초":"")):e.status==="done"?"완료":"대기";
   card.append(name,score);return card;
  }));
 };
 const off=source.subscribe(render);render(source.getState());return ()=>{off();panel.remove()};
}
export const hostGame:HostGame={id:manifest.id,displayName:manifest.displayName,mountDom:mount};
