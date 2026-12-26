import type {HostGame,HostGameStateSource} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Entry={id:string;name:string;score:number;mistakes:number;finishMs:number|null};
type S={stage:string;step:number;flash?:string;target?:string;cells:{id:string;label:string;color?:string}[];entries:Entry[]};
function mount(root:unknown,source:HostGameStateSource){
 if(!(root instanceof HTMLElement))return()=>{};
 const panel=document.createElement("section");panel.dataset.arcadeGrid=mode;
 panel.style.cssText="position:absolute;inset:0;overflow:auto;background:radial-gradient(ellipse at 50% 0%,#254f58,#101e30 75%);color:#fff5dc;padding:clamp(10px,2vw,30px);box-sizing:border-box;text-align:center;font:600 18px system-ui";
 function el(tag:string,text:string,css=""){const n=document.createElement(tag);n.textContent=text;n.style.cssText=css;return n}
 const header=el("h1",manifest.displayName,"margin:0;font-size:clamp(26px,4vw,52px);letter-spacing:-.05em");
 const hint=el("p","","margin:6px 0;color:#f5ce81;font-weight:800");
 const board=el("div","","display:grid;grid-template-columns:repeat("+(mode==="mole"?3:4)+",minmax(0,1fr));gap:clamp(5px,1vw,12px);max-width:440px;margin:10px auto 16px;padding:10px;border:1px solid #819cab66;border-radius:18px;background:#101d2b;box-shadow:0 6px 0 #0b1620");
 const grid=el("div","","display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;max-width:1300px;margin:auto");
 panel.append(header,hint,board,grid);root.append(panel);
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 function pop(n:HTMLElement,miss=false){
  if(reduced.matches||typeof n.animate!=="function")return;
  n.getAnimations().forEach(a=>a.cancel());
  n.animate(miss?[{transform:"translateX(-3px)"},{transform:"translateX(3px)"},{transform:"translateX(0)"}]:[{transform:"scale(.88)",opacity:.7},{transform:"scale(1.06)",opacity:1},{transform:"scale(1)",opacity:1}],{duration:240,easing:"ease-out"});
 }
 const cells=new Map<string,HTMLElement>();
 type Card={node:HTMLElement;rank:HTMLElement;name:HTMLElement;score:HTMLElement;meter:HTMLElement;feedback:HTMLElement;previous?:Entry};
 const cards=new Map<string,Card>();
 let boardKey="";
 const max=mode==="numbers"?16:mode==="mole"?6:mode==="memory"?5:3;
 function create(e:Entry):Card{
  const node=el("article","","min-width:0;padding:9px;border:1px solid #819cab66;border-radius:12px;background:linear-gradient(145deg,#294554,#1a2e40)");
  node.dataset.playerId=e.id;
  const rank=el("div","","font-size:11px;color:#f5ce81;font-weight:800");
  const name=el("div",e.name,"overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px");
  const score=el("strong","","display:block;font-size:clamp(20px,2.5vw,32px);color:#fff1c5;font-variant-numeric:tabular-nums");
  const track=el("div","","height:6px;border-radius:4px;background:#101d2b;overflow:hidden;margin:5px 0");
  const meter=el("div","","height:100%;width:0;background:linear-gradient(90deg,#57c8b4,#f5ce81);transition:width .18s ease-out");
  const feedback=el("div","","font-size:12px;min-height:18px;color:#c6e4df");
  track.append(meter);node.append(rank,name,score,track,feedback);grid.append(node);
  return {node,rank,name,score,meter,feedback};
 }
 const render=(raw:unknown)=>{
  const g=(raw as {game?:{gameId?:string;phase?:string;state?:S}}|null)?.game;if(g?.gameId!==manifest.id||!g.state)return;
  const s=g.state,live=g.phase==="playing";panel.dataset.phase=g.phase??"";
  hint.textContent=!live?["locked","result","scoreboard","finished"].includes(g.phase??"")?"경기 결과":"준비하세요":s.stage==="reveal"?"다음 문제":mode==="memory"&&s.stage==="show"?"빛나는 칸을 기억하세요":mode==="mole"?"두더지를 잡으세요! · "+s.step+" / 6":mode==="numbers"?"1부터 16까지 차례로!":"다른 색을 찾으세요! · "+s.step+" / 3";
  const key=JSON.stringify([s.step,s.stage,s.flash,s.target,s.cells]);
  if(key!==boardKey){
   const oldKey=boardKey;boardKey=key;
   const ids=new Set(s.cells.map(c=>c.id));
   for(const [id,n] of cells)if(!ids.has(id)){n.remove();cells.delete(id)}
   s.cells.forEach((c,i)=>{
    let n=cells.get(c.id);
    if(!n){n=el("div","","display:grid;place-items:center;min-height:42px;aspect-ratio:1.5;border-radius:10px;font-size:clamp(20px,3.4vw,42px);font-weight:900;box-sizing:border-box");n.dataset.cellId=c.id;cells.set(c.id,n);board.append(n)}
    const old=n.textContent,flash=s.flash===c.id,reveal=s.target===c.id&&s.stage==="reveal";
    n.style.order=String(i);n.textContent=c.label||(mode==="odd"?"":"·");
    // Odd-color puzzle must retain exact colors and no extra target clues before reveal.
    n.style.background=c.color??(mode==="mole"?(c.label?"radial-gradient(ellipse,#b8884d,#58402d)":"radial-gradient(ellipse,#101522 45%,#423a32 50%,#73553c 70%)"):flash?"#a67926":"linear-gradient(145deg,#37586b,#223c50)");
    n.style.boxShadow=mode==="odd"?"none":"inset 0 -3px #0003";
    n.style.outline=reveal?"3px solid #fff5dc":"none";
    if(oldKey&&mode==="mole"&&c.label&&old!==c.label)pop(n);
   });
  }
  const sorted=[...s.entries].sort((a,b)=>b.score-a.score||a.mistakes-b.mistakes);
  const ids=new Set(sorted.map(e=>e.id));
  for(const [id,c] of cards)if(!ids.has(id)){c.node.remove();cards.delete(id)}
  sorted.forEach((e,i)=>{
   let c=cards.get(e.id);if(!c){c=create(e);cards.set(e.id,c)}
   const p=c.previous,rank=sorted.findIndex(x=>x.score===e.score&&x.mistakes===e.mistakes)+1;
   c.node.style.order=String(i);c.rank.textContent=rank===1&&e.score>0?"◆ 선두":"#"+rank;
   c.node.style.borderColor=rank===1&&e.score>0?"#f5ce81":"#819cab66";
   c.name.textContent=e.name;c.score.textContent=e.score+"점";c.score.dataset.score=String(e.score);
   c.meter.style.width=Math.max(0,Math.min(100,e.score/max*100))+"%";
   if(p&&e.score>p.score){c.feedback.textContent="성공! +"+(e.score-p.score);pop(c.score)}
   else if(p&&e.mistakes>p.mistakes){c.feedback.textContent="아쉬워요 · 실수 "+e.mistakes;pop(c.node,true)}
   else if(!p)c.feedback.textContent="실수 "+e.mistakes;
   if(e.finishMs!==null)c.feedback.textContent="✓ 완료 · 실수 "+e.mistakes;
   c.previous=e;
  });
 };
 const off=source.subscribe(render);render(source.getState());return()=>{off();panel.remove();cards.clear();cells.clear()};
}
export const hostGame:HostGame={id:manifest.id,displayName:manifest.displayName,mountDom:mount};
