// P41: reuse the exact OpenWii fruit game, motion stack and controller UI.
import {readFileSync,writeFileSync,mkdirSync,cpSync,copyFileSync} from "node:fs";
const source="/opt/openwii",dest="apps/host/public/fruit";
mkdirSync(dest+"/games/fruit-ninja",{recursive:true});
mkdirSync(dest+"/vendor/three",{recursive:true});
cpSync(source+"/games/fruit-ninja",dest+"/games/fruit-ninja",{recursive:true,filter:p=>!p.endsWith(".test.mjs")});
cpSync(source+"/core",dest+"/core",{recursive:true,filter:p=>!p.endsWith(".test.mjs")});
cpSync(source+"/node_modules/three/build",dest+"/vendor/three",{recursive:true});
copyFileSync(source+"/LICENSE",dest+"/LICENSE-OpenWii.txt");
copyFileSync(source+"/node_modules/three/LICENSE",dest+"/LICENSE-three.txt");
for(const f of ["controller.html","controller.js"])copyFileSync(source+"/public/"+f,dest+"/"+f);
function patch(file,from,to){const s=readFileSync(file,"utf8");if(s.split(from).length!==2)throw Error("Fruit source anchor "+file+" "+from.slice(0,100));writeFileSync(file,s.replace(from,to))}
const app="apps/server/src/app.ts";
copyFileSync("/tmp/nangman/fruitRelay.ts","apps/server/src/network/socket/fruitRelay.ts");
patch(app,'  const io = createIo(httpServer, environment);','  const io = createIo(httpServer, environment);\n  installFruitRelay(io.of("/nangman-fruit") as unknown as Namespace,environment.publicControllerOrigin,code=>roomStore.get(code));');
patch(app,'import { createIo } from "./network/socket/createIo.js";','import { createIo } from "./network/socket/createIo.js";\nimport {installFruitRelay} from "./network/socket/fruitRelay.js";\nimport type {Namespace} from "socket.io";');
const http="apps/server/src/network/http/createHttpServer.ts";
patch(http,'      "cache-control": extname(filePath) === ".html" ? "no-cache" : "public, max-age=31536000, immutable",','      "cache-control": pathname.startsWith("/fruit/")||extname(filePath) === ".html" ? "no-cache" : "public, max-age=31536000, immutable",');
patch(http,'      filePath = resolve(surfaceRoot, "index.html");\n    }\n  } catch {\n    filePath = resolve(surfaceRoot, "index.html");','      if(pathname.startsWith("/fruit/"))return false;\n      filePath = resolve(surfaceRoot, "index.html");\n    }\n  } catch {\n    if(pathname.startsWith("/fruit/"))return false;\n    filePath = resolve(surfaceRoot, "index.html");');
patch("apps/host/src/shell/hostShell.ts",'지형 파괴 · 6인 시험</a></div>','지형 파괴 · 6인 시험</a><a href="/fruit/games/fruit-ninja/index.html" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;padding:8px">과일 자르기 · 4인 모션 시험</a></div>');
patch(dest+"/core/net.js","io({ transports: ['websocket', 'polling'] })","io('/nangman-fruit',{ transports:['websocket'],reconnection:false,auth:{role:'game',heat:new URLSearchParams(location.search).has('parent')?Object.fromEntries(new URLSearchParams(location.search)):undefined,practiceParent:new URLSearchParams(location.search).get('practiceParent')??undefined,expected:new URLSearchParams(location.search).get('expected')??undefined} })");
patch(dest+"/controller.js","io({ transports: ['websocket', 'polling'] })","io('/nangman-fruit',{transports:['websocket'],reconnection:false,auth:{role:'controller',token:location.hash.slice(1),...(()=>{try{const parent=new URLSearchParams(location.search).get('parent');if(!parent)return {};const s=JSON.parse(localStorage.getItem('open-party-lab.reconnect-session:'+parent)||localStorage.getItem('open-party-lab.reconnect-session')||'null');return s?.roomCode===parent?{deviceId:localStorage.getItem('open-party-lab.device-id'),reconnectToken:s.reconnectToken}:{}}catch{return {}}})()}})");
patch(dest+"/controller.js","socket.on('connect_error', () => setNet('server unreachable', 'err'));","socket.on('connect_error', () => setNet('경기 연결 실패 · 기존 대기실에서 다시 참가하세요.', 'err'));\nsocket.on('fruit-closed',()=>setNet('경기 종료 · 기존 대기실로 돌아가세요','err'));");
patch(dest+"/controller.js","if (!streaming || !latest) return;","if (!streaming || !latest || !socket.connected || touchMode) return;");
writeFileSync(dest+"/controller.js",readFileSync(dest+"/controller.js","utf8")+"\n // P49-B: explicit touch alternative uses the same authenticated slot and the original slicing physics.\nlet touchMode=false,touchId=null,touchPoint={x:.5,y:.5},touchAt=-Infinity,touchTimer=0;\nconst touchToggle=document.createElement('button');\ntouchToggle.id='fruit-touch-toggle';touchToggle.type='button';touchToggle.textContent='터치로 과일 자르기';\ntouchToggle.style.cssText='position:fixed;top:12px;right:12px;z-index:10001;background:#254b38;color:#fff5dc;border:1px solid #f5ce81;border-radius:10px;padding:12px;font:700 15px system-ui';\nconst touchPad=document.createElement('div');touchPad.id='fruit-touch-pad';touchPad.hidden=true;\ntouchPad.style.cssText='position:fixed;inset:65px 10px 65px;z-index:10000;background:#102820;border:2px solid #f5ce81;border-radius:18px;touch-action:none;user-select:none;color:#fff5dc;overflow:hidden;display:none';\ntouchPad.innerHTML='<p style=\"padding:12px;text-align:center;pointer-events:none\">TV를 보면서 화면을 빠르게 쓸어 과일을 자르세요.</p><div id=\"fruit-touch-indicator\" style=\"position:absolute;width:24px;height:24px;background:#f5ce81;border-radius:50%;transform:translate(-50%,-50%);pointer-events:none;left:50%;top:50%\"></div>';\nconst touchStatus=document.createElement('div');touchStatus.id='fruit-touch-status';touchStatus.style.cssText='position:fixed;top:12px;left:12px;max-width:45%;z-index:10001;background:#102820;color:#fff5dc;padding:8px;border-radius:8px;font:700 13px system-ui;pointer-events:none';\ntouchStatus.textContent='연결 확인 중';\ndocument.body.append(touchToggle,touchPad,touchStatus);\nfunction touchSend(active){if(!socket.connected)return;socket.emit('orientation',{touch:{...touchPoint,active},t:performance.now()})}\nfunction touchRelease(){clearTimeout(touchTimer);touchTimer=0;if(touchId!==null){touchId=null;touchSend(false)}}\ntouchToggle.onclick=()=>{\n touchRelease();touchMode=!touchMode;touchPad.hidden=!touchMode;touchPad.style.display=touchMode?'block':'none';touchToggle.textContent=touchMode?'모션 조작으로 돌아가기':'터치로 과일 자르기';\n if(touchMode){phoneAudioUnlock();keepAwake();els.sheet.classList.remove('open')}else if(!streaming){els.gate.classList.remove('hide');els.enable.disabled=false}\n};\nfunction sampleTouch(e,force=false){\n const box=touchPad.getBoundingClientRect();touchPoint={x:Math.max(0,Math.min(1,(e.clientX-box.left)/box.width)),y:Math.max(0,Math.min(1,(e.clientY-box.top)/box.height))};\n const dot=document.getElementById('fruit-touch-indicator');dot.style.left=touchPoint.x*100+'%';dot.style.top=touchPoint.y*100+'%';\n const now=performance.now();clearTimeout(touchTimer);touchTimer=0;if(force||now-touchAt>=10){touchAt=now;touchSend(true)}else{touchTimer=setTimeout(()=>{touchTimer=0;if(touchId!==null){touchAt=performance.now();touchSend(true)}},Math.max(1,10-(now-touchAt)))}\n}\ntouchPad.addEventListener('pointerdown',e=>{if(!touchMode||touchId!==null)return;e.preventDefault();touchId=e.pointerId;try{touchPad.setPointerCapture(e.pointerId)}catch{}sampleTouch(e,true)});\ntouchPad.addEventListener('pointermove',e=>{if(e.pointerId===touchId)sampleTouch(e)});\nfor(const event of ['pointerup','pointercancel','lostpointercapture'])touchPad.addEventListener(event,e=>{if(e.pointerId===touchId)touchRelease()});\ndocument.addEventListener('visibilitychange',()=>{if(document.hidden)touchRelease()});\nsetInterval(()=>{touchStatus.textContent=!socket.connected?'연결 끊김':!gameConnected?'TV 연결 대기':touchMode?'터치 조작 연결됨':streaming&&sensorEvents>0?'모션 신호 수신 중':streaming?'센서 신호 대기 · 터치 가능':'연결 완료 · 센서 허용 또는 터치 선택'},300);\n");
patch(dest+"/controller.html",'src="/controller.js"','src="/fruit/controller.js"');
patch(dest+"/core/audio.js","basePath = '/audio'","basePath = '/fruit/audio'");
const page=dest+"/games/fruit-ninja/index.html",game=dest+"/games/fruit-ninja/game.js";
patch(page,'<title>Fruit Ninja — OpenWii</title>','<title>낭만오락실 · 과일 자르기</title>\n<meta name="referrer" content="no-referrer">');
patch(page,'<link rel="preconnect" href="https://fonts.googleapis.com" />\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n<link href="https://fonts.googleapis.com/css2?family=Permanent+Marker&display=swap" rel="stylesheet" />','');
patch(page,'<script src="/socket.io/socket.io.js"></script>',`<style>
#fruit-dock{position:fixed;z-index:20;right:24px;bottom:24px;display:grid;gap:10px;max-width:320px;padding:18px;background:#231b13f5;border:1px solid #d8a24a;border-radius:14px;cursor:auto;pointer-events:auto}
#fruit-dock[data-next-round]{right:50%;bottom:20px;transform:translateX(50%);width:min(580px,88vw);max-width:none}#fruit-dock[data-next-round] #fruit-start{min-height:64px;background:#f5ce81;color:#183527;font-size:24px}#fruit-dock[hidden]{display:none}#fruit-dock a,#fruit-dock button{cursor:pointer;color:#fff;text-decoration:none;padding:12px;border-radius:8px;background:#42613e;border:1px solid #cfa85c;font:700 16px system-ui}
#fruit-dock button:disabled{opacity:.5}#fruit-dock img{width:180px;height:180px;background:white;border-radius:8px}#fruit-dock img[hidden]{display:none}
#fruit-menu{position:fixed;left:12px;bottom:12px;z-index:30;color:#fff5dc;background:#254b38;border:1px solid #f5ce81;border-radius:9px;padding:10px 14px;font:700 15px system-ui;text-decoration:none}
#fruit-clock{position:fixed;z-index:22;top:12px;left:50%;transform:translateX(-50%);font:900 34px system-ui;color:#fff2c8;text-shadow:0 2px 8px #000;pointer-events:none}
@media(prefers-reduced-motion:reduce){#flash.on{animation:none!important;opacity:0!important}}
</style>
<div id="fruit-clock" aria-live="polite"></div>
<section id="fruit-dock"><strong>과일 자르기 · 최대 4인</strong><span id="fruit-status">경기방 연결 중…</span><img id="fruit-qr" alt="참가 QR" hidden><a id="fruit-join" hidden>참가 링크</a><small>과일을 자르면 점수, 폭탄은 피하세요. 휴대폰 모션 또는 터치로 자르며 제한 시간 내 최고점이 승리합니다. 안전거리를 유지하세요.</small><label for="fruit-duration">경기 시간</label><select id="fruit-duration" style="font:700 16px system-ui;padding:9px;border-radius:8px"><option value="30">30초 · 빠른 경기</option><option value="60" selected>60초 · 기본</option><option value="90">90초 · 긴 경기</option></select><button id="fruit-start" disabled>60초 경기 시작</button></section><a id="fruit-menu" href="/">낭만오락실로 돌아가기</a>
<script src="/socket.io/socket.io.js"></script>`);
patch(game,"from '/vendor/three/three.module.js'","from '/fruit/vendor/three/three.module.js'");
patch(game,"const MORTAL = new URLSearchParams(location.search).has('mortal');","const MORTAL = false; // a fair timed score challenge, not a shared life pool");
patch(game,"  if (!in0.pointer.live && mouse.active) in0.pointer.setFromMouse(mouse.x, mouse.y);","  // Phone-only trial: disable host mouse scoring.");
patch(game,"    const inp = inputFor(slot);\n    const dt = inp.lastSampleAt",`    const inp = inputFor(slot);
    if(sample.touch){
      inp.lastSampleAt=now;inp.pointer.setFromMouse(sample.touch.x,sample.touch.y);
      if(inp.pointer.rateDps){inp.pointer.rateDps.yaw=0;inp.pointer.rateDps.pitch=0;}
      inp.pointer.live=sample.touch.active;inp.pointer.lastSeen=now;
      if(!sample.touch.active){const player=game.players.get(slot);if(player){player.cursor.active=false;player.trail.clear()}}
      return;
    }
    const dt = inp.lastSampleAt`);

