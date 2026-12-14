import type {HostGame,HostGameStateSource} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Entry={id:string;name:string;score:number;attempts:number;blocks:{left:number;width:number}[];heat:number;board:boolean[];lines:number;lastStep:number};
type S={step:number;stage:string;position:number;entries:Entry[]};
const clamp=(n:number,min=0,max=100)=>Math.max(min,Math.min(max,n));
function mount(root:unknown,source:HostGameStateSource){
 if(!(root instanceof HTMLElement))return()=>{};
 const panel=document.createElement("section");
 panel.dataset.arcadeAction=mode;
 panel.style.cssText="position:absolute;inset:0;overflow:auto;background:radial-gradient(ellipse at 50% 0%,#365b48,#10251f 75%);color:#fff5dc;padding:clamp(10px,2vw,28px);box-sizing:border-box;text-align:center;font:600 16px system-ui";
 function el(tag:string,text:string,css=""){const n=document.createElement(tag);n.textContent=text;n.style.cssText=css;return n}
 const heading=el("h1",manifest.displayName,"font-size:clamp(24px,4vw,48px);margin:0;letter-spacing:-.05em");
 const hint=el("p","","margin:8px;color:#f5ce81;font-weight:800");
 const grid=el("div","","display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;max-width:1500px;margin:auto");
 panel.append(heading,hint,grid);root.append(panel);
 const reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
 function pop(n:HTMLElement,kind:"success"|"miss"|"clear"="success"){
  if(reduce||typeof n.animate!=="function")return;
  const frames=kind==="miss"?[{transform:"translateX(-4px)"},{transform:"translateX(4px)"},{transform:"translateX(0)"}]:kind==="clear"?[{opacity:.5,transform:"scale(.97)"},{opacity:1,transform:"scale(1)"}]:[{transform:"scale(.96)",filter:"brightness(1.45)"},{transform:"scale(1)",filter:"brightness(1)"}];
  n.animate(frames,{duration:260,easing:"ease-out"});
 }
 type Card={card:HTMLElement;rank:HTMLElement;name:HTMLElement;arena:HTMLElement;score:HTMLElement;feedback:HTMLElement;blocks:HTMLElement[];moving:HTMLElement;fill:HTMLElement;marker:HTMLElement;flame:HTMLElement;cells:HTMLElement[];previous?:Entry};
 const cards=new Map<string,Card>();
 // Short heat bursts attached to the authoritative heat change, never to raw input.
 function sparks(arena:HTMLElement,heat:number){
  if(reduce||typeof arena.animate!=="function")return;
  for(const old of arena.querySelectorAll("[data-fire-spark]"))old.remove();
  const count=heat===100?12:6;
  for(let i=0;i<count;i++){
   const p=el("i","","position:absolute;pointer-events:none;bottom:22px;left:50%;width:6px;height:6px;border-radius:50%;background:"+(i%2?"#ffde84":"#ff974c")+";box-shadow:0 0 9px #ffb251");
   p.dataset.fireSpark="true";arena.append(p);
   const a=p.animate([{transform:"translate(0,0) scale(1)",opacity:1},{transform:"translate("+((i%2?1:-1)*(15+i*5))+"px,"+(-35-i%4*12)+"px) scale(.2)",opacity:0}],{duration:500+i%3*70,easing:"ease-out"});
   a.onfinish=()=>p.remove();a.oncancel=()=>p.remove();
  }
 }

 function create(e:Entry):Card{
  const card=el("article","","background:linear-gradient(150deg,#294b3b,#1a332b);border:1px solid #728c6b70;padding:10px;border-radius:14px;min-width:0;box-shadow:0 5px 12px #0003");
  card.dataset.playerId=e.id;
  const rank=el("span","","color:#f5ce81;font-size:12px;letter-spacing:.04em");
  const name=el("div",e.name,"white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:800;margin:3px 0 8px");
  const arena=el("div","","height:116px;position:relative;overflow:hidden;background:#10251f;border-radius:9px;border:1px solid #ffffff1a");
  const score=el("strong","","display:block;font-size:clamp(21px,2vw,35px);color:#f5ce81;font-variant-numeric:tabular-nums;margin-top:5px");
  const feedback=el("div","","height:20px;line-height:20px;color:#a6e3ce;font-size:12px;font-weight:800;white-space:nowrap");
  const moving=el("div","","position:absolute;height:13px;border-radius:3px;background:linear-gradient(180deg,#b9ffeb,#45b59d);box-shadow:0 0 10px #80e5c8;transition:left .09s linear");
  const fill=el("div","","position:absolute;inset:auto 0 0;height:0%;transition:height .18s ease-out");
  const marker=el("div","","position:absolute;top:0;bottom:0;width:4px;background:#fff9df;border-radius:3px;box-shadow:0 0 8px #fff5dc;transition:left .09s linear");
  const flame=el("div","🔥","position:absolute;left:50%;bottom:10px;font-size:72px;transform-origin:50% 100%;transform:translateX(-50%) scale(.2);transition:transform .15s ease-out,filter .15s");
  const cells:HTMLElement[]=[];
  if(mode==="stack"){
   arena.style.background="repeating-linear-gradient(0deg,#10251f 0,#10251f 14px,#254437 15px)";
   arena.append(moving);
  }else if(mode==="lines"){
   arena.style.cssText+=";display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:6px;box-sizing:border-box;max-width:126px;margin:auto";
   for(let i=0;i<16;i++){const c=el("span","","border-radius:4px;background:#315546;transition:background .14s");cells.push(c);arena.append(c)}
  }else if(mode==="lemon"){
   const glass=el("div","","position:absolute;left:50%;top:6px;width:46%;height:72px;transform:translateX(-50%);border:2px solid #e8f3cda0;border-radius:5px 5px 14px 14px;overflow:hidden;background:#ffffff0a");
   fill.style.background="linear-gradient(#fff19b,#e9a82f)";glass.append(fill);
   const lemon=el("span","🍋","position:absolute;left:12%;top:12px;font-size:28px;transform:rotate(-20deg)");
   const gauge=el("div","","position:absolute;left:8%;right:8%;bottom:9px;height:17px;border-radius:6px;background:#365343;overflow:hidden");
   gauge.append(el("div","","position:absolute;left:60%;width:20%;height:100%;background:#c4993d"),marker);
   arena.append(glass,lemon,gauge);
  }else{
   fill.style.cssText="position:absolute;left:0;right:0;bottom:0;height:5px;width:0%;background:linear-gradient(90deg,#f5ce81,#f6692e);transition:width .15s";
   arena.append(flame,fill);
  }
  card.append(rank,name,arena,score,feedback);grid.append(card);
  return {card,rank,name,arena,score,feedback,blocks:[],moving,fill,marker,flame,cells};
 }
 const render=(raw:unknown)=>{
  const g=(raw as {game?:{gameId?:string;phase?:string;state?:S}}|null)?.game;if(g?.gameId!==manifest.id||!g.state)return;
  const s=g.state,live=g.phase==="playing"&&s.stage==="play";
  panel.dataset.phase=g.phase??"";
  hint.textContent=live?(mode==="stack"||mode==="lemon"?"도전 "+s.step+" / 5":mode==="fire"?"좌우로 흔들거나 문질러 불꽃을 키우세요!":"휴대폰으로 조작하세요!"):s.stage==="reveal"&&g.phase==="playing"?"결과 · 다음 도전 준비":g.phase==="finished"?"최종 결과":"준비 / 결과";
  const sorted=[...s.entries].sort((a,b)=>b.score-a.score);
  const activeIds=new Set(sorted.map(e=>e.id));
  for(const [id,c] of cards)if(!activeIds.has(id)){c.card.remove();cards.delete(id)}
  sorted.forEach((e,i)=>{
   let c=cards.get(e.id);if(!c){c=create(e);cards.set(e.id,c)}
   const p=c.previous;
   // Preserve DOM and transition state on every 90ms update. CSS order only changes when ranking changes.
   c.card.style.order=String(i);
   const rank=sorted.findIndex(x=>x.score===e.score)+1;
   c.rank.textContent=rank===1&&e.score>0?(sorted.filter(x=>x.score===e.score).length>1?"◆ 공동 선두":"◆ 선두"):"#"+rank;
   c.card.style.borderColor=rank===1&&e.score>0?"#f5ce81":"#728c6b70";
   c.name.textContent=e.name;c.score.textContent=e.score+"점";c.score.dataset.score=String(e.score);
   if(mode==="stack"){
    while(c.blocks.length>e.blocks.length)c.blocks.pop()!.remove();
    e.blocks.forEach((b,j)=>{
     let block=c!.blocks[j];if(!block){block=el("div","","position:absolute;height:13px;border-radius:3px;background:linear-gradient(#ffe9ab,#c98a37);box-shadow:inset 0 -2px #926332");c!.blocks.push(block);c!.arena.append(block);if(p)pop(block)}
     block.style.bottom=(j*15)+"px";block.style.left=b.left+"%";block.style.width=b.width+"%";
    });
    const b=e.blocks.at(-1);
    c.moving.hidden=!live||e.lastStep===s.step||!b;
    if(b){c.moving.style.bottom=(e.blocks.length*15)+"px";c.moving.style.left=(s.position*(100-b.width)/100)+"%";c.moving.style.width=b.width+"%"}
   }else if(mode==="lines"){
    e.board.forEach((v,j)=>{const cell=c!.cells[j];cell.style.background=v?"linear-gradient(145deg,#f7d990,#c68d42)":"#315546";if(p?.board[j]&&!v)pop(cell,"clear")});
   }else if(mode==="lemon"){
    c.fill.style.height=clamp(e.score/5)+"%";
    c.marker.style.left=clamp(s.position,0,97)+"%";
   }else{
    c.fill.style.width=clamp(e.heat)+"%";
    c.flame.style.transform="translateX(-50%) scale("+(.18+e.heat/100*.82)+")";
    c.flame.style.filter="drop-shadow(0 0 "+(e.heat*.15)+"px #ff9f4d)";
    c.arena.dataset.heat=String(e.heat);
    if(p&&Math.floor(e.heat/25)>Math.floor(p.heat/25))sparks(c.arena,e.heat);
   }
   if(p&&e.attempts>p.attempts){
    const delta=e.score-p.score;
    c.feedback.textContent=mode==="fire"?(e.heat===100?"🔥 불꽃 완성!":"+"+delta+" 열기"):mode==="lines"?(delta>0?"줄 제거! +"+delta:"블록 채우기"):delta>0?"+"+delta+"점":"아쉬워요!";
    if(delta>0)pop(c.score);else if(mode==="stack"||mode==="lemon")pop(c.arena,"miss");
   }
   c.previous=e;
  });
 };
 const off=source.subscribe(render);render(source.getState());return()=>{off();panel.remove();cards.clear()};
}
export const hostGame:HostGame={id:manifest.id,displayName:manifest.displayName,mountDom:mount};
