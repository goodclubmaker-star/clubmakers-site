// Nangman Arcade additions; upstream Apache-2.0 notices remain in the image.
import { createHmac, timingSafeEqual, randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { RoomRecord } from "../../rooms/roomStore.js";
const secret = process.env.NANGMAN_ADMIN_SECRET ?? "";
const enabled = secret.length >= 32;
const cookieName = "nangman_admin";
const signature = (s: string) => createHmac("sha256", secret).update(s).digest("hex");
function same(a: string, b: string) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x,y);
}
function legacyAdmin(cookie: string | undefined): boolean {
  if (!enabled) return false;
  const value = (cookie ?? "").split(";").map(x => x.trim()).find(x => x.startsWith(cookieName+"="))?.slice(cookieName.length+1) ?? "";
  const [expiry, sig, extra] = value.split(".");
  return !extra && !!sig && /^\d+$/.test(expiry) && Number(expiry) > Date.now() && same(sig, signature(expiry));
}
const browserOrigin = new URL(process.env.PUBLIC_CONTROLLER_ORIGIN ?? "http://127.0.0.1:3000/controller").origin;
export function allowBrowserOrigin(origin: string | undefined): boolean {
  return origin === undefined || origin === browserOrigin;
}
// Bounded, per-process source buckets, deliberately not trusting X-Forwarded-For.
// A shared NAT/reverse proxy gets a generous group allowance; no cross-instance guarantee.
const admissions = new Map<string,{tokens:number, at:number}>();
let total = 240, totalAt = Date.now();
export function allowAdmission(address: string): boolean {
  const t=Date.now();
  total=Math.min(240,total+Math.max(0,t-totalAt)*0.004); totalAt=t;
  if(total<1) return false;
  for(const [key,b] of admissions) if(t-b.at>600_000) admissions.delete(key);
  let bucket=admissions.get(address);
  if(!bucket) {
    if(admissions.size>=2048) return false;
    bucket={tokens:120,at:t}; admissions.set(address,bucket);
  }
  bucket.tokens=Math.min(120,bucket.tokens+Math.max(0,t-bucket.at)*0.002);bucket.at=t;
  if(bucket.tokens<1) return false;
  bucket.tokens--;total--;return true;
}
const owners = new Map<string,Set<string>>();
function session(cookie:string|undefined){
  if(!enabled)return "";
  const raw=cookie?.split(";").map(x=>x.trim()).find(x=>x.startsWith("na_host="))?.slice(8)??"";
  const [id,exp,sig]=raw.split(".");
  return id && Number(exp)>Date.now() && sig && same(sig,signature("host:"+id+"."+exp)) ? id : "";
}
export function isAdmin(cookie:string|undefined){
  return legacyAdmin(cookie)||!!session(cookie);
}
export function canHost(cookie:string|undefined,code:unknown){
  return legacyAdmin(cookie)|| (typeof code==="string" && !!owners.get(code)?.has(session(cookie)));
}
export function ownsParents(cookie:string|undefined,auth:Record<string,unknown>){
  const heat=auth.heat as {parent?:unknown}|undefined;
  return isAdmin(cookie)&&(!heat||canHost(cookie,heat.parent))&&(!auth.practiceParent||canHost(cookie,auth.practiceParent));
}
export function claimRoom(cookie:string|undefined,code:string){
  const id=session(cookie);
  invites.delete(code);
  owners.set(code,new Set(id?[id]:[]));
}
export function startHost(req:IncomingMessage,res:ServerResponse){
  if(!enabled||!allowBrowserOrigin(req.headers.origin))return "";
  const old=session(req.headers.cookie);
  if(old)return old;
  const id=randomUUID(),value=id+"."+(Date.now()+86400000);
  res.setHeader("cache-control","no-store");
  res.setHeader("set-cookie","na_host="+value+"."+signature("host:"+value)+"; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400"+(browserOrigin.startsWith("https:")?"; Secure":""));
  return id;
}
const invites=new Map<string,{key:string,until:number}>();
export async function adminLogin(req:IncomingMessage,res:ServerResponse){
  res.setHeader("cache-control","no-store");
  res.setHeader("referrer-policy","no-referrer");
  const deny=()=>{res.writeHead(403,{"content-type":"text/plain; charset=utf-8"});res.end("진행자 화면에서 휴대폰 접속 링크를 다시 열어 주세요.")};
  if(!enabled||!allowBrowserOrigin(req.headers.origin))return deny();
  const params=new URL(req.url??"/",browserOrigin).searchParams;
  const code=params.get("room")??"";
  if(req.method==="POST"){
    if(req.headers.origin!==browserOrigin||!allowAdmission(req.socket.remoteAddress??"local"))return deny();
    let body="";
    for await(const chunk of req){body+=String(chunk);if(body.length>2048)return deny()}
    if(!same(new URLSearchParams(body).get("secret")??"",secret))return deny();
    const expiry=String(Date.now()+28800000);
    res.setHeader("set-cookie",cookieName+"="+expiry+"."+signature(expiry)+"; HttpOnly; SameSite=Strict; Path=/; Max-Age=28800"+(browserOrigin.startsWith("https:")?"; Secure":""));
  }else if(req.method==="GET"){
    const id=startHost(req,res);
    if(code){
      if(!/^[A-Z0-9]{4}$/.test(code))return deny();
      if(params.has("invite")){
        if(!canHost(req.headers.cookie,code))return deny();
        const key=randomUUID();
        invites.set(code,{key,until:Date.now()+600000});
        res.writeHead(200,{"content-type":"application/json"});
        res.end(JSON.stringify({url:"/nangman-admin?room="+code+"&key="+key}));return;
      }
      if(!canHost(req.headers.cookie,code)){
        const ticket=invites.get(code);
        if(!id||!ticket||ticket.until<Date.now()||ticket.key!==params.get("key"))return deny();
        invites.delete(code);
        owners.get(code)?.add(id);
      }
    }
  }else return deny();
  res.writeHead(303,{location:/^[A-Z0-9]{4}$/.test(code)?"/host?room="+code+"&remote=1":"/"});res.end();
}