patch(game,"if (inp.pointer.live || (slot === 0 && mouse.active))","if (inp.pointer.live && link.slots[slot]?.occupied)");
patch(game,"if (game.state.phase !== 'playing') startGame();","if (game.state.phase !== 'playing') requestRound();");
patch(game,"    else if (cmd.type === 'start') beginPlay();\n    else if (cmd.type === 'button' && cmd.button === 'A') beginPlay();\n    // B returns to the menu, so the whole loop is reachable from the phone.\n    else if (cmd.type === 'button' && cmd.button === 'B') goHome(audio);","    // Start and exit are host-only in hosted mode.");
patch(game,"    syncHud();\n  },\n});","    syncHud();\n    updateFruitDock();\n  },\n});");
patch(game,"  game.update(now, dt);","  if (roundDeadline && now>=roundDeadline && game.state.phase==='playing') finishRound(false);\n  if(roundDeadline && game.state.phase==='playing') $('fruit-clock').textContent=Math.max(0,Math.ceil((roundDeadline-now)/1000))+'초';\n  game.update(now, dt);");
patch(game,"  audio.unlock();\n  const p0 = inputFor(0).pointer;","  audio.unlock();\n  const p0 = inputFor(0).pointer;");
patch(game,"    case ' ': e.preventDefault(); beginPlay(); break;","    case ' ': e.preventDefault(); beginPlay(); break;");
patch(game,"startGame();\n// Hold the first fruit until the launch splash has fully faded: its throw\n// whoosh under the loading banner read as a stray leftover menu sound.\ngame.state.nextSpawn = performance.now() + 1800;",`// Explicit host start, private QR room and bounded configurable timed challenge.
let roundDeadline=0,roundStartedAt=0,starting=false,roundSlots=[],countdown=0,interrupted=false,submitting=false,committed=false,roundComplete=false;
const bound=new URLSearchParams(location.search).has('parent'),expected=Number(new URLSearchParams(location.search).get('expected'))||4,linked=bound||new URLSearchParams(location.search).has('practiceParent');
const returnParams=new URLSearchParams(location.search),returnRoom=returnParams.get('parent')||returnParams.get('returnRoom');
if(returnRoom&&/^[A-Z0-9]{4}$/.test(returnRoom))$('fruit-menu').href='/host?room='+returnRoom+'&menu=1';
const dock=$('fruit-dock'),startButton=$('fruit-start'),status=$('fruit-status'),clock=$('fruit-clock'),durationSelect=$('fruit-duration');
function selectedDuration(){const n=Number(durationSelect.value);return [30,60,90].includes(n)?n:60}
function updateFruitDock(){
 startButton.disabled=!link.socket.connected||!link.controllers||(linked&&link.controllers!==expected)||starting||submitting||committed||game.state.phase==='playing';
 durationSelect.disabled=starting||game.state.phase==='playing';
 startButton.textContent=roundComplete&&!bound?'다음 라운드 시작 · '+selectedDuration()+'초':selectedDuration()+'초 경기 시작';
 dock.toggleAttribute('data-next-round',roundComplete&&!bound);
 status.textContent=committed?'종합 순위 반영 완료':submitting?'결과 확인 중…':link.socket.connected?(linked?'기존 휴대폰에서 경기 참가하기 · ':'QR로 참가 · ')+'참가 '+link.controllers+' / '+expected+'명':'경기방 연결 끊김 · 기존 게임 메뉴에서 다시 열어 주세요.';
}
function finishRound(aborted){
 clearInterval(countdown);countdown=0;starting=false;roundDeadline=0;roundStartedAt=0;delete clock.dataset.deadlineMs;delete clock.dataset.startedAtMs;delete clock.dataset.durationMs;interrupted=aborted;roundComplete=!aborted;
 if(game.state.phase==='playing')game.end(performance.now());
 const rows=roundSlots.map(slot=>({slot,score:game.getPlayer(slot).score})).sort((a,b)=>b.score-a.score);
 const winners=rows.filter(p=>p.score===rows[0]?.score).map(p=>'P'+(p.slot+1));
 showOverlay('<h1>'+ (aborted?'경기 중단':winners.length?'🏆 '+(winners.length>1?'공동 승리 · ':'승자 · ')+winners.join(' · '):'경기 종료') +'</h1><div id="final">'+rows.map((p,i)=>'<div>'+ (i+1)+'. P'+(p.slot+1)+' <b>'+p.score+'</b></div>').join('')+'</div><p id="fruit-result-note">'+(bound?(aborted?'중단 · 재경기 필요':'결과 확인 중…'):'시험 경기 · 종합 순위에 자동 반영하지 않습니다.')+'</p>');
 clock.textContent=aborted?'중단':'FINISH';dock.hidden=false;
 if(bound&&!aborted&&link.socket.connected){submitting=true;link.socket.timeout(3000).emit('fruit-result',rows,(err,ok)=>{submitting=false;committed=!err&&ok===true;const note=$('fruit-result-note');if(note)note.textContent=committed?'종합 순위 반영 완료':'자동 반영 안 됨 · 동점/연결 상태 확인 후 재경기 또는 수동 확정';if(committed)$('fruit-menu').textContent='다음 조 경기 준비 ▶';else link.socket.emit('round-lock',false,()=>{});updateFruitDock()})}
 else if(link.socket.connected)link.socket.emit('round-lock',false,()=>{});
 updateFruitDock();
}
function requestRound(){
 if(starting||submitting||committed||game.state.phase==='playing'||!link.socket.connected||!link.controllers)return;
 const duration=selectedDuration();
 starting=true;startButton.disabled=true;durationSelect.disabled=true;audio.unlock();
 link.socket.timeout(3000).emit('fruit-start',duration,(err,ok)=>{
  if(err||!ok||!starting){starting=false;updateFruitDock();return}
  roundSlots=link.slots.filter(s=>s.occupied).map(s=>s.slot);
  dock.hidden=true;hideOverlay();let n=3;clock.textContent='3';
  countdown=setInterval(()=>{n--;clock.textContent=n>0?String(n):'GO!';if(n===0){clearInterval(countdown);countdown=0;starting=false;interrupted=false;roundComplete=false;for(const inp of inputs.values())inp.pointer.live=false;startGame();roundStartedAt=performance.now();roundDeadline=roundStartedAt+duration*1000;clock.dataset.startedAtMs=String(roundStartedAt);clock.dataset.deadlineMs=String(roundDeadline);clock.dataset.durationMs=String(duration*1000);clock.textContent=duration+'초'}},1000);
 });
}
link.socket.on('pairing',p=>{const join=$('fruit-join');join.href=p.url;join.textContent=linked?'기존 참가자용 연결 확인':'참가 링크 열기';join.hidden=linked;if(p.qr&&!linked){$('fruit-qr').src=p.qr;$('fruit-qr').hidden=false}updateFruitDock()});
link.socket.on('connect_error',()=>{status.textContent='관리자 로그인 후 과일 자르기 페이지를 다시 열어 주세요.'});
link.socket.on('disconnect',()=>{if(starting||game.state.phase==='playing')finishRound(true);updateFruitDock()});
link.socket.on('round-interrupted',()=>finishRound(true));
startButton.addEventListener('click',requestRound);
durationSelect.addEventListener('change',updateFruitDock);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(starting||game.state.phase==='playing'))finishRound(true)});
updateFruitDock();
showOverlay('<h1>과일 자르기</h1><p>'+(linked?'기존 휴대폰에서 참가 버튼을 누르세요.':'QR로 최대 4명 입장')+' · 휴대폰을 가볍게 움직이거나 터치로 쓸어 과일을 자르세요. 폭탄은 피하세요. 제한 시간 내 최고점이 승리합니다.</p>');`);
// Replace the full-screen white bomb flash with a short bounded warm accent.
patch(page,'@keyframes white-out { 0% { opacity: 1; } 100% { opacity: 0; } }','@keyframes white-out { 0% { opacity: .16; } 100% { opacity: 0; } }');
console.log("P41 original fruit game staged; private scoped relay and host timed trial");

