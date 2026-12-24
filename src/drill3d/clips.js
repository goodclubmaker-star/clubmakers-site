// 드릴 동작. 자세 값은 poses.js, 사이는 단조 3차 보간(지나침 없음).
import * as PS from './poses.js';
const clone=o=>JSON.parse(JSON.stringify(o)),mrg=(a,b)=>{const o=clone(a);for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?mrg(o[k]||{},b[k]):b[k];return o};
export {mrg};
const cross=(P,x={})=>mrg({pelvis:P.pelvis,torso:P.torso,feet:P.feet,look:P.look,arms:{kind:'cross'}},x);
const {P1,P2,P3,P4,P5,P6,P7,P8,P9,P10}=PS;
// 벽에 닿는 엉덩이: 골반이 돌면 뒤로 나온 쪽이 바뀐다
const Z=-.150,rear=t=>{const a=Math.abs(t)*Math.PI/180;return .158*Math.cos(a)+.088*Math.sin(a)},WALL=-.262;
const onWall=(P,x={})=>{const o=cross(P,x);o.pelvis.z=WALL+rear(o.pelvis.turn);return o};
const setup=mrg(P1,{pelvis:{x:-.105,y:.918},arms:{p:[-.08,.785,.17],d:[.08,-.785,.62]}});
const keep=(pelvis,torso,feet={})=>mrg(P1,{pelvis,torso,feet,arms:{keep:1}});
const feetTogether={L:{x:-.055,z:0,yaw:8},R:{x:-.225,z:0,yaw:-4}};
// 펀치의 짧은 마무리: 손이 가슴 아래에서 멈추고 클럽은 선다
const SHORT=mrg(P9,{pelvis:{turn:72},torso:{turn:76,bend:15,side:23},arms:{p:[.50,1.02,.10],d:[-.03,.93,-.36]}});
// 피니시: 뒤쪽 팔뚝이 옷깃에 닿지 않게 손을 조금 높고 바깥으로 둔다
const END=mrg(P10,{arms:{p:[.085,1.505,-.215]}});
export const CLIPS={
 'MS-12':{keys:[[0,cross(P1)],[.5,cross(P1)],[1.7,cross(P4,{pelvis:{turn:-34,side:-7},torso:{turn:-78}})],[2.3,cross(P4,{pelvis:{turn:-34,side:-7},torso:{turn:-78}})],[3.4,cross(P1)],[3.9,cross(P1)]],steps:[0,.5,1.7],hi:{pelvis:'#C27A2C',torso:['#2C5F4F',.55]}},
 'MS-13':{keys:[[0,P1],[.5,P1],[.95,mrg(P2,{pelvis:{turn:-7}})],[1.35,mrg(P3,{pelvis:{turn:-22}})],[1.9,mrg(P4,{pelvis:{turn:-34,side:-7}})],[2.6,mrg(P4,{pelvis:{turn:-34,side:-7}})],[3.1,mrg(P3,{pelvis:{turn:-22}})],[3.5,mrg(P2,{pelvis:{turn:-7}})],[4.0,P1],[4.4,P1]],steps:[0,.5,1.9],hi:{legL:'#C27A2C',legR:'#C27A2C',pelvis:'#C27A2C'},band:1},
 'MS-24':{keys:[[0,mrg(setup,{feet:feetTogether})],[.6,mrg(setup,{feet:feetTogether})],[.98,mrg(P2,{feet:feetTogether,pelvis:{x:-.125,y:.918}})],[1.22,mrg(P3,{feet:{L:{x:.06,y:.055,z:0,yaw:14,heel:14},R:P3.feet.R},pelvis:{x:-.10,y:.912}})],[1.46,mrg(P4,{feet:{L:{x:.225,y:0,z:0,yaw:18,heel:0},R:P4.feet.R},pelvis:{turn:-34,x:.005,y:.900}})],[1.62,mrg(P5,{})],[1.76,P6],[1.88,P7],[1.99,P8],[2.14,P9],[2.6,END],[3.5,END]],steps:[0,.98,1.46],hi:{pelvis:'#C27A2C',legL:'#C27A2C'},ball:1},
 'MS-28':{keys:[[0,P1],[.4,P1],[.75,P2],[1.0,P3],[1.35,P4],[1.75,P5],[2.05,P6],[3.05,P6],[3.17,P7],[3.28,P8],[3.47,SHORT],[4.4,SHORT]],steps:[0,2.05,3.05],hi:{pelvis:'#C27A2C',legL:['#C27A2C',.75],legR:['#C27A2C',.75]},ball:1},
 'MS-26':{keys:[[0,onWall(P1)],[.5,onWall(P1)],[1.6,onWall(P4,{pelvis:{turn:-36}})],[2.1,onWall(P4,{pelvis:{turn:-36}})],[2.9,onWall(P7,{pelvis:{turn:40,x:.06,bend:12,y:.90}})],[3.5,onWall(P7,{pelvis:{turn:40,x:.06,bend:12,y:.90}})],[4.3,onWall(P1)],[4.7,onWall(P1)]],steps:[0,.5,2.1],hi:{pelvis:'#C27A2C'},wall:WALL},
 'MS-17':{keys:[[0,P1],[.5,P1],[1.5,keep({turn:-16,bend:19,side:-3,x:-.005,y:.905,z:-.10},{turn:-48,bend:30,side:-20})],[1.8,keep({turn:-16,bend:19,side:-3,x:-.005,y:.905,z:-.10},{turn:-48,bend:30,side:-20})],[2.45,keep({turn:34,bend:9,side:10,x:.075,y:.903,z:-.095},{turn:24,bend:40,side:23},{R:{heel:10}})],[2.95,keep({turn:56,bend:4,side:11,x:.095,y:.908,z:-.06},{turn:62,bend:27,side:27},{R:{heel:24}})],[3.8,keep({turn:56,bend:4,side:11,x:.095,y:.908,z:-.06},{turn:62,bend:27,side:27},{R:{heel:24}})]],steps:[0,.5,1.8],hi:{torso:'#2C5F4F',armL:['#C27A2C',.8],armR:['#C27A2C',.8]},ball:1,squeeze:1},
 'SWING':{keys:[[0,P1],[.35,P1],[.68,P2],[.93,P3],[1.25,P4],[1.30,P4],[1.45,P5],[1.55,P6],[1.63,P7],[1.71,P8],[1.84,P9],[2.2,P10],[3.0,P10]],steps:[0],hi:{pelvis:'#C27A2C',torso:'#2C5F4F'},ball:1},
};
const flat=(o,p='',r={})=>{for(const k in o){const v=o[k],n=p?p+'.'+k:k;if(v&&typeof v==='object')flat(v,n,r);else r[n]=v}return r};
const setp=(o,p,v)=>{const a=p.split('.');let q=o;for(let i=0;i<a.length-1;i++){const nx=/^\d+$/.test(a[i+1]);q=q[a[i]]??=(nx?[]:{})}q[a.at(-1)]=v};
const DEF={'pelvis.x':0,'feet.L.y':0,'feet.R.y':0,'feet.L.heel':0,'feet.R.heel':0,'feet.L.roll':0,'feet.R.roll':0,headFollow:.35,headTurn:.08};
/** 열쇠 자세를 숫자로 굳힌다. man 은 계산용 뼈대 */
export function bake(clip,man){
  let first;
  const T=clip.keys.map(k=>k[0]),F=clip.keys.map(([t,P])=>{const o={pelvis:{x:0,...P.pelvis},torso:P.torso,feet:P.feet,look:P.look,headFollow:P.headFollow,headTurn:P.headTurn,arms:{}};
    if(P.arms.kind==='club'&&P.arms.keep){o.arms.v=first.v;o.arms.poleL=first.pL;o.arms.poleR=first.pR}
    else if(P.arms.kind==='club'){man.pose(P);o.arms.v=man.clubV();o.arms.poleL=P.arms.poleL||[.5,-.55,-.6];o.arms.poleR=P.arms.poleR||[-.35,-.75,-.55];first??={v:o.arms.v,pL:o.arms.poleL,pR:o.arms.poleR}}
    return flat(JSON.parse(JSON.stringify(o)))});
  const names=new Set();F.forEach(f=>Object.keys(f).forEach(k=>typeof f[k]==='number'&&names.add(k)));
  const ch={};for(const n of names){const y=F.map(f=>f[n]??DEF[n]??0),k=y.length;if(y.every(v=>Math.abs(v-y[0])<1e-9)){ch[n]={c:y[0]};continue}
    const h=[],dl=[];for(let i=0;i<k-1;i++){h[i]=T[i+1]-T[i];dl[i]=(y[i+1]-y[i])/h[i]}
    const m=Array(k).fill(0);for(let i=1;i<k-1;i++)if(dl[i-1]*dl[i]>0){const a=2*h[i]+h[i-1],b=h[i]+2*h[i-1];m[i]=(a+b)/(a/dl[i-1]+b/dl[i])}
    ch[n]={y,m}}
  const club=clip.keys[0][1].arms.kind==='club';
  return {dur:T.at(-1),at(t){t=Math.max(0,Math.min(T.at(-1)-1e-6,t));let i=0;while(i<T.length-2&&t>=T[i+1])i++;const H=T[i+1]-T[i],s=(t-T[i])/H,s2=s*s,s3=s2*s,o={arms:{kind:club?'club':'cross'}};
    for(const n in ch){const c=ch[n],v=c.y?(2*s3-3*s2+1)*c.y[i]+(s3-2*s2+s)*H*c.m[i]+(-2*s3+3*s2)*c.y[i+1]+(s3-s2)*H*c.m[i+1]:c.c;setp(o,n,v)}
    return o}};
}
