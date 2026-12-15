// P42: mount pinned Kaleydo World as an isolated baseball-only trial.
import {readFileSync,writeFileSync,copyFileSync,readdirSync,statSync} from "node:fs";
const root="/opt/kaleydo/";
function patch(file,from,to){const s=readFileSync(file,"utf8");if(s.split(from).length!==2)throw Error("Derby anchor "+file+" "+from.slice(0,90));writeFileSync(file,s.replace(from,to))}
patch(root+"vite.config.ts","base: '/',","base: '/derby/',");
patch(root+"src/tv/core/link.ts","fetch('/api/info',","fetch('/derby/api/info',");
patch(root+"src/tv/core/link.ts","${location.host}/ws?${q}","${location.host}/derby/ws?${q}");
patch(root+"src/pad/link.ts","${location.host}/ws?role=pad&${this.qs()}","${location.host}/derby/ws?role=pad&key=${encodeURIComponent(location.hash.slice(1))}&${this.qs()}");
// Do not expose the upstream LAN SSE, POST or capture endpoints.
const link=root+"src/pad/link.ts";
let s=readFileSync(link,"utf8");const a=s.indexOf("  private startHTTP() {"),b=s.indexOf("  private async flush()",a);
if(a<0||b<=a)throw Error("Derby HTTP fallback anchor");
s=s.slice(0,a)+"  private startHTTP() { this.setStatus('offline'); this.transport='none'; }\n\n"+s.slice(b);writeFileSync(link,s);
const join=root+"src/tv/ui/join.ts";
patch(join,"if (this.link.cloud) {","if (this.link.cloud || u.startsWith(location.origin+'/derby/')) {");
patch(join,"this.url.replaceChildren('No camera? Go to ', h('b', null, `${location.host}/c`), ' · code ', h('b', null, this.link.room ?? ''));","this.url.replaceChildren('QR로 최대 4명 참가 · 안전거리를 유지하세요.');");
const flow=root+"src/tv/flow.ts";
patch(flow,"const sports = Flow.SPORTS;","const sports = Flow.SPORTS.filter((sp):boolean=>sp.id==='baseball');");
patch(flow,"name: 'Home Run Derby', tag: 'Swing for the fences'","name: '홈런 더비', tag: '타이밍과 스윙으로 담장을 넘기세요'");

