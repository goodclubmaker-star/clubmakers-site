// 골퍼 자세 엔진 — K-Vest 와 같은 값(회전·앞숙임·옆기울기)으로 골반과 상체를 세우고, 발·손은 역운동학으로 맞춘다.
// 좌표: 골퍼가 +Z(공)를 보고, +X 가 목표(오른손잡이의 왼쪽), +Y 가 위.
import * as T from 'three';
const D=Math.PI/180, v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), qt=()=>new T.Quaternion();
export const kq=(turn,bend,side)=>qt().setFromEuler(new T.Euler(bend*D,turn*D,side*D,'YXZ'));
const bytes=(b64,A)=>{const s=atob(b64),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return A===Uint8Array?u:new A(u.buffer)};
const basis=(x,n)=>{const m=new T.Matrix4(),a=x.clone().normalize(),b=n.clone().addScaledVector(a,-n.dot(a)).normalize(),c=a.clone().cross(b);m.makeBasis(a,b,c);return qt().setFromRotationMatrix(m)};
const perp=(p,d)=>{const r=p.clone().addScaledVector(d,-p.dot(d));if(r.lengthSq()<1e-6)r.set(-d.z,d.x,d.y);return r.normalize()};
export const clubQ=c=>qt().setFromRotationMatrix(new T.Matrix4().makeBasis(c.c,c.d.clone().negate(),c.d.clone().cross(c.c)));
export const PARTS=['pelvis','torso','legL','legR','armL','armR'];