// Independent tournament organizer. External games retain their original engine.
// Only authenticated administrators can read or commit results.
type Entrant={id:string;name:string};
type Match={id:string;players:Entrant[];winner:string|null;bye:boolean;ranking:string[]};
type Stage={number:number;matches:Match[]};
type Tournament={instance:string;revision:number;size:2|3|4;game:string;stages:Stage[];champion:Entrant|null;standings:{player:Entrant;rank:number;stage:number;place:number}[];updatedAt:number};
const tournaments=new Map<string,Tournament>();
const agendaGames=["움직이는 표적 맞히기","지형 파괴 대전","과일 자르기","3D 홈런 더비","3D 복싱","3D 에어하키","3D 드리프트 레이서"] as const;
type Agenda={revision:number;players:Entrant[];games:string[];updatedAt:number;completed?:string[];activeInstance?:string;medalResults?:ResultRecord[]};
const agendas=new Map<string,Agenda>();
function pruneAgendas(now:number){for(const [code,a] of agendas)if(now-a.updatedAt>12*60*60*1000)agendas.delete(code)}
function saveAgenda(code:string,input:Record<string,unknown>){
 const old=agendas.get(code);
 if(input.agendaRevision!==(old?.revision??0))return {status:409,error:"다른 진행자가 일정을 수정했습니다."};
 if(old?.activeInstance||old?.completed?.length)return {status:409,error:"이미 시작한 행사의 명단과 순서는 변경할 수 없습니다."};
 const players=input.players,games=input.games;
 if(!Array.isArray(players)||players.length<2||players.length>15||!Array.isArray(games)||games.length<1||games.length>agendaGames.length||new Set(games).size!==games.length||!games.every(g=>agendaGames.some(x=>x===g)))return {status:400,error:"참가 인원(2~15명)과 경기 목록을 확인하세요."};
 const roster:Entrant[]=[];
 for(const p of players){if(!p||typeof p.id!=="string"||!p.id||p.id.length>128||typeof p.name!=="string"||!p.name.trim()||p.name.length>32||roster.some(x=>x.id===p.id))return {status:400,error:"참가자 명단을 확인하세요."};roster.push({id:p.id,name:p.name.trim()})}
 if(!old&&agendas.size>=100)return {status:503,error:"일정 저장 한도 초과"};
 const agenda:Agenda={revision:(old?.revision??0)+1,players:roster,games:[...games],updatedAt:Date.now(),completed:[],medalResults:[]};
 agendas.set(code,agenda);return {status:200,agenda};
}
function makeStage(players:Entrant[],size:2|3|4,number:number):Stage {
  const groups=Math.ceil(players.length/size),base=Math.floor(players.length/groups),extra=players.length%groups;
  let cursor=0;
  const matches=Array.from({length:groups},(_,i)=>{
    const members=players.slice(cursor,cursor+=base+(i<extra?1:0));
    return {id:number+"-"+(i+1),players:members,winner:members.length===1?members[0].id:null,bye:members.length===1,ranking:members.length===1?[members[0].id]:[]};
  });
  return {number,matches};
}
function pruneTournaments(now:number) {
  for(const [code,t] of tournaments)if(now-t.updatedAt>12*60*60*1000)tournaments.delete(code);
}
// P45-C: one coherent, admin-only TV projection. No controller credentials.
export function buildEventDisplay(code:string){
 const agenda=agendas.get(code),t=tournaments.get(code),completed=agenda?.completed??[];
 const active=!!agenda?.activeInstance&&t?.instance===agenda.activeInstance&&!t.champion;
 const stage=active?t!.stages.at(-1):undefined;
 const pending=stage?.matches.filter(m=>!m.winner)??[];
 const names=(m:Match|undefined)=>m?{id:m.id,names:m.players.map(p=>p.name),position:stage!.matches.indexOf(m)+1}:null;
 return {roomCode:code,planned:agenda?.games.length??0,completed:completed.length,roster:agenda?.players.length??0,
 game:active?t!.game:null,nextGame:agenda?.games[completed.length+(active?1:0)]??null,
 stage:stage?.number??null,groups:stage?.matches.length??0,match:names(pending[0]),next:names(pending[1]),
 key:active?t!.instance+":"+t!.revision+":"+(pending[0]?.id??""):"",finished:!!agenda&&completed.length===agenda.games.length,
 missing:!!agenda?.activeInstance&&!active,champion:t?.champion?.name??null,medals:buildAgendaMedals(code),finalReady:!!buildAgendaFinal(code)};
}
function tournamentJson(res:ServerResponse,status:number,value:unknown){
  res.writeHead(status,{"content-type":"application/json; charset=utf-8","cache-control":"no-store","x-content-type-options":"nosniff"});
  res.end(JSON.stringify(value));
}
export async function handleTournament(req:IncomingMessage,res:ServerResponse,code:string):Promise<void>{
  const fail=(status:number,error:string)=>tournamentJson(res,status,{error});
  if(new URL(req.url??"/",browserOrigin).searchParams.get("handoff")==="1"){await handleExternalInvitation(req,res,code);return}
  if(!canHost(req.headers.cookie,code)||!allowBrowserOrigin(req.headers.origin)){fail(403,"관리자 로그인이 필요합니다.");return}
  if(!/^[A-Z0-9]{4}$/.test(code)){fail(400,"게임방 코드를 확인하세요.");return}
  pruneTournaments(Date.now());pruneAgendas(Date.now());
  if(req.method==="GET"){
    if(new URL(req.url??"/",browserOrigin).searchParams.get("final")==="1"){const final=buildAgendaFinal(code);if(!final){fail(409,"모든 행사 종목의 확정 결과가 필요합니다.");return}tournamentJson(res,200,{final});return}
    if(new URL(req.url??"/",browserOrigin).searchParams.get("display")==="1"){tournamentJson(res,200,{display:buildEventDisplay(code)});return}
    if(new URL(req.url??"/",browserOrigin).searchParams.get("agenda")==="1"){tournamentJson(res,200,{agenda:agendas.get(code)??null});return}
    if(new URL(req.url??"/",browserOrigin).searchParams.get("results")==="1"){tournamentJson(res,200,{results:buildEventResults(code)});return}
    tournamentJson(res,200,{tournament:tournaments.get(code)??null});return
  }
  if(req.method!=="POST"){fail(405,"허용되지 않는 요청");return}
  if(!req.headers.origin||!String(req.headers["content-type"]).startsWith("application/json")){fail(403,"동일 출처 JSON 요청만 허용합니다.");return}
  let body="";
  for await(const chunk of req){body+=String(chunk);if(Buffer.byteLength(body)>12000){fail(413,"요청이 너무 큽니다.");return}}
  let input:Record<string,unknown>;
  try{const value:unknown=JSON.parse(body);if(!value||typeof value!=="object"||Array.isArray(value))throw Error();input=value as Record<string,unknown>}catch{fail(400,"요청 형식을 확인하세요.");return}
  if(input.action==="agenda-save"){const result=saveAgenda(code,input);tournamentJson(res,result.status,result);return}
  const current=tournaments.get(code);
  if(input.revision!==(current?.revision??0)){fail(409,"다른 관리자가 변경했습니다. 화면을 새로 고쳐 주세요.");return}
  if(input.action==="agenda-start"){
    const agenda=agendas.get(code);
    if(!agenda||input.agendaRevision!==agenda.revision||agenda.activeInstance||current&&!current.champion){fail(409,"현재 행사 또는 경기 상태를 확인하세요.");return}
    const game=agenda.games[agenda.completed?.length??0];
    if(!game){fail(400,"모든 예정 경기가 끝났습니다.");return}
    if(!current&&tournaments.size>=100){fail(503,"토너먼트 수용량 초과");return}
    const size:2|4=game==="3D 복싱"||game==="3D 에어하키"?2:4;
    const players=agenda.players.map(p=>({...p}));
    for(let i=players.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[players[i],players[j]]=[players[j],players[i]]}
    const t:Tournament={instance:randomUUID(),revision:(current?.revision??0)+1,size,game,stages:[makeStage(players,size,1)],champion:null,standings:[],updatedAt:Date.now()};
    agenda.activeInstance=t.instance;agenda.revision++;agenda.updatedAt=Date.now();tournaments.set(code,t);
    tournamentJson(res,200,{tournament:t,agenda});return;
  }
  if(input.action==="create"){
    if(agendas.get(code)?.activeInstance){fail(409,"행사 경기를 먼저 완료하세요.");return}
    if(current&&!current.champion){fail(409,"진행 중인 토너먼트를 먼저 종료하세요.");return}
    const size=input.size,game=input.game,raw=input.players;
    if((size!==2&&size!==3&&size!==4)||typeof game!=="string"||!game.trim()||game.length>80||!Array.isArray(raw)||raw.length<2||raw.length>15){fail(400,"게임명, 인원, 조 크기를 확인하세요.");return}
    if(game.trim()==="3D 에어하키"&&size!==2){fail(400,"에어하키는 2인 경기입니다.");return}
    if(game.trim()==="3D 복싱"&&size!==2){fail(400,"복싱 토너먼트는 2인 대전입니다.");return}
    const players:Entrant[]=[];
    for(const p of raw){
      if(!p||typeof p.id!=="string"||!p.id||p.id.length>128||typeof p.name!=="string"||!p.name.trim()||p.name.length>32||players.some(x=>x.id===p.id)){fail(400,"참가자 정보가 잘못되었습니다.");return}
      players.push({id:p.id,name:p.name.trim()});
    }
    if(!current&&tournaments.size>=100){fail(503,"토너먼트 수용량 초과");return}
    // Preserve explicit admin-approved roster, shuffle once on server.
    for(let i=players.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[players[i],players[j]]=[players[j],players[i]]}
    const t:Tournament={instance:randomUUID(),revision:(current?.revision??0)+1,size,game:game.trim(),stages:[makeStage(players,size,1)],champion:null,standings:[],updatedAt:Date.now()};
    tournaments.set(code,t);tournamentJson(res,200,{tournament:t});return;
  }
  if(!current){fail(404,"토너먼트가 없습니다.");return}
  if(input.action==="reset"){const agenda=agendas.get(code);if(agenda?.activeInstance===current.instance){delete agenda.activeInstance;agenda.revision++;agenda.updatedAt=Date.now()}tournaments.delete(code);tournamentJson(res,200,{tournament:null,agenda:agenda??null});return}
  if((input.action!=="winner"&&input.action!=="ranking")||current.champion){fail(400,"진행할 경기가 없습니다.");return}
  const stage=current.stages[current.stages.length-1];
  const match=stage.matches.find(m=>m.winner===null);
  if(!match||input.match!==match.id){fail(400,"현재 경기를 확인하세요.");return}
  // A 1v1 winner implies the other player's place. Larger heats require all places.
  const ranking=input.action==="ranking"?input.ranking:match.players.length===2&&typeof input.winner==="string"?[input.winner,...match.players.filter(p=>p.id!==input.winner).map(p=>p.id)]:null;
  if(!Array.isArray(ranking)||ranking.length!==match.players.length||new Set(ranking).size!==ranking.length||!ranking.every(id=>typeof id==="string"&&match.players.some(p=>p.id===id))){fail(400,"현재 조의 모든 참가자 순위를 중복 없이 입력하세요.");return}
  applyRanking(current,stage,match,ranking);tournamentJson(res,200,{tournament:current});
}

