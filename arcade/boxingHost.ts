import './styles.css';
import {sound} from './audio/sound.ts';
import {PracticeLink} from './practice/bot.ts';
import {KeyInput} from './tracking/input.ts';
import {startSpectator} from './views/spectator.ts';
import {Match} from '../../shared/match.ts';
import {noopHandlers,type MatchLink} from './net/link.ts';
import type {DefenseState,Punch,Slot,Stance,WirePose} from '../../shared/types.ts';
declare const io:(ns:string,opts:object)=>any;

// Both modes use the original Match simulation; versus replaces only the bot input.
class VersusLink implements MatchLink {
 readonly slot=null;
 handlers=noopHandlers();
 private match=new Match();
 private lastState=0;
 constructor(){setInterval(()=>{const now=performance.now();this.match.tick(now);this.flush();if(now-this.lastState>50){this.lastState=now;this.handlers.state(this.match.snapshot(),null)}},1000/60)}
 punch(_p:Punch,_at:number):void{}
 defense(_d:DefenseState,_at:number):void{}
 pose(_p:WirePose):void{}
 ready(ready:boolean,calibrated:boolean,_stance:Stance):void{if(ready&&calibrated)this.match.start(performance.now())}
 punchFor(slot:Slot,p:Punch,at:number){this.match.punch(slot,p,at,performance.now());this.flush()}
 defenseFor(slot:Slot,d:DefenseState,at:number){this.match.setDefense(slot,d,at,performance.now())}
 configureArcadeTiming(roundMs:number,rounds:number):boolean{return this.match.configureArcadeTiming(roundMs,rounds)}
 abortTrial(){this.match.pause(performance.now(),'interrupted');this.flush()}
 private flush(){for(const e of this.match.drain())this.handlers.event(e)}
}
const params=new URLSearchParams(location.search),bound=params.has('parent'),versus=bound||params.get('mode')==='versus',total=versus?2:1;
const app=document.getElementById('app')!;
const link=versus?new VersusLink():new PracticeLink(),inputs=Array.from({length:total},()=>new KeyInput());
startSpectator(app,link,{code:'낭만오락실'});
const dock=document.createElement('section');
dock.style.cssText='position:fixed;z-index:10000;right:18px;bottom:18px;max-width:280px;background:#13121eef;color:white;padding:15px;border:1px solid #777;border-radius:12px;display:grid;gap:8px;font:16px system-ui';
dock.innerHTML='<span id="box-status">연결 중</span><details open><summary style="cursor:pointer;color:#f5ce81;font-weight:800">복싱 진행자 메뉴</summary><div style="display:grid;gap:8px;padding-top:8px"><strong>3D 복싱 · '+(versus?'2인 대전':'1인 대 AI')+' (시험)</strong><small>게임 방법: 휴대폰에서 펀치 유형을 고르고 터치 또는 모션으로 공격하세요. 방어 버튼으로 막으세요. 라운드 점수 또는 KO로 승자를 정합니다.</small><img id="box-qr" alt="참가 QR" width="160" hidden><a id="box-join" style="color:white" hidden>참가 링크</a><label>라운드 시간 <select id="box-duration"><option value="30">30초</option><option value="45">45초</option><option value="60" selected>60초</option></select></label><label>라운드 수 <select id="box-rounds"><option value="1">1</option><option value="2">2</option><option value="3" selected>3</option></select></label><button id="box-start" disabled>경기 시작</button><button id="box-mute">음향 끄기</button><a id="box-mode" style="color:white" href="'+(versus?'?mode=ai':'?mode=versus')+'">'+(versus?'AI 대전으로':'2인 대전으로')+'</a><small>'+ (bound?'토너먼트 · 기존 참가 기기로 입장':'휴대폰 터치 조작 · 종합 순위 미반영')+'</small></div></details><a id="box-menu" href="/host" style="color:#fff5dc;padding:8px;display:block">낭만오락실 메뉴</a>';
const returnRoom=params.get("parent")||params.get("returnRoom");
if(returnRoom&&/^[A-Z0-9]{4}$/.test(returnRoom))dock.querySelector<HTMLAnchorElement>("#box-menu")!.href="/host?room="+returnRoom+"&menu=1";
document.body.append(dock);
const boxDetails=dock.querySelector<HTMLDetailsElement>("details")!;
const boxSummary=boxDetails.querySelector("summary")!;
const status=dock.querySelector<HTMLElement>('#box-status')!,start=dock.querySelector<HTMLButtonElement>('#box-start')!,image=dock.querySelector<HTMLImageElement>('#box-qr')!,join=dock.querySelector<HTMLAnchorElement>('#box-join')!,mute=dock.querySelector<HTMLButtonElement>('#box-mute')!,mode=dock.querySelector<HTMLAnchorElement>('#box-mode')!;
const duration=dock.querySelector<HTMLSelectElement>('#box-duration')!,rounds=dock.querySelector<HTMLSelectElement>('#box-rounds')!;
if(bound||params.has("practiceParent"))mode.style.display='none';
const syncTiming=()=>link.configureArcadeTiming(Number(duration.value)*1000,Number(rounds.value));
duration.onchange=rounds.onchange=()=>{syncTiming()};syncTiming();
const socket=io('/nangman-boxing',{transports:['websocket'],reconnection:false,auth:{role:'host',mode:versus?'versus':'ai',heat:bound?Object.fromEntries(params):undefined,practiceParent:params.get("practiceParent")??undefined}});
let paired=0,starting=false,started=false,ended=false,phase='lobby';
const releaseAll=()=>inputs.forEach(input=>{input.canPunch=false;input.releaseRemote()});
releaseAll();
// Presentation only: use actual Match outcomes, not input gestures.
const impact=document.createElement('div');impact.id='box-impact';impact.hidden=true;impact.setAttribute('aria-hidden','true');impact.style.cssText="position:fixed;left:50%;top:22%;transform:translateX(-50%);max-width:85vw;box-sizing:border-box;text-align:center;z-index:9000;pointer-events:none;padding:12px 28px;border:2px solid #f5ce81;border-radius:12px;background:#101b28e8;color:#ffe3a1;font:900 clamp(22px,4vw,56px)/1.2 system-ui;text-shadow:0 2px 4px #000;box-shadow:0 6px 24px #0006;overflow-wrap:anywhere;top:19%";document.body.append(impact);
let impactTimer=0,lastImpact=-Infinity,impactPriority=0;
function clearImpact(){clearTimeout(impactTimer);impact.hidden=true;impactPriority=0;lastImpact=-Infinity}
function showImpact(label:string,priority:number){
 if(document.hidden||!started||ended)return;
 const now=performance.now();if(now-lastImpact<450&&priority<=impactPriority)return;
 lastImpact=now;impactPriority=priority;clearTimeout(impactTimer);impact.textContent=label;impact.hidden=false;
 impactTimer=window.setTimeout(()=>{impact.hidden=true;impactPriority=0},priority>=3?1100:650);
}
const punches=[0,0],onEvent=link.handlers.event;
link.handlers.event=ev=>{
 onEvent(ev);
 if(ev.e==='land'&&ev.outcome==='hit'&&ev.damage>0)showImpact((ev.attacker===0?'빨강':'파랑')+' · '+(ev.stagger?'강타!':'유효 타격'),ev.stagger?2:1);
 if(ev.e==='knockdown')showImpact('DOWN! · '+(ev.slot===0?'빨강':'파랑'),3);
 if(ev.e==='roundStart')showImpact('ROUND '+ev.round,3);
 if(ev.e==='throw'){dock.dataset['punchCount'+ev.slot]=String(++punches[ev.slot]);dock.dataset['lastPunch'+ev.slot]=ev.punch.type;if(ev.slot===0){dock.dataset.punchCount=String(punches[0]);dock.dataset.lastPunch=ev.punch.type}}
};
const state=link.handlers.state;
link.handlers.state=(s,r)=>{
 state(s,r);phase=s.phase;dock.dataset.phase=s.phase;dock.dataset.clockMs=String(s.clockMs);dock.dataset.round=String(s.round);
 inputs.forEach((input,i)=>{const f=s.fighters[i];input.gassed=f.gassed;input.canPunch=started&&!ended&&s.phase==='round'&&!s.paused&&f.status==='up'&&!f.exhausted});
 if(s.phase==='ended'&&!ended){
  ended=true;clearImpact();releaseAll();const result=s.result;
  const label=result?.winner===0?(versus?'빨강 승리!':'승리!'):result?.winner===1?(versus?'파랑 승리!':'AI 승리'):'무승부';
  status.textContent=label;boxSummary.textContent='🏆 '+label+' · 메뉴';mode.hidden=false;
  impact.textContent="🏆 "+label;impact.hidden=false;impact.removeAttribute("aria-hidden");
  if(bound&&result&&result.winner!==null&&['ko','tko','decision'].includes(result.kind)){
   status.textContent=label+' · 결과 확인 중…';
   socket.timeout(3000).emit('boxing-result',{kind:result.kind,winner:result.winner,round:s.round},(err:unknown,ok:boolean)=>{status.textContent=label+(err||!ok?' · 자동 반영 안 됨, 대진표에서 확인':' · 종합 순위 반영 완료');if(!err&&ok)dock.querySelector<HTMLAnchorElement>("#box-menu")!.textContent="다음 조 경기 준비 ▶";socket.emit('end')});
  }else{socket.emit('end');if(bound)status.textContent=label+' · 재경기 또는 진행자 확정'}
 }
};
inputs.forEach((input,i)=>{
 const slot=i as Slot;
 input.onTick=t=>{
  if(!started||ended)return;
  const now=performance.now();
  dock.dataset['guard'+i]=String(t.defense.guard);
  if(i===0){dock.dataset.guard=String(t.defense.guard);dock.dataset.duck=String(t.defense.duck);dock.dataset.slip=t.defense.slip}
  if(t.pose)link.handlers.pose(slot,t.pose,t.defense);
  if(link instanceof VersusLink){link.defenseFor(slot,t.defense,now);for(const p of t.punches)link.punchFor(slot,p,p.at)}
  else{link.defense(t.defense,now);for(const p of t.punches)link.punch(p,p.at)}
 };
 void input.startRemote();
});
function abort(){
 clearImpact();releaseAll();
 if((starting||started)&&!ended&&phase!=='ended'){ended=true;starting=false;link.abortTrial();socket.emit('end');status.textContent='경기 중단 · 페이지를 다시 열어 주세요.';mode.hidden=false}
 start.disabled=true;
}
socket.on('pairing',(p:{url:string;qr:string|null})=>{join.href=p.url;join.hidden=bound||params.has('practiceParent');if(p.qr&&!join.hidden){image.src=p.qr;image.hidden=false}status.textContent=(bound||params.has('practiceParent')?'기존 휴대폰의 참가 버튼을 누르세요 · ':'QR로 휴대폰 ')+total+'대 연결'});
socket.on('phone',(n:number)=>{paired=n;if(n<total&&(starting||started)){abort();return}if(ended)return;start.disabled=n!==total||starting||started;status.textContent=n===total?'참가 완료 · 경기 시작':'참가 '+n+' / '+total+'명'});
socket.on('input',(p:{code:string;down:boolean;slot:number})=>{if(started&&!ended&&!document.hidden&&Number.isInteger(p.slot))inputs[p.slot]?.remoteKey(p.code,p.down)});
socket.on('release',(p:{slot:number})=>{inputs[p.slot]?.releaseRemote()});
socket.on('disconnect',()=>{abort();status.textContent='연결 종료 · 기존 게임 메뉴에서 다시 열어 주세요.'});
socket.on('connect_error',()=>{status.textContent='경기방 연결 실패 · 기존 메뉴로 돌아가 참가 상태를 확인하세요.'});
start.onclick=()=>{
 if(paired!==total||started||starting||ended)return;
 if(!syncTiming())return;
 duration.disabled=rounds.disabled=true;starting=true;start.disabled=true;mode.hidden=true;void sound.unlock().then(()=>sound.startCrowd());
 socket.timeout(3000).emit('boxing-start',{roundMs:Number(duration.value)*1000,rounds:Number(rounds.value)},(err:unknown,ok:boolean)=>{if(err||!ok||paired!==total||document.hidden||ended){abort();return}starting=false;started=true;image.hidden=true;join.hidden=true;status.textContent='경기 진행 중';boxDetails.open=false;link.ready(true,true,'orthodox')});
};
mute.onclick=()=>{sound.setMuted(!sound.muted);mute.textContent=sound.muted?'음향 켜기':'음향 끄기'};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(starting||started))abort()});