// Korean setup labels; retain the original physics, camera, sound and result logic.
patch(flow,"h('h2', null, 'Home Run Derby')","h('h2', null, '3D 홈런 더비')");
patch(flow,"h('div', { class: 'row go' }, 'Play ball!')","h('div', { class: 'row go' }, '경기 시작!')");
patch(flow,"let ci = c ? Math.max(0, counts.indexOf(c.pitches)) : 1;","let ci = c ? Math.max(0, counts.indexOf(c.pitches)) : 0;");
// Prefix runtime brand paths that Vite's base does not rewrite.
for(const f of ["src/tv/flow.ts","src/pad/main.ts"]){const p=root+f;writeFileSync(p,readFileSync(p,"utf8").replaceAll("'/brand/","'/derby/brand/"))}
patch(root+"index.html","<title>Kaleydo World</title>",'<meta name="referrer" content="no-referrer" /><title>낭만오락실 · 3D 홈런 더비</title>');
// TV fallback when the separate derby tab is opened directly or the original host tab was closed.
patch(root+"index.html","<div id=\"ui\"></div>",'<div id="ui"></div><a id="nangman-derby-menu" href="/host" style="position:fixed;right:max(12px,env(safe-area-inset-right));bottom:max(12px,env(safe-area-inset-bottom));z-index:1000;padding:8px 12px;border-radius:8px;background:#17172b;color:#fff;text-decoration:underline;font:600 14px system-ui">낭만오락실 메뉴</a>');
patch(root+"controller.html",'<link rel="manifest" href="/controller.webmanifest" />','<meta name="referrer" content="no-referrer" />');
patch(root+"controller.html","<title>Kaleydo World Remote</title>","<title>낭만오락실 · 홈런 컨트롤러</title>");
const app="apps/server/src/app.ts";
copyFileSync("/tmp/nangman/derbyRelay.ts","apps/server/src/network/socket/derbyRelay.ts");
patch(app,'import {installFruitRelay} from "./network/socket/fruitRelay.js";','import {installFruitRelay} from "./network/socket/fruitRelay.js";\nimport {installDerbyRelay} from "./network/socket/derbyRelay.js";');
patch(app,'  installFruitRelay(io.of("/nangman-fruit") as unknown as Namespace,environment.publicControllerOrigin,code=>roomStore.get(code));','  installFruitRelay(io.of("/nangman-fruit") as unknown as Namespace,environment.publicControllerOrigin,code=>roomStore.get(code));\n  installDerbyRelay(httpServer,environment.publicControllerOrigin,code=>roomStore.get(code));');
const http="apps/server/src/network/http/createHttpServer.ts";
patch(http,'import { adminLogin, handleTournament }','import { isAdmin as derbyAdmin, adminLogin, handleTournament }');
patch(http,'    if (url.pathname === "/health") {','    if(url.pathname==="/derby/api/info"){response.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});response.end(JSON.stringify({cloud:false}));return}\n    if(url.pathname==="/derby/index.html"&&!derbyAdmin(request.headers.cookie)){response.writeHead(302,{location:"/nangman-admin"});response.end();return}\n    if (url.pathname === "/health") {');
patch(http,'  ".woff2": "font/woff2"','  ".woff2": "font/woff2",\n  ".wasm": "application/wasm",\n  ".mp4": "video/mp4"');
const h=readFileSync(http,"utf8");writeFileSync(http,h.replaceAll('pathname.startsWith("/fruit/")','(pathname.startsWith("/fruit/")||pathname.startsWith("/derby/"))'));
patch("apps/host/src/shell/hostShell.ts",'과일 자르기 · 4인 모션 시험</a></div>','과일 자르기 · 4인 모션 시험</a><a href="/derby/index.html" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;padding:8px">홈런 더비 · 4인 모션 시험</a></div>');
console.log("P42 pinned original Kaleydo baseball trial prepared");

// P44-A: dedicated game cards for smaller separate-QR games.
// Existing automatic native tournament buttons remain unchanged.
const manualGames=[
 ["flatterfluff","움직이는 표적 맞히기","최대 6인 · 기본 60초","/?small=flatterfluff",4],
 ["chaos-kommando","지형 파괴 대전","최대 6인 · 턴당 20초","/?small=chaos-kommando",4],
 ["fruit","과일 자르기","최대 4인 · 30/60/90초 모션","/fruit/games/fruit-ninja/index.html",4],
 ["derby","3D 홈런 더비","최대 4인 · 기본 5구","/derby/index.html",4],
 ["boxing","3D 복싱","2인 대전 · 30/45/60초 · 1~3R","/boxing/index.html?mode=versus",2]
];
const shellPath="apps/host/src/shell/hostShell.ts";
const oldLinks=manualGames.slice(0,4).map((g,i)=>'<a href="'+g[3]+'" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;padding:8px">'+["표적 맞히기 · 6인 시험","지형 파괴 · 6인 시험","과일 자르기 · 4인 모션 시험","홈런 더비 · 4인 모션 시험"][i]+'</a>').join("");
const cards=manualGames.map(([id,name,meta,url,size])=>'<article data-na-special="'+id+'"><strong>'+name+'</strong><small>'+meta+'</small><div><a href="'+url+'" target="_blank" rel="noopener noreferrer">바로 경기</a><button type="button" data-na-heat="'+id+'">대진표 · '+size+'인 조</button></div></article>').join("");
patch(shellPath,oldLinks+'</div>','</div><section class="na-special-games" data-na-special-games><header><strong>체감형 · 별도 QR 경기</strong><small>기존 대기실 유지 · 별도 QR 5종 자동 순위 · 동점은 진행자 확정</small></header><div class="na-special-grid">'+cards+'</div></section>');
const tournament="apps/host/src/app/nangmanTournament.ts";
const preset='<button type="button" data-native-preset="drift-racer">드리프트 레이서 · 4인</button>';
patch(tournament,preset,preset+manualGames.map(([id,name,,,size])=>'<button type="button" data-native-preset="'+id+'">'+name+' · '+size+'인 조</button>').join(""));
patch(tournament,'   const hockey=button.dataset.nativePreset==="air-hockey";',`   const manualGames=${JSON.stringify(manualGames)};
   const manual=manualGames.find(g=>g[0]===button.dataset.nativePreset);
   if(manual){
    details.querySelector<HTMLInputElement>('[name="game"]')!.value=String(manual[1]);
    details.querySelector<HTMLSelectElement>('[name="size"]')!.value=String(manual[4]);return;
   }
   const hockey=button.dataset.nativePreset==="air-hockey";`);
