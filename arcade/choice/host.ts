import type {HostGame,HostGameStateSource} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Entry={id:string;name:string;score:number;choice?:string;lastPoints?:number};
type S={turn:number;stage:string;question:{prompt:string;hint:string;ink?:string;answer?:string;options:{id:string;label:string}[]};entries:Entry[]};
function mount(root:unknown,source:HostGameStateSource){
 if(!(root instanceof HTMLElement))return()=>{};
 const panel=document.createElement("section");panel.dataset.arcadeChoice=mode;
 panel.style.cssText="position:absolute;inset:0;overflow:auto;background:radial-gradient(ellipse at 50% 0%,#424772,#171d35 75%);color:#fff5dc;padding:clamp(12px,2vw,32px);box-sizing:border-box;text-align:center;font:600 18px system-ui";
 function el(tag:string,text:string,css=""){const n=document.createElement(tag);n.textContent=text;n.style.cssText=css;return n}
 const header=el("h1","","margin:0;font-size:clamp(22px,3vw,44px);letter-spacing:-.04em");
 const steps=el("div","","display:flex;justify-content:center;gap:8px;margin:8px auto");
 const dots=Array.from({length:3},()=>el("span","","width:40px;height:7px;border-radius:5px;background:#727b94"));steps.append(...dots);
 const hint=el("p","","margin:8px 0;color:#f5ce81");
 const prompt=el("div","","font-size:clamp(32px,7vw,96px);font-weight:900;background:#f7f2dc;border-radius:18px;padding:12px;max-width:900px;margin:auto;box-shadow:0 6px 0 #a9a58d");
 const options=el("div","","display:flex;justify-content:center;flex-wrap:wrap;gap:8px;margin:16px auto");
 const progress=el("p","","margin:6px;color:#c6d5ff;font-size:14px");
 const grid=el("div","","display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:8px;max-width:1300px;margin:auto");
 panel.append(header,steps,hint,prompt,options,progress,grid);root.append(panel);
 const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
 function pop(n:HTMLElement){if(reduced.matches||typeof n.animate!=="function")return;n.getAnimations().forEach(a=>a.cancel());n.animate([{transform:"scale(.94)",opacity:.7},{transform:"scale(1.04)",opacity:1},{transform:"scale(1)",opacity:1}],{duration:280,easing:"ease-out"})}
 type Card={node:HTMLElement;name:HTMLElement;score:HTMLElement;status:HTMLElement;previous?:Entry};
 const cards=new Map<string,Card>();
 function create(e:Entry):Card{
  const node=el("article","","min-width:0;border:1px solid #8a9bc566;border-radius:12px;padding:9px;background:linear-gradient(145deg,#343e61,#212945)");
  node.dataset.playerId=e.id;
  const name=el("div",e.name,"overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px");
  const score=el("strong","","display:block;color:#f5ce81;font-size:clamp(20px,2.5vw,32px);font-variant-numeric:tabular-nums");
  const status=el("div","","min-height:18px;font-size:12px;color:#c6d5ff");
  node.append(name,score,status);grid.append(node);return {node,name,score,status};
 }
 let lastQuestion="";
 const render=(raw:unknown)=>{
  const g=(raw as {game?:{gameId?:string;phase?:string;state?:S}}|null)?.game;if(g?.gameId!==manifest.id||!g.state)return;
  const s=g.state,q=s.question;if(!q)return;
  panel.dataset.phase=g.phase??"";
  const revealed=s.stage==="reveal"&&q.answer!==undefined;
  header.textContent=manifest.displayName+" · "+s.turn+"/3";
  dots.forEach((d,i)=>{d.style.background=i+1<=s.turn?"#f5ce81":"#727b94";d.style.opacity=i+1===s.turn?"1":".65"});
  hint.textContent=revealed?"결과 공개":q.hint;
  const questionKey=JSON.stringify([s.turn,s.stage,q]);
  if(lastQuestion!==questionKey){
   const changed=lastQuestion!=="";lastQuestion=questionKey;
   prompt.textContent=mode==="rps"&&revealed?("컴퓨터: "+(q.options.find(o=>o.id===q.answer)?.label??q.prompt)):q.prompt;
   prompt.style.color=q.ink??"#183b2d";
   options.replaceChildren(...q.options.map(o=>{
    const correct=revealed&&o.id===q.answer;
    const tile=el("span",o.label+(correct?" ★":""),"padding:8px 16px;border-radius:10px;border:2px solid "+(correct?"#f5ce81":"#8190b566")+";background:"+(correct?"#f5ce81":"#303a5b")+";color:"+(correct?"#212945":"#fff5dc")+";font-weight:800");
    tile.dataset.optionId=o.id;if(correct)tile.dataset.revealed="true";return tile;
   }));
   if(changed)pop(prompt);
  }
  progress.textContent=revealed?"점수 공개":s.entries.filter(e=>e.choice!==undefined).length+" / "+s.entries.length+"명 선택 완료";
  const sorted=[...s.entries].sort((a,b)=>b.score-a.score);
  const ids=new Set(sorted.map(e=>e.id));
  for(const [id,c] of cards)if(!ids.has(id)){c.node.remove();cards.delete(id)}
  sorted.forEach((e,i)=>{
   let c=cards.get(e.id);if(!c){c=create(e);cards.set(e.id,c)}
   const p=c.previous;
   c.node.style.order=String(i);c.name.textContent=e.name;c.score.textContent=e.score+"점";c.score.dataset.score=String(e.score);
   c.node.style.borderColor=revealed&&e.score>0&&e.score===sorted[0]?.score?"#f5ce81":"#8a9bc566";
   c.status.textContent=revealed?((e.lastPoints??0)>0?"+"+e.lastPoints+"점":"0점"):e.choice!==undefined?"✓ 선택 완료":"선택 중";
   if(p&&e.score>p.score)pop(c.score);
   c.previous=e;
  });
 };
 const off=source.subscribe(render);render(source.getState());return()=>{off();panel.remove();cards.clear()};
}
export const hostGame:HostGame={id:manifest.id,displayName:manifest.displayName,mountDom:mount};
