import {readFileSync,writeFileSync,copyFileSync} from "node:fs";
const root="/opt/shadow-box/";
function patch(file,a,b){const s=readFileSync(file,"utf8");if(s.split(a).length!==2)throw Error("Boxing anchor "+file+" "+a.slice(0,80));writeFileSync(file,s.replace(a,b))}
patch(root+"vite.config.ts","  root: 'client',","  base: '/boxing/',\n  root: 'client',");
patch(root+"client/index.html",'<script type="module" src="/src/main.ts"></script>','<script src="/socket.io/socket.io.js"></script><script type="module" src="/src/arcadeHost.ts"></script>');
patch(root+"client/index.html","<title>Keyboard Warrior</title>",'<meta name="referrer" content="no-referrer"><title>낭만오락실 · 3D 복싱</title>');
copyFileSync("/tmp/nangman/boxingHost.ts",root+"client/src/arcadeHost.ts");
copyFileSync("/tmp/nangman/boxingController.html",root+"client/public/controller.html");
// Original KeyInput remains the sole source of punches, cooldowns and synthetic poses.
patch(root+"client/src/tracking/input.ts","  private throw(type: PunchType, target: 'head' | 'body'): void {",`  remoteKey(code:string,down:boolean):void {
    if(!down){this.held.delete(code);return}
    if(this.held.has(code))return;
    this.held.add(code);
    const type=PUNCH_KEYS[code];if(type)this.throw(type,'head');
  }
  releaseRemote():void { this.held.clear();this.queued=[];this.punches={left:null,right:null}; }
  private throw(type: PunchType, target: 'head' | 'body'): void {`);
patch(root+"client/src/practice/bot.ts","  private tick(): void {\n    const now = performance.now();\n    this.match.tick(now);",`  abortTrial():void { this.match.forfeit(0);this.flush(); }
  private tick(): void {
    const now = performance.now();
    this.match.tick(now);`);
copyFileSync("/tmp/nangman/boxingRelay.ts","apps/server/src/network/socket/boxingRelay.ts");
const app="apps/server/src/app.ts";
patch(app,'import {installDerbyRelay} from "./network/socket/derbyRelay.js";','import {installDerbyRelay} from "./network/socket/derbyRelay.js";\nimport {installBoxingRelay} from "./network/socket/boxingRelay.js";');
patch(app,'  installDerbyRelay(httpServer,environment.publicControllerOrigin);','  installDerbyRelay(httpServer,environment.publicControllerOrigin);\n  installBoxingRelay(io.of("/nangman-boxing") as unknown as Namespace,environment.publicControllerOrigin);');
const http="apps/server/src/network/http/createHttpServer.ts";
const s=readFileSync(http,"utf8");writeFileSync(http,s.replaceAll('pathname.startsWith("/derby/")','(pathname.startsWith("/derby/")||pathname.startsWith("/boxing/"))'));
patch(http,'    if (url.pathname === "/health") {','    if(url.pathname==="/boxing/index.html"&&!derbyAdmin(request.headers.cookie)){response.writeHead(302,{location:"/nangman-admin"});response.end();return}\n    if (url.pathname === "/health") {');
// Direct experimental URL only; no changes to the main arcade catalog.