// P46-C: bounded score-event callouts, original fruit physics and sounds unchanged.
patch(game,"function handleEvent(e) {",`let fruitAccentTimer=0,fruitAccentAt=-Infinity;
const fruitAccent=document.createElement('div');fruitAccent.id='fruit-accent';fruitAccent.hidden=true;fruitAccent.setAttribute('aria-hidden','true');fruitAccent.style.cssText="position:fixed;left:50%;top:22%;transform:translateX(-50%);max-width:85vw;box-sizing:border-box;text-align:center;z-index:9000;pointer-events:none;padding:12px 28px;border:2px solid #f5ce81;border-radius:12px;background:#101b28e8;color:#ffe3a1;font:900 clamp(22px,4vw,56px)/1.2 system-ui;text-shadow:0 2px 4px #000;box-shadow:0 6px 24px #0006;overflow-wrap:anywhere;top:24%;z-index:18";document.body.append(fruitAccent);
function clearFruitAccent(){clearTimeout(fruitAccentTimer);fruitAccent.hidden=true;fruitAccentAt=-Infinity}
function showFruitAccent(label){if(document.hidden||game.state.phase!=='playing'||performance.now()-fruitAccentAt<500)return;fruitAccentAt=performance.now();fruitAccent.textContent=label;fruitAccent.hidden=false;clearTimeout(fruitAccentTimer);fruitAccentTimer=setTimeout(()=>fruitAccent.hidden=true,750)}
function handleEvent(e) {`);
patch(game,"    if (e.critical) {","    if(e.critical||e.combo>=3)showFruitAccent('P'+(e.slot+1)+' · '+(e.critical?'정확한 절단!':'COMBO ×'+e.combo));\n    if (e.critical) {");
patch(game,"    bombFlash();","    bombFlash();\n    showFruitAccent('폭탄 · 감점');");
patch(game,"function finishRound(aborted){","function finishRound(aborted){\n clearFruitAccent();");
patch(game," const duration=selectedDuration();"," clearFruitAccent();\n const duration=selectedDuration();");

