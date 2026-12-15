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
patch(app,'  installFruitRelay(io.of("/nangman-fruit") as unknown as Namespace,environment.publicControllerOrigin);','  installFruitRelay(io.of("/nangman-fruit") as unknown as Namespace,environment.publicControllerOrigin);\n  installDerbyRelay(httpServer,environment.publicControllerOrigin);');
const http="apps/server/src/network/http/createHttpServer.ts";
patch(http,'import { adminLogin, handleTournament }','import { isAdmin as derbyAdmin, adminLogin, handleTournament }');
patch(http,'    if (url.pathname === "/health") {','    if(url.pathname==="/derby/api/info"){response.writeHead(200,{"content-type":"application/json","cache-control":"no-store"});response.end(JSON.stringify({cloud:false}));return}\n    if(url.pathname==="/derby/index.html"&&!derbyAdmin(request.headers.cookie)){response.writeHead(302,{location:"/nangman-admin"});response.end();return}\n    if (url.pathname === "/health") {');
patch(http,'  ".woff2": "font/woff2"','  ".woff2": "font/woff2",\n  ".wasm": "application/wasm",\n  ".mp4": "video/mp4"');
const h=readFileSync(http,"utf8");writeFileSync(http,h.replaceAll('pathname.startsWith("/fruit/")','(pathname.startsWith("/fruit/")||pathname.startsWith("/derby/"))'));
patch("apps/host/src/shell/hostShell.ts",'과일 자르기 · 4인 모션 시험</a></div>','과일 자르기 · 4인 모션 시험</a><a href="/derby/index.html" target="_blank" rel="noopener noreferrer" style="color:inherit;text-decoration:underline;padding:8px">홈런 더비 · 4인 모션 시험</a></div>');
console.log("P42 pinned original Kaleydo baseball trial prepared");
