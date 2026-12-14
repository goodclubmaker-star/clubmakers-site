import type {HostGame,HostGameStateSource} from "@open-party-lab/game-core";
import {manifest} from "../manifest.js";
type S={turn:number;stage:string;question:{prompt:string;hint:string;ink?:string;answer?:string;options:{id:string;label:string}[]};entries:{id:string;name:string;score:number;choice?:string;lastPoints?:number}[]};
function mount(root:unknown,source:HostGameStateSource){
 if(!(root instanceof HTMLElement))return()=>{};
 const panel=document.createElement("section");panel.style.cssText="position:absolute;inset:0;overflow:auto;background:#112820;color:#fff5dc;padding:clamp(12px,3vw,48px);box-sizing:border-box;text-align:center;font:600 18px system-ui";
 function el(tag:string,text:string,css=""){const n=document.createElement(tag);n.textContent=text;n.style.cssText=css;return n}
 const header=el("h1","","margin:0;font-size:clamp(22px,3vw,40px)"),hint=el("p",""),prompt=el("div","","font-size:clamp(38px,8vw,110px);font-weight:900;background:#f7f2dc;border-radius:20px;padding:14px;max-width:900px;margin:auto"),options=el("p",""),grid=el("div","","display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:10px;max-width:1300px;margin:auto");
 panel.append(header,hint,prompt,options,grid);root.append(panel);
 const render=(raw:unknown)=>{
  const g=(raw as {game?:{gameId?:string;phase?:string;state?:S}}|null)?.game;if(g?.gameId!==manifest.id||!g.state)return;
  const s=g.state,q=s.question;if(!q)return;
  header.textContent=manifest.displayName+" · "+s.turn+"/3";
  hint.textContent=s.stage==="reveal"?"결과 공개":q.hint;
  prompt.textContent=q.prompt;prompt.style.color=q.ink??"#183b2d";
  options.textContent=q.options.map(o=>o.label+(q.answer===o.id?" ★":"")).join("    ·    ");
  grid.replaceChildren(...[...s.entries].sort((a,b)=>b.score-a.score).map(e=>el("div",e.name+" · "+e.score+"점"+(s.stage==="reveal"?" (+"+(e.lastPoints??0)+")":e.choice!==undefined?" ✓":""),"background:#254638;border-radius:12px;padding:12px;overflow:hidden;text-overflow:ellipsis")));
 };
 const off=source.subscribe(render);render(source.getState());return()=>{off();panel.remove()};
}
export const hostGame:HostGame={id:manifest.id,displayName:manifest.displayName,mountDom:mount};