// P18: server-side binding to the exact tournament and match, never a name match.
function applyRanking(current:Tournament,stage:Stage,match:Match,ranking:string[]){
  match.ranking=[...ranking];match.winner=ranking[0];
  if(stage.matches.every(m=>m.winner!==null)){
    const winners=stage.matches.map(m=>m.players.find(p=>p.id===m.winner)!);
    if(winners.length===1){
      current.champion=winners[0];
      // Finalists are directly ranked. Earlier eliminations share placement
      // only when eliminated at the same stage with the same heat place.
      // No invented tie-break between different heats.
      const standings: Tournament["standings"]=[];
      for(const st of [...current.stages].reverse()){
        const buckets=new Map<number,Entrant[]>();
        for(const m of st.matches)for(const [i,id] of m.ranking.entries()){
          if(st!==stage&&i===0)continue;
          const player=m.players.find(p=>p.id===id)!;
          const list=buckets.get(i+1)??[];list.push(player);buckets.set(i+1,list);
        }
        for(const [place,players] of [...buckets].sort((a,b)=>a[0]-b[0])){
          const rank=standings.length+1;
          for(const player of players)standings.push({player,rank,stage:st.number,place});
        }
      }
      current.standings=standings;
    }else current.stages.push(makeStage(winners,current.size,stage.number+1));
  }
  current.revision++;current.updatedAt=Date.now();
  for(const [code,t] of tournaments)if(t===current){
    const agenda=agendas.get(code);
    if(agenda?.activeInstance===current.instance){agenda.updatedAt=Date.now();if(current.champion){agenda.completed=[...(agenda.completed??[]),current.game];agenda.medalResults=[...(agenda.medalResults??[]),tournamentRecord(current)];delete agenda.activeInstance;agenda.revision++}}
    if(current.champion)archiveTournament(code,current);
    break;
  }
}
export type NativeHeatGame="air-hockey"|"drift-racer"|"flatterfluff"|"chaos-kommando";
const nativeHeatNames:Record<NativeHeatGame,string>={"air-hockey":"3D 에어하키","drift-racer":"3D 드리프트 레이서",flatterfluff:"움직이는 표적 맞히기","chaos-kommando":"지형 파괴 대전"};
export type NativeHeat={tournament:Tournament;stage:Stage;match:Match;revision:number;game:NativeHeatGame};
export function getNativeHeat(code:string,revision:number,matchId:string,game:NativeHeatGame,instance:string):NativeHeat|undefined{
 const tournament=tournaments.get(code),stage=tournament?.stages.at(-1),match=stage?.matches.find(m=>m.winner===null);
 if(!tournament||!stage||!match||tournament.champion||tournament.instance!==instance||tournament.revision!==revision||match.id!==matchId)return;
 if(tournament.game!==nativeHeatNames[game]||match.players.length<2||match.players.length>(game==="air-hockey"?2:4))return;
 return {tournament,stage,match,revision,game};
}
export function nativeHeatCurrent(code:string,heat:NativeHeat){return tournaments.get(code)===heat.tournament&&heat.tournament.revision===heat.revision&&!heat.match.winner}
export function commitNativeHeat(code:string,heat:NativeHeat,ranking:string[]):boolean{
 if(!nativeHeatCurrent(code,heat)||ranking.length!==heat.match.players.length||new Set(ranking).size!==ranking.length||!ranking.every(id=>heat.match.players.some(p=>p.id===id)))return false;
 applyRanking(heat.tournament,heat.stage,heat.match,ranking);return true;
}