patch(tournament,'     card.append(el("small","재경기는 결과를 확정하지 않고 원본 게임을 다시 실행하세요."));',`     const externalGames=${JSON.stringify(manualGames)};
     const external=externalGames.find(g=>g[1]===data.game);
     if(external){
      const a=document.createElement("a");const auto=external[0]==="flatterfluff"||external[0]==="chaos-kommando",fruit=external[0]==="fruit"||external[0]==="derby"||external[0]==="boxing";const params=new URLSearchParams({small:String(external[0]),parent:roomCode,revision:String(data.revision),match:match.id,instance:data.instance,expected:String(match.players.length)});a.href=auto?"/?"+params.toString():fruit?String(external[3])+(String(external[3]).includes("?")?"&":"?")+params.toString():String(external[3]);a.target="_blank";a.rel="noopener noreferrer";a.textContent="현재 조 경기 열기";a.dataset.manualHeat=String(external[0]);a.style.cssText="display:block;color:#f5ce81;padding:12px 0;font-weight:800";
      card.append(a,el("small","이번 조: "+match.players.map(p=>p.name).join(", ")+(auto?" · 기존 참가 기기의 새 탭으로 입장하면 종료 결과가 자동 반영됩니다. 동점/중단은 재경기 또는 수동 확정하세요. 지형 파괴는 우승자 우선, 나머지는 게임 점수 순입니다.":fruit?" · 기존 참가 기기로 입장하세요. 진행자 화면의 점수가 자동 반영되며 동점/중단은 재경기 또는 수동 확정합니다.":" · 새 QR로 해당 참가자만 입장. 화면의 결과를 확인한 뒤 대진표에서 직접 순위를 확정하세요. 자동 점수 전송은 지원하지 않습니다.")));
     }
     card.append(el("small","재경기는 결과를 확정하지 않고 원본 게임을 다시 실행하세요."));`);

 // P44-D2C: local authenticated heat adapter, retain original baseball physics and ranking.
patch(root+"src/tv/core/link.ts",'${location.host}/derby/ws?${q}','${location.host}/derby/ws?${q}${location.search? "&"+new URLSearchParams(location.search).toString():""}');
patch(root+"src/tv/core/link.ts","      let m: ServerToTV;",`      try{const a=JSON.parse(ev.data);if(a.type==='arcade-result-ack'){const n=document.getElementById('nangman-derby-result');if(n)n.textContent=a.ok?'종합 순위 반영 완료':'자동 반영 안 됨 · 동점/중단 확인 후 수동 확정 또는 새 경기방';return}}catch{}
      let m: ServerToTV;`);
