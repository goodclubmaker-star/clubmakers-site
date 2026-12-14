import type {HostGame,HostGameStateSource} from "@open-party-lab/game-core";
import {manifest,mode} from "../manifest.js";
type Entry={name:string;score:number;blocks:{left:number;width:number}[];heat:number;board:boolean[];lines:number;lastStep:number};
type S={step:number;stage:string;position:number;entries:Entry[]};
function mount(root:unknown,source:HostGameStateSource){
 if(!(root instanceof HTMLElement))return()=>{};
 const panel=document.createElement("section");panel.style.cssText="position:absolute;inset:0;overflow:auto;background:#112820;color:#fff5dc;padding:clamp(12px,2vw,32px);box-sizing:border-box;text-align:center;font:600 16px system-ui";
 function el(tag:string,text:string,css=""){const n=document.createElement(tag);n.textContent=text;n.style.cssText=css;return n}
 const heading=el("h1",manifest.displayName,"font-size:clamp(24px,4vw,48px);margin:0"),hint=el("p","","margin:8px"),grid=el("div","","display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;max-width:1500px;margin:auto");
 panel.append(heading,hint,grid);root.append(panel);
 const render=(raw:unknown)=>{
  const g=(raw as {game?:{gameId?:string;phase?:string;state?:S}}|null)?.game;if(g?.gameId!==manifest.id||!g.state)return;
  const s=g.state,live=g.phase==="playing"&&s.stage==="play";
  hint.textContent=live?(mode==="stack"||mode==="lemon"?"도전 "+s.step+"/5":"휴대폰으로 조작하세요"):s.stage==="reveal"?"결과 · 다음 도전 준비":g.phase==="finished"?"최종 결과":"준비 / 결과";
  grid.replaceChildren(...[...s.entries].sort((a,b)=>b.score-a.score).map(e=>{
   const card=el("div","","background:#203c32;padding:10px;border-radius:12px;min-width:0");
   card.append(el("div",e.name,"white-space:nowrap;overflow:hidden;text-overflow:ellipsis"));
   if(mode==="stack"){
    const tower=el("div","","height:106px;position:relative;overflow:hidden;background:#10251f;border-radius:7px");
    e.blocks.forEach((b,i)=>tower.append(el("div","","position:absolute;bottom:"+(i*15)+"px;left:"+b.left+"%;width:"+b.width+"%;height:13px;background:#f5ce81;border-radius:2px;transition:left .09s linear")));
    const b=e.blocks[e.blocks.length-1];
    if(live&&e.lastStep!==s.step)tower.append(el("div","","position:absolute;bottom:"+(e.blocks.length*15)+"px;left:"+(s.position*(100-b.width)/100)+"%;width:"+b.width+"%;height:13px;background:#8ed9c3;border-radius:2px"));
    card.append(tower);
   }else if(mode==="lines"){
    const b=el("div","","display:grid;grid-template-columns:repeat(4,1fr);gap:3px;max-width:95px;margin:5px auto");
    e.board.forEach(v=>b.append(el("span","","aspect-ratio:1;border-radius:3px;background:"+(v?"#f5ce81":"#315546"))));card.append(b);
   }else{
    const meter=el("div","","position:relative;height:22px;margin:12px 0;background:#10251f;border-radius:6px;overflow:hidden");
    if(mode==="lemon"){meter.append(el("div","","position:absolute;left:60%;width:20%;height:100%;background:#a67926"));meter.append(el("div","","position:absolute;left:"+Math.min(97,s.position)+"%;width:3%;height:100%;background:#fff5dc"))}
    else{meter.append(el("div","","height:100%;width:"+e.heat+"%;background:linear-gradient(90deg,#f5ce81,#f56c38);transition:width .12s"));card.append(el("div",e.heat===100?"🔥":"✧","font-size:28px"))}
    card.append(meter);
   }
   card.append(el("strong",e.score+"점","color:#f5ce81"));return card;
  }));
 };
 const off=source.subscribe(render);render(source.getState());return()=>{off();panel.remove()};
}
export const hostGame:HostGame={id:manifest.id,displayName:manifest.displayName,mountDom:mount};
