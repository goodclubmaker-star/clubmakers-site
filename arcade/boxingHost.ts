import './styles.css';
import {sound} from './audio/sound.ts';
import {PracticeLink} from './practice/bot.ts';
import {KeyInput} from './tracking/input.ts';
import {startSpectator} from './views/spectator.ts';
declare const io:(ns:string,opts:object)=>any;
const app=document.getElementById('app')!;
const link=new PracticeLink(),input=new KeyInput();
startSpectator(app,link,{code:'낭만오락실'});
const dock=document.createElement('section');
dock.style.cssText='position:fixed;z-index:10000;right:18px;bottom:18px;max-width:280px;background:#13121eef;color:white;padding:15px;border:1px solid #777;border-radius:12px;display:grid;gap:8px;font:16px system-ui';
dock.innerHTML='<strong>3D 복싱 · 1인 대 AI (시험)</strong><span id="box-status">연결 중</span><img id="box-qr" alt="참가 QR" width="160" hidden><a id="box-join" style="color:white" hidden>참가 링크</a><button id="box-start" disabled>경기 시작</button><button id="box-mute">음향 끄기</button><a href="/host" style="color:white">낭만오락실 메뉴</a><small>휴대폰 터치 조작 · 종합 순위 미반영</small>';
document.body.append(dock);
const status=dock.querySelector<HTMLElement>('#box-status')!,start=dock.querySelector<HTMLButtonElement>('#box-start')!,image=dock.querySelector<HTMLImageElement>('#box-qr')!,join=dock.querySelector<HTMLAnchorElement>('#box-join')!,mute=dock.querySelector<HTMLButtonElement>('#box-mute')!;
const socket=io('/nangman-boxing',{transports:['websocket'],reconnection:false,auth:{role:'host'}});
let paired=false,started=false,ended=false,phase='lobby';
input.canPunch=false;
// Observable engine events for accessible status and deterministic browser QA.
let punches=0;
const onEvent=link.handlers.event;
link.handlers.event=ev=>{onEvent(ev);if(ev.e==='throw'&&ev.slot===0){dock.dataset.punchCount=String(++punches);dock.dataset.lastPunch=ev.punch.type}};
const state=link.handlers.state;
link.handlers.state=(s,r)=>{
 state(s,r);phase=s.phase;dock.dataset.phase=s.phase;input.gassed=s.fighters[0].gassed;input.canPunch=started&&!ended&&s.phase==='round'&&!s.paused&&s.fighters[0].status==='up'&&!s.fighters[0].exhausted;
 if(s.phase==='ended'&&!ended){ended=true;input.releaseRemote();socket.emit('end');status.textContent=s.result?.winner===0?'승리!':s.result?.winner===1?'AI 승리':'무승부';}
};
input.onTick=t=>{if(!started||ended)return;const now=performance.now();dock.dataset.guard=String(t.defense.guard);dock.dataset.duck=String(t.defense.duck);dock.dataset.slip=t.defense.slip;if(t.pose)link.handlers.pose(0,t.pose,t.defense);link.defense(t.defense,now);for(const p of t.punches)link.punch(p,p.at)};
void input.start();
function abort(){input.releaseRemote();if(started&&!ended&&phase!=='ended'){ended=true;link.abortTrial();socket.emit('end');status.textContent='경기 중단 · 페이지를 다시 열어 주세요.'}start.disabled=true}
socket.on('pairing',(p:{url:string;qr:string|null})=>{join.href=p.url;join.hidden=false;if(p.qr){image.src=p.qr;image.hidden=false}status.textContent='QR로 휴대폰 1대 연결'});
socket.on('phone',(v:boolean)=>{paired=v;if(!v&&started){abort();return}start.disabled=!v||started;status.textContent=v?'참가 완료 · 경기 시작':'휴대폰 연결 대기'});
socket.on('input',(p:{code:string;down:boolean})=>{if(started&&!ended&&!document.hidden)input.remoteKey(p.code,p.down)});
socket.on('release',()=>input.releaseRemote());
socket.on('disconnect',()=>{abort();status.textContent='연결 종료 · 새 QR을 발급하세요.'});
socket.on('connect_error',()=>{status.textContent='관리자 로그인 후 다시 접속하세요.'});
start.onclick=()=>{if(!paired||started||ended)return;start.disabled=true;void sound.unlock().then(()=>sound.startCrowd());socket.timeout(3000).emit('start',(err:unknown,ok:boolean)=>{if(err||!ok||!paired||document.hidden){abort();return}started=true;image.hidden=true;join.hidden=true;status.textContent='경기 진행 중';link.ready(true,true,'orthodox')})};
mute.onclick=()=>{sound.setMuted(!sound.muted);mute.textContent=sound.muted?'음향 켜기':'음향 끄기'};
document.addEventListener('visibilitychange',()=>{if(document.hidden)abort()});