patch(root+"src/pad/link.ts","      this.transport = 'ws';\n      this.setStatus('online');",`      const parent=new URLSearchParams(location.search).get('parent');
      if(parent){try{const s=JSON.parse(localStorage.getItem('open-party-lab.reconnect-session:'+parent)||localStorage.getItem('open-party-lab.reconnect-session')||'null');ws.send(JSON.stringify({type:'arcade-auth',deviceId:localStorage.getItem('open-party-lab.device-id'),reconnectToken:s?.roomCode===parent?s.reconnectToken:null}))}catch{ws.close();return}}
      this.transport = 'ws';
      this.setStatus('online');`);
patch(flow,"    this.hrCfg = cfg;\n    this.go(null);",`    const params=new URLSearchParams(location.search);
    if(params.has('parent')){
      const n=Number(params.get('expected')),seats=this.app.input.activeSeats;
      if(this.app.link.ws?.readyState!==WebSocket.OPEN||n<2||n>4||seats.length!==n||seats.some(st=>!st.pid)){window.alert('이번 조 참가자 전원이 기존 기기로 입장해야 합니다.');return}
      cfg={...cfg,cpu:-1};
      this.app.link.ws.send(JSON.stringify({type:'arcade-start',pitches:cfg.pitches}));
    }
    this.hrCfg = cfg;
    this.go(null);`);
patch(flow,"          else this.go(this.baseballResults(e.ranking));",`          else {
            this.go(this.baseballResults(e.ranking));
            if(new URLSearchParams(location.search).has('parent')){
              const rows=g.hitters.map((_,i)=>({pid:padOf(i),hr:g.homeRuns(i),total:Math.round(g.total(i)),count:g.log[i]?.length??0}));
              const n=document.createElement('div');n.id='nangman-derby-result';n.textContent='결과 확인 중…';n.style.cssText='position:fixed;top:12px;right:12px;z-index:9999;background:#17172b;color:white;padding:10px;border-radius:8px';document.getElementById(n.id)?.remove();document.body.append(n);
              if(this.app.link.ws?.readyState===WebSocket.OPEN)this.app.link.ws.send(JSON.stringify({type:'arcade-result',rows}));else n.textContent='연결 끊김 · 수동 확정';
            }
          }`);