// P44-D2: exact current heat and existing private reconnect credentials.
export type ExternalGame="fruit"|"derby"|"boxing";
const externalNames:Record<ExternalGame,string>={fruit:"과일 자르기",derby:"3D 홈런 더비",boxing:"3D 복싱"};
export type ExternalHeat={parent:RoomRecord;tournament:Tournament;stage:Stage;match:Match;revision:number;game:ExternalGame};
export function prepareExternalHeat(parent:RoomRecord|undefined,request:unknown,game:ExternalGame):ExternalHeat|undefined{
 if(!parent||!request||typeof request!=="object")return;
 const p=request as Record<string,unknown>,tournament=tournaments.get(parent.code),stage=tournament?.stages.at(-1),match=stage?.matches.find(m=>!m.winner);
 if(!tournament||!stage||!match||tournament.champion||p.parent!==parent.code||p.instance!==tournament.instance||p.match!==match.id||p.revision!==String(tournament.revision)||tournament.game!==externalNames[game]||match.players.length<2||match.players.length>(game==="boxing"?2:4))return;
 if(match.players.some(p=>{const member=parent.players.get(p.id);return !member||!member.reconnectToken||!member.deviceId}))return;
 return {parent,tournament,stage,match,revision:tournament.revision,game};
}
export function externalHeatCurrent(h:ExternalHeat){return tournaments.get(h.parent.code)===h.tournament&&h.tournament.revision===h.revision&&!h.match.winner}
export function externalPlayerSlot(h:ExternalHeat,device:unknown,token:unknown):number{
 if(!externalHeatCurrent(h)||typeof device!=="string"||typeof token!=="string"||!token||token.length>512)return -1;
 return h.match.players.findIndex(p=>{const member=h.parent.players.get(p.id);return !!member&&member.deviceId===device&&same(member.reconnectToken,token)});
}
export function commitExternalHeat(h:ExternalHeat,ranking:number[]):boolean{
 if(!externalHeatCurrent(h)||ranking.length!==h.match.players.length||new Set(ranking).size!==ranking.length||!ranking.every(i=>Number.isInteger(i)&&i>=0&&i<h.match.players.length))return false;
 applyRanking(h.tournament,h.stage,h.match,ranking.map(i=>h.match.players[i].id));return true;
}

