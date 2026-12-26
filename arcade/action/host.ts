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
 // P37-A: theatrical arcade stage; use CSS depth rather than a WebGL context per player.
 const stageStyle=document.createElement("style");stageStyle.textContent=`
 [data-arcade-action="fire"]{background:radial-gradient(ellipse at 50% 100%,#6b321f 0%,#242a25 55%,#101d1b 100%)!important}
 [data-arcade-action="fire"] [data-action-grid]{grid-template-columns:repeat(var(--action-columns,5),minmax(0,1fr))!important;max-width:96%!important;gap:clamp(6px,1vw,16px)!important}
 [data-arcade-action="fire"] [data-player-id]{background:linear-gradient(150deg,#59392a,#1c2e29 70%)!important}
 [data-arcade-action="fire"] [data-action-arena]{height:clamp(100px,calc((100dvh - 270px)/var(--action-rows,3)),270px)!important;background:radial-gradient(ellipse at 50% 92%,#863a22 0%,#3d2520 42%,#172722 75%)!important}
 .na-hearth{position:absolute;bottom:5%;left:12%;right:12%;height:26%;perspective:240px}
 .na-hearth::before{content:"";position:absolute;inset:15% 0 0;border-radius:50%;background:radial-gradient(ellipse,#ffb44e55,#160d09 63%);box-shadow:0 9px 0 #342c25,0 12px 8px #0007;transform:rotateX(34deg)}
 .na-log{position:absolute;left:22%;right:22%;height:26%;bottom:22%;border-radius:7px;background:repeating-linear-gradient(90deg,#5a3021 0 12%,#865137 14% 18%,#4b2d21 20% 25%);box-shadow:inset 0 3px #be805366,0 3px 0 #251a15;transform:rotate(14deg)}
 .na-log+.na-log{transform:rotate(-14deg)}
 .na-flame{position:absolute;left:50%;bottom:20%;width:min(76%,150px);height:74%;transform-origin:50% 100%;transition:transform .15s ease-out;pointer-events:none}
 .na-flame i{position:absolute;bottom:0;left:22%;width:56%;height:94%;border-radius:65% 35% 55% 45% / 80% 75% 25% 20%;background:linear-gradient(0deg,#f45525,#ff9f2b 50%,#ffdc72);transform:rotate(-13deg);transform-origin:50% 100%}
 .na-flame i:nth-child(2){left:37%;width:49%;height:79%;transform:rotate(19deg);background:linear-gradient(0deg,#d83d20,#ff7c28 52%,#ffc347)}
 .na-flame i:nth-child(3){left:35%;width:34%;height:57%;transform:rotate(5deg);background:linear-gradient(0deg,#ff9e24,#fff2a5 65%,#ffffd5)}
 [data-phase="playing"] .na-flame[data-lit="true"] i{animation:na-flame-sway .67s ease-in-out infinite alternate}
 [data-phase="playing"] .na-flame[data-lit="true"] i:nth-child(2){animation-delay:-.27s}
 [data-phase="playing"] .na-flame[data-lit="true"] i:nth-child(3){animation-delay:-.41s}
 @keyframes na-flame-sway{to{transform:rotate(8deg) scale(.87,1.06)}}
 /* P37-B: dimensional construction and juice-bar stages, no new game engine. */
 [data-arcade-action="stack"]{background:radial-gradient(ellipse at 50% 8%,#426379,#192c3d 65%,#101d2a)!important}
 [data-arcade-action="lemon"]{background:radial-gradient(ellipse at 50% 0%,#637944,#2c4938 58%,#172e28)!important}
 [data-arcade-action="stack"] [data-action-grid],[data-arcade-action="lemon"] [data-action-grid]{grid-template-columns:repeat(var(--action-columns,5),minmax(0,1fr))!important;max-width:96%!important;gap:clamp(6px,1vw,16px)!important}
 [data-arcade-action="stack"] [data-action-arena],[data-arcade-action="lemon"] [data-action-arena]{height:clamp(120px,calc((100dvh - 460px)/var(--action-rows,3)),280px)!important}
 [data-arcade-action="stack"] [data-action-arena]{background:repeating-linear-gradient(0deg,transparent 0 calc(14.28% - 1px),#b0c7d52b 14.28%),radial-gradient(ellipse at 50% 100%,#3e6078,#172b3b)!important}
 .na-stack-block{height:12%!important;border-radius:3px!important;background:linear-gradient(180deg,#ffe8b7 0 20%,#d49942 20% 83%,#936127 83%)!important;box-shadow:inset -5px 0 #8b5b334f,0 3px 0 #17253166!important}
 .na-stack-moving{background:linear-gradient(180deg,#d5fff0 0 20%,#5cb8a4 20% 83%,#32786e 83%)!important}
 .na-juice-glass{position:absolute;left:50%;bottom:27%;width:44%;height:56%;transform:translateX(-50%);border:2px solid #effad6b0;border-radius:12% 12% 24% 24%;overflow:hidden;background:linear-gradient(100deg,#ffffff21,#ffffff04 60%,#ffffff30);box-shadow:0 6px 10px #13251b88}
 .na-juice-glass::after{content:"";position:absolute;inset:8% auto 10% 10%;width:8%;border-radius:8px;background:#ffffff52;pointer-events:none}
 .na-juice-glass .na-juice-fill{background:linear-gradient(100deg,#e9a82f,#fff19b 50%,#efb638)!important;box-shadow:inset 0 5px #fff9c077}
 .na-lemon-fruit{position:absolute;top:8%;left:9%;width:28%;aspect-ratio:1.4;border-radius:46% 58% 49% 54%;background:radial-gradient(ellipse at 31% 22%,#fff8a6,#f8cc36 52%,#a47b21 95%);transform:rotate(-22deg);box-shadow:0 5px 7px #18231988}
 .na-lemon-fruit::before{content:"";position:absolute;top:-15%;left:42%;width:43%;height:30%;border-radius:90% 0;background:linear-gradient(#88c978,#397443);transform:rotate(-14deg)}
 .na-lemon-drop{position:absolute;pointer-events:none;left:50%;top:14%;width:8px;height:12px;background:#fff19b;border-radius:70% 40% 65% 65%;box-shadow:0 0 5px #f9d76b}
 @media(max-width:760px){[data-arcade-action="stack"] [data-action-grid],[data-arcade-action="lemon"] [data-action-grid]{grid-template-columns:repeat(3,minmax(0,1fr))!important}}
 @media(max-width:760px){[data-arcade-action="fire"] [data-action-grid]{grid-template-columns:repeat(3,minmax(0,1fr))!important}[data-arcade-action="fire"] [data-action-arena]{height:108px!important}}
 @media(prefers-reduced-motion:reduce){.na-flame,.na-flame i{animation:none!important;transition:none!important}}
 `;
 grid.dataset.actionGrid="true";panel.append(stageStyle,heading,hint,grid);root.append(panel);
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
  arena.querySelectorAll("[data-fire-spark]").forEach(old=>old.remove());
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
  arena.dataset.actionArena="true";
  const flame=el("div","","");
  flame.className="na-flame";flame.style.transform="translateX(-50%) scale(.12)";flame.setAttribute("aria-hidden","true");
  for(let i=0;i<3;i++)flame.append(el("i",""));
  const cells:HTMLElement[]=[];
  if(mode==="stack"){
   arena.style.background="repeating-linear-gradient(0deg,#10251f 0,#10251f 14px,#254437 15px)";
   moving.classList.add("na-stack-block","na-stack-moving");arena.append(moving);
  }else if(mode==="lines"){
   arena.style.cssText+=";display:grid;grid-template-columns:repeat(4,1fr);gap:4px;padding:6px;box-sizing:border-box;max-width:126px;margin:auto";
   for(let i=0;i<16;i++){const c=el("span","","border-radius:4px;background:#315546;transition:background .14s");cells.push(c);arena.append(c)}
  }else if(mode==="lemon"){
   const glass=el("div","","");glass.className="na-juice-glass";
   fill.className="na-juice-fill";glass.append(fill);
   const lemon=el("span","","");lemon.className="na-lemon-fruit";lemon.setAttribute("aria-hidden","true");
   const gauge=el("div","","position:absolute;left:8%;right:8%;bottom:9px;height:17px;border-radius:6px;background:#365343;overflow:hidden");
   gauge.append(el("div","","position:absolute;left:60%;width:20%;height:100%;background:#c4993d"),marker);
   arena.append(glass,lemon,gauge);
  }else{
   fill.style.cssText="position:absolute;left:0;right:0;bottom:0;height:5px;width:0%;background:linear-gradient(90deg,#f5ce81,#f6692e);transition:width .15s";
   const hearth=el("div","","");hearth.className="na-hearth";hearth.setAttribute("aria-hidden","true");
   for(let i=0;i<2;i++){const log=el("div","","");log.className="na-log";hearth.append(log)}
   arena.append(hearth,flame,fill);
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
  if(mode==="fire"||mode==="stack"||mode==="lemon"){const columns=Math.min(5,Math.max(1,Math.ceil(Math.sqrt(sorted.length*1.5))));grid.style.setProperty("--action-columns",String(columns));grid.style.setProperty("--action-rows",String(Math.max(1,Math.ceil(sorted.length/columns))))}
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
     let block=c!.blocks[j];if(!block){block=el("div","","position:absolute");block.className="na-stack-block";c!.blocks.push(block);c!.arena.append(block);if(p)pop(block)}
     block.style.bottom=(j*14.28)+"%";block.style.left=b.left+"%";block.style.width=b.width+"%";
    });
    const b=e.blocks.at(-1);
    c.moving.hidden=!live||e.lastStep===s.step||!b;
    if(b){c.moving.style.bottom=(e.blocks.length*14.28)+"%";c.moving.style.left=(s.position*(100-b.width)/100)+"%";c.moving.style.width=b.width+"%"}
   }else if(mode==="lines"){
    e.board.forEach((v,j)=>{const cell=c!.cells[j];cell.style.background=v?"linear-gradient(145deg,#f7d990,#c68d42)":"#315546";if(p?.board[j]&&!v)pop(cell,"clear")});
   }else if(mode==="lemon"){
    c.fill.style.height=clamp(e.score/5)+"%";
    c.marker.style.left=clamp(s.position,0,97)+"%";
   }else{
    c.fill.style.width=clamp(e.heat)+"%";
    c.flame.style.transform="translateX(-50%) scale("+(.18+e.heat/100*.82)+")";
    c.flame.dataset.lit=String(live&&e.heat>0);
    c.flame.style.opacity=e.heat===0?"0.15":"1";
    c.flame.style.filter="drop-shadow(0 0 "+(e.heat*.10)+"px #ff9f4d)";
    c.arena.style.borderColor=e.heat>=100?"#ffdf82":"#ffffff1a";
    c.arena.dataset.heat=String(e.heat);
    if(p&&Math.floor(e.heat/25)>Math.floor(p.heat/25))sparks(c.arena,e.heat);
   }
   if(p&&e.attempts>p.attempts){
    const delta=e.score-p.score;
    c.feedback.textContent=mode==="fire"?(e.heat===100?"🔥 불꽃 완성!":"+"+delta+" 열기"):mode==="lines"?(delta>0?"줄 제거! +"+delta:"블록 채우기"):delta>0?"+"+delta+"점":"아쉬워요!";
    if(delta>0){
     pop(c.score);
     if(mode==="lemon"&&!reduce){
      const fruit=c.arena.querySelector<HTMLElement>(".na-lemon-fruit");
      fruit?.getAnimations().forEach(a=>a.cancel());
      fruit?.animate([{transform:"rotate(-22deg) scale(1)"},{transform:"rotate(-22deg) scale(.8,1.12)"},{transform:"rotate(-22deg) scale(1)"}],{duration:220});
      c.arena.querySelectorAll(".na-lemon-drop").forEach(n=>n.remove());
      for(let j=0;j<4;j++){
       const drop=el("i","","");drop.className="na-lemon-drop";c.arena.append(drop);
       const a=drop.animate([{opacity:1,transform:"translate("+((j-1.5)*9)+"px,0)"},{opacity:0,transform:"translate("+((j-1.5)*13)+"px,50px) scale(.5)"}],{duration:300+j*55,easing:"ease-in"});
       a.onfinish=()=>drop.remove();a.oncancel=()=>drop.remove();
      }
     }
    }else if(mode==="stack"||mode==="lemon")pop(c.arena,"miss");
   }
   c.previous=e;
  });
 };
 const off=source.subscribe(render);render(source.getState());return()=>{off();panel.remove();cards.clear()};
}
export const hostGame:HostGame={id:manifest.id,displayName:manifest.displayName,mountDom:mount};