patch(dest+"/controller.html",'</body>',`<script type="module">const parent=new URLSearchParams(location.search).get("parent");if(parent&&/^[A-Z0-9]{4}$/.test(parent)){const a=document.createElement("a");a.id="na-return-lobby";a.href="/controller/#join?room="+parent+"&lang=en";a.textContent="기존 대기실로 돌아가기";a.style.cssText="position:fixed;bottom:10px;left:10px;z-index:10000;padding:12px 15px;border-radius:10px;background:#254b38;color:#fff5dc;border:1px solid #f5ce81;font:700 14px system-ui;text-decoration:none";document.body.append(a)}</script></body>`);

// P52-A: restore each original renderer at a new match; preserve game physics and assets.
patch(game,"const particleGeo = new THREE.SphereGeometry(1, 6, 5);","const particleGeo = new THREE.SphereGeometry(1, 6, 5);\n// Immutable geometry and bomb materials are shared across all rounds.\nconst bombBodyMat = new THREE.MeshStandardMaterial({color:0x15151c,roughness:0.25,metalness:0.55});\nconst bombFuseGeo = new THREE.CylinderGeometry(0.05,0.07,0.34,6);\nconst bombSparkGeo = new THREE.SphereGeometry(0.09,8,6);\nconst bombSparkMat = new THREE.MeshBasicMaterial({color:0xffe08a});\nconst cutFaceGeo = new THREE.CircleGeometry(1,28);\nconst splatGeo = new THREE.PlaneGeometry(1,1);");
patch(game,"new THREE.Mesh(sphereGeo, new THREE.MeshStandardMaterial({\n      color: 0x15151c, roughness: 0.25, metalness: 0.55,\n    }))","new THREE.Mesh(sphereGeo, bombBodyMat)");
patch(game,"new THREE.CylinderGeometry(0.05, 0.07, 0.34, 6),","bombFuseGeo,");
patch(game,"new THREE.SphereGeometry(0.09, 8, 6),\n      new THREE.MeshBasicMaterial({ color: 0xffe08a }),","bombSparkGeo,\n      bombSparkMat,");
patch(game,"new THREE.CircleGeometry(1, 28), fleshMat(h.kind.name)","cutFaceGeo, fleshMat(h.kind.name)");
patch(game,"new THREE.PlaneGeometry(1, 1),\n    new THREE.MeshBasicMaterial({","splatGeo,\n    new THREE.MeshBasicMaterial({");
patch(game,"function startGame() {\n  hideOverlay();\n  game.start(performance.now());\n  syncHud();\n}","function restoreRoundGraphics() {\n  const ratio=Math.min(window.devicePixelRatio||1,2);\n  if(renderer.getPixelRatio()!==ratio)renderer.setPixelRatio(ratio);\n  resize();\n  // Only round-owned, untextured particle materials are released by pruneMeshes.\n  // Shared fruit/garnish/bomb geometries and texture materials remain available.\n  pruneMeshes();\n  for(const {m} of splats.splice(0)){scene.remove(m);m.material.dispose()}\n  for(const p of game.players.values()){p.cursor.active=false;p.trail.clear()}\n  for(const v of visuals.values()){for(const ribbon of v.ribbons){ribbon.visible=false;ribbon.geometry.setDrawRange(0,0)}v.tip.visible=false;v.tipGlow.visible=false}\n  canvas.dataset.naGraphicsGame='fruit';\n  canvas.dataset.naGraphicsReset=String(Number(canvas.dataset.naGraphicsReset||0)+1);\n  canvas.dataset.naRenderScale=String(renderer.getPixelRatio());\n}\nfunction startGame() {\n  hideOverlay();\n  game.start(performance.now());\n  restoreRoundGraphics();\n  syncHud();\n}");