// P48-C: authenticated invitations scoped to existing lobby identities.
export type ExternalAccess={parent:RoomRecord;ids:string[];game:ExternalGame|NativeHeatGame;valid:()=>boolean};
export function prepareExternalPractice(parent:RoomRecord|undefined,game:ExternalGame,expected:unknown,lookup:(code:string)=>RoomRecord|undefined):ExternalAccess|undefined{
 if(!parent||typeof expected!=="string"||!/^([1-4])$/.test(expected))return;
 const ids=[...parent.players.values()].filter(p=>p.connected&&p.deviceId&&p.reconnectToken).map(p=>p.id);
 if(ids.length!==Number(expected)||ids.length>(game==="boxing"?2:4)||parent.currentRound&&["round_intro","countdown","playing"].includes(parent.currentRound.phase))return;
 return {parent,ids,game,valid:()=>lookup(parent.code)===parent&&ids.every(id=>parent.players.has(id))};
}
export function accessForHeat(h:ExternalHeat,lookup:(code:string)=>RoomRecord|undefined):ExternalAccess{
 return {parent:h.parent,ids:h.match.players.map(p=>p.id),game:h.game,valid:()=>lookup(h.parent.code)===h.parent&&externalHeatCurrent(h)};
}
export function accessSlot(access:ExternalAccess,device:unknown,token:unknown){
 if(!access.valid()||typeof device!=="string"||typeof token!=="string"||!token||token.length>512)return -1;
 return access.ids.findIndex(id=>{const p=access.parent.players.get(id);return !!p&&p.deviceId===device&&same(p.reconnectToken,token)});
}
type Invitation={access:ExternalAccess;url:string;open:()=>boolean};
const invitations=new Map<string,Invitation>();
export function publishExternalInvitation(access:ExternalAccess,url:string,open:()=>boolean){
 const entry={access,url,open},code=access.parent.code;invitations.set(code,entry);
 return ()=>{if(invitations.get(code)===entry)invitations.delete(code)};
}
export function readExternalInvitation(code:string,device:unknown,token:unknown){
 const entry=invitations.get(code);if(!entry)return null;
 if(!entry.access.valid()||!entry.open()){if(!entry.access.valid())invitations.delete(code);return null}
 return accessSlot(entry.access,device,token)>=0?{url:entry.url,game:entry.access.game}:null;
}
async function handleExternalInvitation(req:IncomingMessage,res:ServerResponse,code:string){
 if(req.method!=="POST"||req.headers.origin!==browserOrigin||!String(req.headers["content-type"]).startsWith("application/json")||!/^[A-Z0-9]{4}$/.test(code)){tournamentJson(res,403,{invitation:null});return}
 let body="";for await(const chunk of req){body+=String(chunk);if(Buffer.byteLength(body)>2048){tournamentJson(res,413,{invitation:null});return}}
 try{const input=JSON.parse(body);tournamentJson(res,200,{invitation:readExternalInvitation(code,input?.deviceId,input?.reconnectToken)})}catch{tournamentJson(res,400,{invitation:null})}
}

