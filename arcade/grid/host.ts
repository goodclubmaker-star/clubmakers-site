import type {HostGame,HostGameStateSource} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type S={stage:string;step:number;flash?:string;target?:string;cells:{id:string;label:string;color?:string}[];entries:{name:string;score:number;mistakes:number;finishMs:number|null}[]};
function mount(root:unknown,source:HostGameStateSource){
 if(!(root instanceof HTMLElement))return()=>{};
 const panel=document.createElement("section");panel.style.cssText="position:absolute;inset:0;overflow:auto;background:#112820;color:#fff5dc;padding:clamp(12px,3vw,40px);box-sizing:border-box;text-align:center;font:600 18px system-ui";
 function el(tag:string,text:string,css=""){const n=document.createElement(tag);n.textContent=text;n.style.cssText=css;return n}
 const header=el("h1",manifest.displayName,"margin:0;font-size:clamp(24px,4vw,48px)"),hint=el("p",""),board=el("div","","display:grid;grid-template-columns:repeat("+(mode==="mole"?3:4)+",1fr);gap:8px;max-width:420px;margin:12px auto"),grid=el("div","","display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;max-width:1300px;margin:auto");
 panel.append(header,hint,board,grid);root.append(panel);
 const render=(raw:unknown)=>{
  const g=(raw as {game?:{gameId?:string;phase?:string;state?:S}}|null)?.game;if(g?.gameId!==manifest.id||!g.state)return;
  const s=g.state;const live=g.phase==="playing";
  hint.textContent=!live?["locked","result","scoreboard","finished"].includes(g.phase??"")?"경기 결과":"준비하세요":s.stage==="reveal"?"다음 문제":mode==="memory"&&s.stage==="show"?"빛나는 칸을 기억하세요":"휴대폰으로 터치하세요!";
  board.replaceChildren(...s.cells.map(c=>el("div",c.label||"·","display:grid;place-items:center;min-height:48px;aspect-ratio:1.5;border-radius:10px;font-size:clamp(20px,3vw,36px);background:"+(c.color??(s.flash===c.id?"#a67926":"#315546"))+(s.target===c.id&&s.stage==="reveal"?";outline:4px solid #fff5dc":""))));
  grid.replaceChildren(...[...s.entries].sort((a,b)=>b.score-a.score||a.mistakes-b.mistakes).map(e=>el("div",e.name+" · "+e.score+"점 / 실수 "+e.mistakes+(e.finishMs!==null?" ✓":""),"background:#254638;border-radius:10px;padding:10px;overflow:hidden;text-overflow:ellipsis")));
 };
 const off=source.subscribe(render);render(source.getState());return()=>{off();panel.remove()};
}
export const hostGame:HostGame={id:manifest.id,displayName:manifest.displayName,mountDom:mount};