export function meshData(d){
  const n=d.n,q=bytes(d.pos,Uint16Array),p=new Float32Array(n*3);
  for(let i=0;i<n*3;i++){const k=i%3;p[i]=d.lo[k]+(d.hi[k]-d.lo[k])*q[i]/65535}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
  g.setIndex(new T.BufferAttribute(bytes(d.idx,Uint16Array),1));
  const bi=bytes(d.bi,Uint8Array),bw=bytes(d.bw,Uint8Array),reg=bytes(d.reg,Uint8Array);
  g.setAttribute('skinIndex',new T.BufferAttribute(bi,4));g.setAttribute('skinWeight',new T.BufferAttribute(bw,4,true));
  g.computeVertexNormals();
  g.setAttribute('reg',new T.BufferAttribute(Float32Array.from(reg),1));
  let top=-1,hz0=9,hz1=-9;for(let i=0;i<n;i++)if(reg[i]===3){top=Math.max(top,p[i*3+1])}for(let i=0;i<n;i++)if(reg[i]===3&&p[i*3+1]>top-.12){hz0=Math.min(hz0,p[i*3+2]);hz1=Math.max(hz1,p[i*3+2])}
  return {g,bones:d.bones,hand:d.hand,top,hz:(hz0+hz1)/2};
}
export class Man{
  constructor(md,look={}){
    this.md=md;this.look=Object.assign({shirt:'#8fa398',pants:'#cfc8ba',belt:'#b9b0a0',skin:'#d9cfc0',shoe:'#f3f0e9',glove:'#fbfaf6',cap:'#f3f0e9'},look);
    const L=this.look,col=k=>({value:new T.Color(L[k])}),S0=md.bones.find(b=>b.n==='upperarm01.L').h,E0=md.bones.find(b=>b.n==='lowerarm01.L').h;
    this.u={uShirt:col('shirt'),uPants:col('pants'),uBelt:col('belt'),uSkin:col('skin'),uShoe:col('shoe'),uGlove:col('glove'),uHi:{value:PARTS.map(()=>new T.Vector4(0,0,0,0))},uS:{value:v3(...S0)},uE:{value:v3(...E0)}};
    const mat=new T.MeshStandardMaterial({roughness:.8,metalness:0,transparent:L.opacity!=null,opacity:L.opacity??1});
    mat.onBeforeCompile=sh=>{Object.assign(sh.uniforms,this.u);
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\nattribute float reg;varying vec3 vRest;varying float vReg;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRest=position;vReg=reg;');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRest;varying float vReg;uniform vec3 uShirt,uPants,uBelt,uSkin,uShoe,uGlove,uS,uE;uniform vec4 uHi[6];
float st(float a,float x){float w=max(fwidth(x),1e-4);return smoothstep(a-w,a+w,x);}
vec3 hi(vec3 c,int i){return mix(c,uHi[i].rgb,uHi[i].a);}`).replace('#include <color_fragment>',`
{ vec3 p=vRest;bool left=p.x>0.;vec3 q=vec3(abs(p.x),p.y,p.z);vec3 se=uE-uS;float t=dot(q-uS,se)/dot(se,se);
  vec3 c;
  if(vReg>2.5&&vReg<3.5)c=uSkin;
  else if(vReg>3.5&&vReg<4.5)c=left?uGlove:uSkin;
  else{
    float arm=step(.225,q.x)*step(.84,q.y);
    vec3 pants=left?hi(uPants,2):hi(uPants,3),shirt=hi(uShirt,1),belt=hi(uBelt,0),skin=left?hi(uSkin,4):hi(uSkin,5),sleeve=left?mix(shirt,uHi[4].rgb,uHi[4].a*.0):shirt;
    float yb=p.y+.10*p.z;                       // 허리선은 앞이 살짝 낮다
    c=mix(pants,belt,st(.922,yb));c=mix(c,shirt,st(1.028,yb));
    c=mix(uShoe,c,st(.118,p.y));
    vec3 a=mix(sleeve,skin,st(.70,t));c=mix(c,a,arm);
  }
  diffuseColor.rgb=c; }`)};
    const g=md.g;
    this.names=md.bones.map(b=>b.n);this.ix=Object.fromEntries(this.names.map((n,i)=>[n,i]));this.rest=md.bones.map(b=>v3(...b.h));this.bones=md.bones.map(()=>new T.Bone());this.at={};this.group=new T.Group();
    if(!g){this.mesh=new T.Group();this.bones.forEach(b=>this.mesh.add(b));this.group.add(this.mesh);return}      // 뼈만 쓴다(옷과 몸은 golfer.js 가 입힌다)
    this.mesh=new T.SkinnedMesh(g,mat);this.mesh.frustumCulled=false;this.mesh.castShadow=L.opacity==null;this.mesh.receiveShadow=L.opacity==null;
    this.names=md.bones.map(b=>b.n);this.ix=Object.fromEntries(this.names.map((n,i)=>[n,i]));
    this.rest=md.bones.map(b=>v3(...b.h));this.bones=md.bones.map(()=>new T.Bone());this.bones.forEach(b=>this.mesh.add(b));
    const inv=this.rest.map(r=>new T.Matrix4().makeTranslation(-r.x,-r.y,-r.z));
    this.mesh.bind(new T.Skeleton(this.bones,inv),new T.Matrix4());
    this.group=new T.Group();this.group.add(this.mesh);this.at={};if(this.look.cap)this.cap(this.look.cap);
  }
  R(n){return this.rest[this.ix[n]]}
  set(n,p,q){const b=this.bones[this.ix[n]];b.position.copy(p);b.quaternion.copy(q)}
  pos(n){return this.bones[this.ix[n]].position}
  quat(n){return this.bones[this.ix[n]].quaternion}
  off(par,ch,q){return this.R(ch).clone().sub(this.R(par)).applyQuaternion(q).add(this.pos(par))}
  /** 부위 강조: {pelvis:'#c77d2a', torso:['#2C5F4F',.9]} */
  paint(h){PARTS.forEach((k,i)=>{const x=h[k],[c,a]=Array.isArray(x)?x:[x,x?1:0],o=this.u.uHi.value[i];if(c){const t=new T.Color(c);o.set(t.r,t.g,t.b,a)}else o.w=0})}
  /** 모자: 머리 뼈에 얹는다 */
  cap(color){const g=new T.Group(),m=new T.MeshStandardMaterial({color,roughness:.85,side:T.DoubleSide});
    const dome=new T.SphereGeometry(1,40,22,0,Math.PI*2,0,Math.PI*.555);dome.scale(.0945,.099,.1185);const a=new T.Mesh(dome,m);
    const s=new T.Shape();s.moveTo(-.082,0);s.quadraticCurveTo(-.084,.086,0,.094);s.quadraticCurveTo(.084,.086,.082,0);s.quadraticCurveTo(0,.044,-.082,0);
    const bg=new T.ShapeGeometry(s,24),pp=bg.attributes.position;for(let i=0;i<pp.count;i++){const x=pp.getX(i),y=pp.getY(i);pp.setXYZ(i,x,-.018*(x/.08)**2-.10*y*y*8,y)}bg.computeVertexNormals();
    const b=new T.Mesh(bg,m);b.position.set(0,.002,.056);for(const x of [a,b]){x.castShadow=true}
    g.add(a,b);const H=this.R('head');g.position.set(0,this.md.top-H.y-.0885,this.md.hz-H.z);g.rotation.x=-.10;this.bones[this.ix.head].add(g);return g}
  limb(a0,m0,t0,pole0,a,t,pole){
    // 두 마디 역운동학. 돌려주는 값: 가운데 관절, 윗마디·아랫마디 회전
    const l1=a0.distanceTo(m0),l2=m0.distanceTo(t0),dir=t.clone().sub(a);let d=dir.length();dir.normalize();
    const mx=(l1+l2)*.9985;this.reach=d/mx;if(d>mx){d=mx;t=a.clone().addScaledVector(dir,d)}
    const h=(l1*l1+d*d-l2*l2)/(2*d),r=Math.sqrt(Math.max(0,l1*l1-h*h)),p=perp(pole,dir),mid=a.clone().addScaledVector(dir,h).addScaledVector(p,r);
    const d0=t0.clone().sub(a0).normalize(),n0=d0.clone().cross(perp(pole0,d0)),n=dir.clone().cross(p);
    const mk=(x0,x)=>basis(x,n).multiply(basis(x0,n0).invert());
    return {mid,t,qU:mk(m0.clone().sub(a0),mid.clone().sub(a)),qL:mk(t0.clone().sub(m0),t.clone().sub(mid))};
  }
  swing(q0,x0,x){const a=x0.clone().normalize().applyQuaternion(q0);return qt().setFromUnitVectors(a,x.clone().normalize()).multiply(q0)}
  pose(P){
    this.P=P;
    const Qp=kq(P.pelvis.turn,P.pelvis.bend,P.pelvis.side),Qt=kq(P.torso.turn,P.torso.bend,P.torso.side);
    this.Qp=Qp;this.Qt=Qt;
    this.set('root',v3(P.pelvis.x||0,P.pelvis.y,P.pelvis.z||0),Qp);
    let par='root',pq=Qp;for(const [n,f] of [['spine05',.1],['spine04',.3],['spine03',.58],['spine02',.86],['spine01',1]]){const q=Qp.clone().slerp(Qt,f);this.set(n,this.off(par,n,pq),q);par=n;pq=q}
    const nk=this.off('spine01','neck01',Qt),look=P.look?v3(...P.look):v3(0,0,.72);
    // 머리: 공을 본다(고개 기울기는 상체를 조금 따라간다)
    const hp=nk.clone().add(v3(0,.1,.02).applyQuaternion(Qt)),z=look.clone().sub(hp).normalize(),up=v3(0,1,0).lerp(v3(0,1,0).applyQuaternion(Qt),P.headFollow??.35).normalize();
    const fz=z.clone().lerp(v3(0,0,1).applyQuaternion(Qt),P.headTurn??.08).normalize();
    const x=up.clone().cross(fz).normalize(),y=fz.clone().cross(x),Qh0=qt().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,fz)),nod=qt().setFromAxisAngle(v3(1,0,0),-(P.eyes??16)*D),Qh=Qh0.multiply(nod);
    const qn=Qt.clone().slerp(Qh,.45);this.set('neck01',nk,qn);this.set('head',this.off('neck01','head',qn),Qh);
    // 다리
    for(const s of ['L','R']){
      const F=P.feet[s],yaw=qt().setFromEuler(new T.Euler(0,F.yaw*D,0)),an0=this.R('foot.'+s),to0=this.R('toe.'+s),A=v3(F.x,an0.y+(F.y||0),F.z||0),Tt=to0.clone().sub(an0).applyQuaternion(yaw).add(A);
      const qf=yaw.clone().multiply(qt().setFromEuler(new T.Euler((F.heel||0)*D,0,(F.roll||0)*D))),an=an0.clone().sub(to0).applyQuaternion(qf).add(Tt);
      const hip=this.off('root','upperleg01.'+s,Qp),kn=v3(...(P.knee?.[s]||[s==='L'?.18:-.18,0,1])).applyQuaternion(qt().setFromEuler(new T.Euler(0,(P.pelvis.turn*.35+F.yaw*.45)*D,0)));
      const L=this.limb(this.R('upperleg01.'+s),this.R('lowerleg01.'+s),an0,v3(0,0,1),hip,an,kn);this.legR=this.legR||{};this.legR[s]=this.reach;
      const sw=this.swing(Qp,this.R('lowerleg01.'+s).clone().sub(this.R('upperleg01.'+s)),L.mid.clone().sub(hip));
      this.set('upperleg01.'+s,hip,sw.clone().slerp(L.qU,.45));this.set('upperleg02.'+s,this.off('upperleg01.'+s,'upperleg02.'+s,L.qU),L.qU);
      this.set('lowerleg01.'+s,L.mid,L.qL);this.set('lowerleg02.'+s,this.off('lowerleg01.'+s,'lowerleg02.'+s,L.qL),L.qL);
      this.set('foot.'+s,L.t,qf);this.set('toe.'+s,this.off('foot.'+s,'toe.'+s,qf),F.tip?qf:yaw);
    }
    // 팔
    let H=this.hands(P);
    const lk=P.arms.trail?'R':'L',lv=P.arms.trail||P.arms.lead;
    if(P.arms.kind==='club'&&lv)for(let k=0;k<4;k++){const S=this.shoulder(lk,H[lk]),w=H[lk].p.clone().sub(S),mx=this.R('upperarm01.L').distanceTo(this.R('lowerarm01.L'))+this.R('lowerarm01.L').distanceTo(this.R('wrist.L')),dl=w.clone().normalize().multiplyScalar(lv*mx-w.length());
      this.nudge=(k?this.nudge:v3()).add(dl);H=this.hands(P,this.nudge)}
    this.nudge=null;this.at.club=H.club;
    for(const s of ['L','R']){
      const h=H[s],S0=this.R('upperarm01.'+s),S=this.shoulder(s,h),Qc=this.quat('clavicle.'+s).clone();
      const E0=this.R('lowerarm01.'+s),W0=this.R('wrist.'+s),d0=W0.clone().sub(S0).normalize(),pole0=perp(E0.clone().sub(S0),d0),pole=v3(...h.pole).applyQuaternion(h.poleWorld?qt():Qt);
      const L=this.limb(S0,E0,W0,pole0,S,h.p,pole);h.reach=this.reach;
      const sw=this.swing(Qc,E0.clone().sub(S0),L.mid.clone().sub(S));
      this.set('upperarm01.'+s,S,sw.clone().slerp(L.qU,.4));this.set('upperarm02.'+s,this.off('upperarm01.'+s,'upperarm02.'+s,L.qU),sw.clone().slerp(L.qU,.85));
      this.set('lowerarm01.'+s,L.mid,L.qL);
      const qh=h.q||L.qL.clone(),ax=W0.clone().sub(E0).normalize(),rel=L.qL.clone().invert().multiply(qh),pr=ax.x*rel.x+ax.y*rel.y+ax.z*rel.z,tw=qt().set(ax.x*pr,ax.y*pr,ax.z*pr,rel.w).normalize();
      if(tw.w<0)tw.set(-tw.x,-tw.y,-tw.z,-tw.w);
      this.set('lowerarm02.'+s,this.off('lowerarm01.'+s,'lowerarm02.'+s,L.qL),L.qL.clone().multiply(qt().slerp(tw,.6)));
      this.set('wrist.'+s,L.t,qh);
      h.wristAngle=rel; 
    }
    this.H=H;return this;
  }
  /** 손 자리: club(클럽을 쥠) · cross(가슴에 팔짱) · ball(공을 듦) · free */
  shoulder(s,h){const cl='clavicle.'+s,cp=this.off('spine01',cl,this.Qt),S0=this.R('upperarm01.'+s),u=S0.clone().sub(this.R(cl)).applyQuaternion(this.Qt).normalize(),w=h.p.clone().sub(cp).normalize(),full=qt().setFromUnitVectors(u,w),ang=2*Math.acos(Math.min(1,Math.abs(full.w)))/D,k=Math.min(h.clav??.3,(h.clavMax??24)/Math.max(ang,1e-3)),Qc=qt().slerp(full,k).multiply(this.Qt);
    this.set(cl,cp,Qc);return this.off(cl,'upperarm01.'+s,Qc)}
  armC(){return this.R('upperarm01.L').clone().sub(this.R('spine01'))}
  /** 지금 클럽 자리를 상체 기준 10개 숫자로 */
  clubV(){const c=this.at.club,q=this.Qt.clone().invert(),p=c.p.clone().sub(this.pos('spine01')).applyQuaternion(q).sub(this.armC()),L=p.length(),d=c.d.clone().applyQuaternion(q),f=c.c.clone().applyQuaternion(q);p.divideScalar(L);return [p.x,p.y,p.z,L,d.x,d.y,d.z,f.x,f.y,f.z]}
  /** 클럽 자리를 상체 기준으로 / 되돌리기 */
  toTorso(c){const q=this.Qt.clone().invert();return {p:c.p.clone().sub(this.pos('spine01')).applyQuaternion(q).toArray(),q:q.multiply(clubQ(c)).toArray()}}
  hands(P,nudge){
    const o={},A=P.arms,Qt=this.Qt,ch=this.pos('spine01');
    const handQ=(s,f,r,p)=>{const h=this.md.hand[s],m0=new T.Matrix4().makeBasis(v3(...h.f),v3(...h.r),v3(...h.p)),m=new T.Matrix4().makeBasis(f,r,p);return qt().setFromRotationMatrix(m.multiply(m0.invert()))};
    const put=(s,grip,f,r,p,x)=>{const g=this.md.hand[s].g;o[s]=Object.assign({p:grip.clone().addScaledVector(f,-g[0]).addScaledVector(r,-g[1]).addScaledVector(p,-g[2]),q:handQ(s,f,r,p)},x)};
    if(A.kind==='club'){
      let d,c,b;
      if(A.v){const v=A.v,C=this.armC();b=v3(v[0],v[1],v[2]).normalize().multiplyScalar(v[3]).add(C).applyQuaternion(Qt).add(ch);d=v3(v[4],v[5],v[6]).normalize().applyQuaternion(Qt);c=perp(v3(v[7],v[8],v[9]).applyQuaternion(Qt),d)}
      else if(A.q){const q=Qt.clone().multiply(new T.Quaternion(...A.q));c=v3(1,0,0).applyQuaternion(q);d=v3(0,-1,0).applyQuaternion(q);b=v3(...A.p).applyQuaternion(Qt).add(ch)}
      else{d=v3(...A.d).normalize();c=perp(v3(...(A.c||[1,0,0])),d);b=v3(...A.p)}
      if(nudge)b.add(nudge);if(A.ground){const L=A.ground,y=-(b.y-.010)/L,x=d.x;d=v3(x,y,Math.sqrt(Math.max(0,1-x*x-y*y)));c=perp(c,d)}const e=d.clone().cross(c);
      const one=(s,at,al,str)=>{const sg=s==='L'?-1:1,rt=qt().setFromAxisAngle(d,str*D),cc=c.clone().applyQuaternion(rt),ee=e.clone().applyQuaternion(rt),ca=Math.cos(al*D),sa=Math.sin(al*D);
        put(s,b.clone().addScaledVector(d,at),ee.clone().multiplyScalar(-ca).addScaledVector(d,sa),d.clone().multiplyScalar(ca).addScaledVector(ee,sa),cc.clone().multiplyScalar(sg),{pole:A['pole'+s]||(s==='L'?[.5,-.55,-.6]:[-.35,-.75,-.55]),poleWorld:A.poleWorld,clav:A['clav'+s],clavMax:A['clavMax'+s]})};
      if(A.only!=='R')one('L',.05,A.alL??34,A.strL??-14);if(A.only!=='L')one('R',.128,A.alR??36,A.strR??-6);
      o.club={p:b,d,c,e};
    }
    const rel=(s,p,f,pn,x)=>{const P0=v3(...p).applyQuaternion(Qt).add(ch),ff=v3(...f).normalize().applyQuaternion(Qt),pp=perp(v3(...pn).applyQuaternion(Qt),ff),sg=s==='L'?1:-1,rr=pp.clone().cross(ff).multiplyScalar(sg);
      o[s]=Object.assign({p:P0,q:handQ(s,ff,rr,pp)},x)};
    const M=A.kind==='cross'?{L:[[-.045,.075,.215],[-1,.22,-.12],[0,-.1,-1],{pole:[.7,-.75,.35],clav:.25}],R:[[.045,.055,.235],[1,.22,-.12],[0,-.1,-1],{pole:[-.7,-.75,.35],clav:.25}]}:A.rel||{};
    for(const s of ['L','R'])if(!o[s]&&M[s])rel(s,...M[s]);
    for(const s of ['L','R'])if(!o[s])rel(s,...(s==='L'?[[.24,-.46,.05],[.05,-1,.1],[-1,0,0],{pole:[.4,-.1,-1]}]:[[-.24,-.46,.05],[-.05,-1,.1],[1,0,0],{pole:[-.4,-.1,-1]}]));
    return o;
  }
}
/** 두 자세 사이 */
export function mix(a,b,t){
  if(typeof a==='number'&&typeof b==='number')return a+(b-a)*t;
  if(Array.isArray(a)&&Array.isArray(b))return a.map((x,i)=>mix(x,b[i],t));
  if(a&&b&&typeof a==='object'&&typeof b==='object'){const o={};for(const k of new Set([...Object.keys(a),...Object.keys(b)]))o[k]=k in a&&k in b?mix(a[k],b[k],t):(k in a?a[k]:b[k]);return o}
  return t<.5?a:b;
}