// P27: event history remains independent of the original engine's scoreboard.
// Bounded process memory; administrator should export before a restart.
type ResultRow={id:string;name:string;rank:number;points?:number};
type ResultRecord={id:string;kind:"round"|"tournament";game:string;completedAt:number;rows:ResultRow[]};
type EventHistory={updatedAt:number;records:ResultRecord[];omitted:number;roomCreatedAt?:number;lastRound:number};
const eventHistory=new Map<string,EventHistory>();
function historyFor(code:string){
 const now=Date.now();
 for(const [k,h] of eventHistory)if(now-h.updatedAt>12*60*60*1000)eventHistory.delete(k);
 let history=eventHistory.get(code);
 if(!history){if(eventHistory.size>=100){const oldest=[...eventHistory].sort((a,b)=>a[1].updatedAt-b[1].updatedAt)[0];eventHistory.delete(oldest[0])}history={updatedAt:now,records:[],omitted:0,lastRound:0};eventHistory.set(code,history)}
 return history;
}
export function initializeEventHistory(room:RoomRecord){
 const previous=eventHistory.get(room.code);
 if(previous?.roomCreatedAt===room.createdAt)return;
 eventHistory.delete(room.code);tournaments.delete(room.code);agendas.delete(room.code);
 const h=historyFor(room.code);h.roomCreatedAt=room.createdAt;
}
function appendResult(code:string,record:ResultRecord){
 const h=historyFor(code);
 if(h.records.some(r=>r.id===record.id))return;
 if(h.records.length>=200){h.records.shift();h.omitted++}
 h.records.push(record);h.updatedAt=Date.now();
}
function tournamentRecord(t:Tournament):ResultRecord{
 return {id:"t:"+t.instance,kind:"tournament",game:t.game,completedAt:t.updatedAt,rows:t.standings.map(s=>({id:s.player.id,name:s.player.name,rank:s.rank}))};
}
function archiveTournament(code:string,t:Tournament){appendResult(code,tournamentRecord(t))}
 // P45-D: medal table uses only the exact agenda-owned completed tournaments.