// P45-A event agenda UI. Use the existing authenticated tournament endpoint.
patch(tournament,' function draw(){',"// P45-A: event roster and ordered game plan (separate from active tournament).\nconst agendaTitles=[\"움직이는 표적 맞히기\",\"지형 파괴 대전\",\"과일 자르기\",\"3D 홈런 더비\",\"3D 복싱\",\"3D 에어하키\",\"3D 드리프트 레이서\"];\nconst agendaBox=document.createElement(\"details\");agendaBox.id=\"na-agenda\";agendaBox.style.cssText=\"border:1px solid #829984;padding:12px;border-radius:10px;margin:12px 0\";\nagendaBox.innerHTML='<summary>행사 진행 · 명단과 경기 순서</summary><p>대기실의 연결된 참가자를 가져오고 경기 순서를 정하세요. 저장은 대진표를 시작하지 않습니다.</p><div data-agenda-roster></div><button type=\"button\" data-agenda-capture>현재 참가자 명단 가져오기</button><div data-agenda-games></div><select aria-label=\"추가할 경기\" data-agenda-add></select><button type=\"button\" data-agenda-append>경기 추가</button><button type=\"button\" data-agenda-save>행사 일정 저장</button><div data-agenda-progress></div><button type=\"button\" data-agenda-start>다음 종목 대진표 만들기</button><p data-agenda-status role=\"status\"></p>';\ndetails.before(agendaBox);\ntype Agenda={revision:number;players:Entrant[];games:string[];updatedAt:number;completed?:string[];activeInstance?:string};\nlet agenda:Agenda|null=null,agendaCode=\"\",agendaBusy=false,agendaLoaded=false,agendaDirty=false,agendaSerial=0;\nlet agendaRoster:Entrant[]=[],agendaOrder=agendaTitles.slice(0,5);\nconst agRoster=agendaBox.querySelector<HTMLElement>(\"[data-agenda-roster]\")!,agGames=agendaBox.querySelector<HTMLElement>(\"[data-agenda-games]\")!,agAdd=agendaBox.querySelector<HTMLSelectElement>(\"[data-agenda-add]\")!,agStatus=agendaBox.querySelector<HTMLElement>(\"[data-agenda-status]\")!,agSave=agendaBox.querySelector<HTMLButtonElement>(\"[data-agenda-save]\")!,agCapture=agendaBox.querySelector<HTMLButtonElement>(\"[data-agenda-capture]\")!,agAppend=agendaBox.querySelector<HTMLButtonElement>(\"[data-agenda-append]\")!;\nconst agProgress=agendaBox.querySelector<HTMLElement>('[data-agenda-progress]')!,agStart=agendaBox.querySelector<HTMLButtonElement>('[data-agenda-start]')!;\nfunction agButton(label:string,fn:()=>void,disabled=false){const b=document.createElement(\"button\");b.type=\"button\";b.textContent=label;b.disabled=disabled;b.onclick=fn;return b}\nfunction agDraw(){\n const state=client.getState(),online=state.connected&&state.room?.code===agendaCode;\n const live=new Set(state.room?.players.filter(p=>p.connected).map(p=>p.id)??[]);\n const locked=Boolean(agenda?.activeInstance||agenda?.completed?.length);\n const completed=agenda?.completed??[],nextGame=agenda?.games[completed.length];\n const active=Boolean(agenda?.activeInstance&&data?.instance===agenda.activeInstance&&!data.champion);\n agProgress.replaceChildren(el(\"strong\",\"행사 진행 \"+completed.length+\" / \"+(agenda?.games.length??agendaOrder.length)));\n if(active&&data){const remaining=data.stages.at(-1)?.matches.filter(m=>m.winner===null)??[];const now=remaining[0],next=remaining[1];agProgress.append(el(\"p\",\"현재 종목 · \"+data.game));if(now)agProgress.append(el(\"p\",\"현재 조 · \"+now.players.map(p=>p.name).join(\", \")));if(next)agProgress.append(el(\"p\",\"다음 대기 조 · \"+next.players.map(p=>p.name).join(\", \")));else agProgress.append(el(\"p\",\"다음 조는 현재 경기 결과 확정 후 결정됩니다.\"))}\n else if(agenda?.activeInstance)agProgress.append(el(\"p\",\"현재 대진표 확인 중…\"));\n else agProgress.append(el(\"p\",nextGame?\"다음 종목 · \"+nextGame:agenda?\"모든 예정 경기 완료\":\"일정을 먼저 저장하세요.\"));\n agStart.textContent=nextGame?nextGame+\" · 대진표 만들기\":\"모든 예정 경기 완료\";\n agStart.disabled=!online||!agendaLoaded||agendaBusy||agendaDirty||!agenda||!!agenda.activeInstance||!nextGame||!!data&&!data.champion||!agenda.players.every(p=>live.has(p.id));\n agRoster.replaceChildren(el(\"strong\",\"참가 명단 \"+agendaRoster.length+\" / 15명\"));\n for(const p of agendaRoster){const row=el(\"p\",p.name+(live.has(p.id)?\" · 연결\":\" · 연결 대기\"));agRoster.append(row)}\n agGames.replaceChildren(el(\"strong\",\"경기 순서\"));\n agendaOrder.forEach((name,i)=>{const row=el(\"div\",\"\");row.style.cssText=\"display:flex;gap:4px;align-items:center;flex-wrap:wrap;margin:6px 0\";row.append(el(\"span\",String(i+1)+\". \"+name),agButton(\"↑\",()=>{[agendaOrder[i-1],agendaOrder[i]]=[agendaOrder[i],agendaOrder[i-1]];agendaDirty=true;agDraw()},i===0||agendaBusy||locked),agButton(\"↓\",()=>{[agendaOrder[i+1],agendaOrder[i]]=[agendaOrder[i],agendaOrder[i+1]];agendaDirty=true;agDraw()},i===agendaOrder.length-1||agendaBusy||locked),agButton(\"삭제\",()=>{agendaOrder.splice(i,1);agendaDirty=true;agDraw()},agendaBusy||locked));agGames.append(row)});\n agAdd.replaceChildren(...agendaTitles.filter(g=>!agendaOrder.includes(g)).map(g=>{const o=document.createElement(\"option\");o.value=g;o.textContent=g;return o}));\n agAppend.disabled=locked||agendaBusy||!agAdd.options.length;agCapture.disabled=locked||!online||agendaBusy||!agendaLoaded;agSave.disabled=locked||!online||!agendaLoaded||agendaBusy||agendaRoster.length<2||!agendaOrder.length;\n}\nasync function agRequest(save=false,start=false){\n if(!agendaCode||agendaBusy||!client.getState().connected)return;\n const code=agendaCode,serial=++agendaSerial;agendaBusy=true;agDraw();\n try{\n  const res=await fetch(\"/nangman-tournament/\"+encodeURIComponent(code)+\"?agenda=1\",save||start?{method:\"POST\",headers:{\"Content-Type\":\"application/json\"},cache:\"no-store\",body:JSON.stringify((start?{action:\"agenda-start\",agendaRevision:agenda?.revision??0,revision:data?.revision??0}:{action:\"agenda-save\",agendaRevision:agenda?.revision??0,players:agendaRoster,games:agendaOrder}))}:{cache:\"no-store\"});\n  const json=await res.json() as {agenda?:Agenda|null;tournament?:State;error?:string};\n  if(code!==agendaCode||serial!==agendaSerial)return;\n  if(!res.ok){agStatus.textContent=json.error??\"일정 저장 실패\";if(res.status===409)agendaLoaded=false;return}\n  if(start&&json.tournament){data=json.tournament;loaded=true;paintKey=\"\";details.open=true;draw()}\n  agenda=json.agenda??null;agendaLoaded=true;agendaDirty=false;agendaRoster=agenda?.players??[];agendaOrder=agenda?.games??agendaTitles.slice(0,5);agStatus.textContent=agenda?\"저장된 행사 일정 · \"+agenda.games.length+\"개 경기\":\"새 행사 일정\";\n }catch{if(serial===agendaSerial)agStatus.textContent=\"연결을 확인하세요.\"}\n finally{if(serial===agendaSerial){agendaBusy=false;agDraw()}}\n}\nagCapture.onclick=()=>{if(agendaRoster.length&&!confirm(\"기존 명단을 현재 연결 참가자로 교체할까요?\"))return;agendaRoster=client.getState().room?.players.filter(p=>p.connected).map(p=>({id:p.id,name:p.name}))??[];agendaDirty=true;agDraw()};\nagAppend.onclick=()=>{if(agAdd.value&&!agendaOrder.includes(agAdd.value)){agendaOrder.push(agAdd.value);agendaDirty=true;agDraw()}};\nagSave.onclick=()=>void agRequest(true);\nagStart.onclick=()=>{if(!agStart.disabled&&confirm(\"저장된 참가 명단으로 다음 종목 대진표를 만들까요?\"))void agRequest(false,true)};\nwindow.setInterval(()=>{if(agendaBox.open&&!document.hidden&&!agendaDirty){void agRequest();if(!details.open)void request()}},3000);\nagendaBox.addEventListener(\"toggle\",()=>{if(agendaBox.open&&!agendaDirty)void agRequest()});\nclient.subscribe(s=>{const code=s.room?.code??\"\";if(code!==agendaCode){agendaCode=code;agendaSerial++;agendaBusy=false;agendaLoaded=false;agendaDirty=false;agenda=null;agendaRoster=[];agendaOrder=agendaTitles.slice(0,5);if(agendaBox.open&&code&&s.connected)void agRequest()}if(agendaBox.open)agDraw()});\nagDraw();\n\n function draw(){");
