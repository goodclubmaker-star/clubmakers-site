import type {HostGame,HostGameStateSource} from "@open-party-lab/game-core";
import {manifest} from "../manifest.js";
type Entry={id:string;name:string;marked:number;lines:number;near:number};
type State={called:number[];entries:Entry[];winners:string[];turnPlayerId:string|null;turn:number;turnSeconds:number};
const headings=["B","I","N","G","O"],colors=["#82ccf0","#f5c36f","#8dd7aa","#f4a7be","#aebbf6"];
function mount(root:unknown,source:HostGameStateSource){
 if(!(root instanceof HTMLElement))return()=>{};
 const el=(tag:string,txt:string,css="")=>{const e=document.createElement(tag);e.textContent=txt;e.style.cssText=css;return e};
 const panel=el("section","","position:absolute;inset:0;overflow:auto;box-sizing:border-box;background:radial-gradient(ellipse at 22% 12%,#214b45,#102b2c 51%,#101e27);color:#fff6df;padding:clamp(12px,2vw,32px);font:600 18px system-ui,sans-serif");
 panel.dataset.arcadeBingo="true";
 const title=el("h1","낭만 빙고","margin:0;font-size:clamp(25px,4vw,64px);letter-spacing:-.06em;font-weight:900;text-align:center");
 const subtitle=el("p","각자 자신의 번호를 골라 한 줄을 먼저 완성하세요","text-align:center;margin:5px 0 15px;color:#d4e5d1;font-size:clamp(13px,1.5vw,23px)");
 const main=el("div","","display:grid;grid-template-columns:minmax(140px,1fr) minmax(0,2fr);gap:clamp(10px,2vw,25px);max-width:1200px;margin:auto;align-items:center");
 const side=el("div","","display:grid;justify-items:center;gap:8px");
 const ball=el("div","–","width:clamp(96px,15vw,230px);aspect-ratio:1;display:grid;place-items:center;border-radius:50%;background:radial-gradient(circle at 38% 25%,#fff9d8,#e6b85b 75%);color:#172f32;box-shadow:0 12px 32px #0006,inset 0 0 0 5px #ffffff44;font-weight:950;font-size:clamp(30px,5.5vw,84px);letter-spacing:-.08em");
 ball.dataset.bingoBall="true";
 const info=el("strong","추첨 대기","font-size:clamp(14px,2vw,27px);color:#f5d286");
 const recent=el("div","","font-size:clamp(12px,1.4vw,19px);text-align:center;color:#c4dad2;min-height:1.4em");
 side.append(ball,info,recent);
 const board=el("div","","display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:clamp(3px,.6vw,9px)");
 board.dataset.bingoBoard="true";
 const tiles=new Map<number,HTMLElement>();
 for(let c=0;c<5;c++){
  const column=el("div","","display:grid;gap:3px;text-align:center");
  column.append(el("b",headings[c],"background:"+colors[c]+";color:#173034;border-radius:5px;padding:3px;font-size:clamp(15px,1.8vw,27px)"));
  const group=el("div","","display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:3px");
  for(let i=1;i<=15;i++){const n=c*15+i,t=el("span",String(n),"background:#173b3c;color:#b6d0c8;border:1px solid #ffffff18;border-radius:6px;padding:clamp(3px,.6vw,10px) 0;font-weight:800;font-size:clamp(11px,1.5vw,22px)");t.dataset.bingoNumber=String(n);tiles.set(n,t);group.append(t)}
  column.append(group);board.append(column);
 }
 main.append(side,board);
 const leaderboard=el("div","","display:grid;grid-template-columns:repeat(auto-fit,minmax(126px,1fr));gap:5px;max-width:1200px;margin:clamp(10px,2vw,25px) auto 0");
 const cards=new Map<string,HTMLElement>();
 panel.append(title,subtitle,main,leaderboard);root.append(panel);
 let last:number|undefined;
 const render=(raw:unknown)=>{
  const g=(raw as {game?:{gameId?:string;phase?:string;state?:State}}|null)?.game;if(g?.gameId!==manifest.id||!g.state)return;
  const s=g.state,n=s.called.at(-1),called=new Set(s.called);
  panel.dataset.phase=g.phase??"";panel.dataset.drawCount=String(s.called.length);
  if(n!==last){
   last=n;ball.textContent=n===undefined?"–":headings[Math.floor((n-1)/15)]+" "+n;
   if(n!==undefined&&typeof ball.animate==="function"&&!window.matchMedia("(prefers-reduced-motion: reduce)").matches)ball.animate([{transform:"scale(.82) rotate(-9deg)",opacity:.55},{transform:"scale(1.06)",opacity:1},{transform:"scale(1)"}],{duration:420,easing:"cubic-bezier(.2,.8,.2,1)"});
  }
  const current=s.entries.find(e=>e.id===s.turnPlayerId);
  panel.dataset.turnPlayer=s.turnPlayerId??"";
  info.textContent=s.winners.length?"빙고 종료":(current?.name??"참가자")+"님의 차례 · "+s.turnSeconds+"초";
  recent.textContent=s.called.length?"선택 "+s.called.length+"회 · 최근 · "+s.called.slice(-5).reverse().join(" · "):"휴대폰 빙고판에서 번호 선택";
  for(const [num,t] of tiles){t.dataset.called=String(called.has(num));t.style.background=called.has(num)?colors[Math.floor((num-1)/15)]:"#173b3c";t.style.color=called.has(num)?"#142e32":"#b6d0c8";t.style.outline=num===n?"2px solid #fff6df":"none";}
  const winners=s.entries.filter(e=>s.winners.includes(e.id)).map(e=>e.name);
  subtitle.textContent=winners.length?"🎉 빙고! "+winners.join(" · "):"참가자 순서대로 번호 선택 · 가로·세로·대각선 한 줄";
  const entries=[...s.entries].sort((a,b)=>b.lines-a.lines||b.near-a.near||b.marked-a.marked);
  for(const [id,node] of cards)if(!entries.some(e=>e.id===id)){node.remove();cards.delete(id)}
  entries.forEach((e,i)=>{
   let node=cards.get(e.id);if(!node){node=el("div","","border:1px solid #ffffff22;border-radius:8px;background:#132e32;padding:8px 9px;min-width:0;font-size:clamp(11px,1.25vw,18px)");node.dataset.bingoPlayer=e.id;cards.set(e.id,node);leaderboard.append(node);}
   node.style.order=String(i);node.style.borderColor=s.winners.includes(e.id)||(!s.winners.length&&e.id===s.turnPlayerId)?"#f5c36f":"#ffffff22";node.textContent=(!s.winners.length&&e.id===s.turnPlayerId?"▶ ":"")+e.name+" · "+(e.lines?"빙고!":e.near+"/5 · "+e.marked+"칸");
  });
 };
 const off=source.subscribe(render);render(source.getState());return()=>{off();panel.remove();cards.clear();};
}
export const hostGame:HostGame={id:manifest.id,displayName:manifest.displayName,mountDom:mount};