export function buildAgendaMedals(code:string){
 const agenda=agendas.get(code),completed=agenda?.completed??[],records=agenda?.medalResults??[];
 const totals=new Map((agenda?.players??[]).map(p=>[p.id,{id:p.id,name:p.name,gold:0,silver:0,bronze:0,played:0}]));
 const seen=new Set<string>(),games=new Set<string>();
 for(const record of records){
  if(record.kind!=="tournament"||seen.has(record.id)||games.has(record.game)||!completed.includes(record.game))continue;
  seen.add(record.id);games.add(record.game);
  const participants=new Set<string>();
  for(const row of record.rows){const p=totals.get(row.id);if(!p||participants.has(row.id))continue;participants.add(row.id);p.played++;if(row.rank===1)p.gold++;else if(row.rank===2)p.silver++;else if(row.rank===3)p.bronze++}
 }
 const standings=[...totals.values()].sort((a,b)=>b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze);
 let rank=1;
 return {count:games.size,incomplete:games.size!==completed.length,standings:standings.map((p,i)=>{const prev=standings[i-1];if(i&&(prev.gold!==p.gold||prev.silver!==p.silver||prev.bronze!==p.bronze))rank=i+1;return {name:p.name,gold:p.gold,silver:p.silver,bronze:p.bronze,played:p.played,rank}})};
}
// P45-E: export final event-only results, never provisional or mixed practice results.
export function buildAgendaFinal(code:string){
 const a=agendas.get(code);if(!a||a.activeInstance||!a.games.length||a.completed?.length!==a.games.length||!a.games.every((g,i)=>a.completed?.[i]===g))return null;
 const medals=buildAgendaMedals(code),records=a.medalResults??[];
 if(medals.incomplete||medals.count!==a.games.length||medals.standings.length!==a.players.length||medals.standings.some(p=>p.played!==a.games.length)||records.length!==a.games.length)return null;
 const roster=new Set(a.players.map(p=>p.id));
 if(!records.every((r,i)=>r.kind==="tournament"&&r.game===a.games[i]&&r.rows.length===roster.size&&new Set(r.rows.map(p=>p.id)).size===roster.size&&r.rows.every(p=>roster.has(p.id)&&Number.isInteger(p.rank)&&p.rank>=1&&p.rank<=roster.size)))return null;
 return {version:1,roomCode:code,completedAt:Math.max(...records.map(r=>r.completedAt)),games:[...a.games],roster:a.players.map(p=>({...p})),records,standings:medals.standings,podium:medals.standings.filter(p=>p.rank<=3),rule:"gold-silver-bronze; shared competition ranks"};
}
export function archiveCommittedRound(room:RoomRecord,gameName:string){
 const round=room.currentRound;
 if(!round||round.scoreCommittedAt===null||round.gameId==="air-hockey"||round.gameId==="drift-racer")return;
 const h=historyFor(room.code);
 if(round.roundNumber<=h.lastRound)return;
 h.lastRound=round.roundNumber;
 const deltas=new Map<string,number>();
 for(const e of round.scoreEntries){if(room.players.has(e.playerId)&&Number.isFinite(e.delta))deltas.set(e.playerId,(deltas.get(e.playerId)??0)+e.delta)}
 const ranked=[...deltas].sort((a,b)=>b[1]-a[1]);
 if(!ranked.length)return;
 let rank=1;
 const rows=ranked.map(([id,points],i)=>{if(i&&points!==ranked[i-1][1])rank=i+1;return {id,name:room.players.get(id)!.name,rank,points}});
 appendResult(room.code,{id:"r:"+round.roundNumber,kind:"round",game:gameName,completedAt:Date.now(),rows});
}
export function buildEventResults(code:string){
 const h=eventHistory.get(code);
 const records=h&&Date.now()-h.updatedAt<=12*60*60*1000?h.records:[];
 const totals=new Map<string,{id:string;name:string;gold:number;silver:number;bronze:number;points:number;rounds:number;tournaments:number}>();
 for(const record of records)for(const row of record.rows){
  const t=totals.get(row.id)??{id:row.id,name:row.name,gold:0,silver:0,bronze:0,points:0,rounds:0,tournaments:0};
  t.name=row.name;
  if(record.kind==="round"){t.points+=row.points??0;t.rounds++}
  else {t.tournaments++;if(row.rank===1)t.gold++;else if(row.rank===2)t.silver++;else if(row.rank===3)t.bronze++}
  totals.set(row.id,t);
 }
 const standings=[...totals.values()].sort((a,b)=>b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze||b.points-a.points);
 let rank=1;
 return {version:1,roomCode:code,exportedAt:Date.now(),omitted:h?.omitted??0,records,standings:standings.map((t,i)=>{const p=standings[i-1];if(i&&(p.gold!==t.gold||p.silver!==t.silver||p.bronze!==t.bronze||p.points!==t.points))rank=i+1;return {...t,rank}})};
}

// P32: private server-only checkpoint payload. Never expose reconnect credentials via HTTP.
export function exportEventCheckpoint(code:string){
 return {hostIds:[...(owners.get(code)??[])],tournament:tournaments.get(code)??null,history:eventHistory.get(code)??null,agenda:agendas.get(code)??null};
}
export function restoreEventCheckpoint(code:string,value:ReturnType<typeof exportEventCheckpoint>){
 owners.set(code,new Set(value.hostIds??[]));
 if(value.tournament)tournaments.set(code,value.tournament);
 if(value.history)eventHistory.set(code,value.history);
 if(value.agenda)agendas.set(code,value.agenda);
}
