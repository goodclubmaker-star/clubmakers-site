import type {HostSocketClient} from "./hostSocketClient.js";
const works=[["chaecine.png","채CINE"],["nangmanpage.png","낭만페이지"],["woongto.png","웅토"],["life4sec.png","인생4초"]];
export function mountNangmanBrand(client:HostSocketClient):void{
 const badge=document.createElement("aside");badge.hidden=true;badge.setAttribute("aria-label","낭만공작소 작품 소개");
 badge.style.cssText="position:fixed;right:14px;bottom:12px;z-index:45;pointer-events:none;display:none;align-items:center;gap:10px;background:#112820ed;color:#fff5dc;border:1px solid #f5ce8180;border-radius:14px;padding:9px 12px;font:600 13px system-ui;max-width:230px;box-shadow:0 3px 15px #0004";
 const logo=document.createElement("img");logo.src="/host/brand/logo.svg";logo.alt="";logo.width=36;logo.height=36;
 const art=document.createElement("img");art.alt="";art.width=44;art.height=44;art.style.borderRadius="9px";
 const copy=document.createElement("div"),title=document.createElement("strong"),subtitle=document.createElement("div");
 title.textContent="낭만공작소";subtitle.style.color="#f5ce81";copy.append(title,subtitle);badge.append(logo,art,copy);document.body.append(badge);
 let last="";
 client.subscribe(state=>{
  const round=state.room?.currentRound;
  const visible=state.connected&&!!round&&round.phase==="finished";
  badge.hidden=!visible;badge.style.display=visible?"flex":"none";
  if(!visible)return;
  const key=state.room!.code+":"+round.roundNumber;
  if(key===last)return;last=key;
  const work=works[(Math.max(1,round.roundNumber)-1)%works.length];
  art.src="/host/brand/"+work[0];subtitle.textContent=work[1];
 });
}
