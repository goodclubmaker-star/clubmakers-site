import {readFileSync,writeFileSync} from "node:fs";
const root="apps/controller/src/controller-ui/layouts/";
function patch(p,a,b){let s=readFileSync(root+p,"utf8");if(s.split(a).length!==2)throw Error("Action anchor "+p+" "+a);writeFileSync(root+p,s.replace(a,b))}
patch("models.ts","  gridColumns?: number;","  gridColumns?: number;\n  meter?: {position:number;target?:number;heat?:boolean;blocks?:{left:number;width:number}[]};\n  swipe?: (direction:string)=>void;");
patch("ChoiceLayout.tsx",'import type { ChoiceLayoutModel }','import { useRef } from "react";\nimport type { ChoiceLayoutModel }');
patch("ChoiceLayout.tsx",'  const accent = model.accentColor','  const swipeStart = useRef<number|null>(null);\n  const accent = model.accentColor');
patch("ChoiceLayout.tsx",'      {model.ready ? <ReadyPanel ready={model.ready} /> : null}',`      {model.ready ? <ReadyPanel ready={model.ready} /> : null}
      {model.meter ? <div aria-label="게임 게이지" style={{position:"relative",height:model.meter.blocks?112:32,overflow:"hidden",borderRadius:10,background:"#193b31",border:"1px solid #8aa18b"}}>
        {model.meter.blocks ? <>
          {model.meter.blocks.map((b,i)=><div key={i} style={{position:"absolute",bottom:i*16,left:b.left+"%",width:b.width+"%",height:14,background:"#f5ce81",borderRadius:3}} />)}
          <div style={{position:"absolute",bottom:model.meter.blocks.length*16,left:(model.meter.position*(100-(model.meter.blocks.at(-1)?.width??40))/100)+"%",width:(model.meter.blocks.at(-1)?.width??40)+"%",height:14,background:"#8ed9c3",borderRadius:3}} />
        </>:model.meter.heat ? <div style={{height:"100%",width:model.meter.position+"%",background:"linear-gradient(90deg,#f5ce81,#f56c38)",transition:"width .12s"}} />:<>
          <div style={{position:"absolute",left:Math.max(0,(model.meter.target??70)-10)+"%",width:"20%",height:"100%",background:"#a67926"}} />
          <div style={{position:"absolute",left:Math.min(97,model.meter.position)+"%",width:"3%",height:"100%",background:"#fff5dc"}} />
        </>}
      </div>:null}
      {model.swipe ? <div aria-label="좌우 문지르기 영역" style={{touchAction:"none",userSelect:"none",minHeight:110,display:"grid",placeItems:"center",border:"2px dashed #f5ce81",borderRadius:14,fontSize:"1.3rem"}}
        onPointerDown={e=>{swipeStart.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}}
        onPointerMove={e=>{if(swipeStart.current===null)return;const dx=e.clientX-swipeStart.current;if(Math.abs(dx)>=32){model.swipe?.(dx>0?"right":"left");swipeStart.current=e.clientX}}}
        onPointerUp={()=>{swipeStart.current=null}} onPointerCancel={()=>{swipeStart.current=null}}>← 문지르기 →</div>:null}`);
