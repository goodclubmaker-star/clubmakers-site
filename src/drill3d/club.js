import * as T from 'three';
const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const tube=(a,b,r1,r2,m,seg=18)=>{const g=new T.CylinderGeometry(r2,r1,a.distanceTo(b),seg,1),o=new T.Mesh(g,m);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(v3(0,1,0),b.clone().sub(a).normalize());o.castShadow=true;return o};
/** 7번 아이언(길이 37인치). 로컬 좌표: 그립 끝이 원점, -Y 가 헤드 쪽, +X 가 페이스가 보는 쪽(목표), +Z 가 토우 쪽 */
export function iron(len=.94,lie=62.5,loft=34){
  const g=new T.Group(),steel=new T.MeshStandardMaterial({color:'#9aa0a3',metalness:.75,roughness:.32}),head=new T.MeshStandardMaterial({color:'#8d9396',metalness:.7,roughness:.38}),rub=new T.MeshStandardMaterial({color:'#2b2a28',roughness:.9}),fer=new T.MeshStandardMaterial({color:'#161514',roughness:.4});
  g.add(tube(v3(0,0,0),v3(0,-.265,0),.0128,.0092,rub));g.add(tube(v3(0,-.265,0),v3(0,-(len-.075),0),.0072,.0048,steel));g.add(tube(v3(0,-(len-.075),0),v3(0,-(len-.05),0),.0052,.0068,fer));
  g.add(tube(v3(0,-(len-.05),0),v3(0,-(len-.004),0),.0068,.0072,head));
  // 블레이드: 힐에서 토우로 넓어지는 모양. 샤프트 축에서 라이각만큼 눕힌다
  const s=new T.Shape();s.moveTo(-.006,.004);s.lineTo(.066,-.004);s.quadraticCurveTo(.083,-.004,.084,.012);s.lineTo(.083,.046);s.quadraticCurveTo(.080,.058,.066,.055);s.lineTo(.010,.030);s.quadraticCurveTo(-.004,.026,-.008,.016);s.closePath();
  const eg=new T.ExtrudeGeometry(s,{depth:.0095,bevelEnabled:true,bevelThickness:.0018,bevelSize:.0016,bevelSegments:2,curveSegments:10});eg.translate(0,0,-.005);
  const bl=new T.Mesh(eg,head);bl.castShadow=true;
  const hold=new T.Group();hold.position.set(0,-len+.004,0);
  // 모양의 x(힐→토우)를 +Z 로, y(위)를 샤프트 반대쪽으로, 두께를 X 로
  bl.rotation.y=-Math.PI/2;                      // 모양 x → +Z
  const tilt=new T.Group();tilt.add(bl);tilt.rotation.x=(90-lie)*Math.PI/180*1.0;   // 솔이 지면과 나란하게
  const lo=new T.Group();lo.add(tilt);lo.rotation.set(0,0,0);bl.rotation.z=0;bl.rotateX(0);
  bl.rotateX(0);tilt.rotation.order='XYZ';
  bl.geometry.rotateX(loft*Math.PI/180);          // 로프트: 페이스가 위를 본다
  hold.add(lo);g.add(hold);g.userData.len=len;return g;
}
export function placeClub(o,c){ // c:{p,d,c,e}
  const m=new T.Matrix4().makeBasis(c.c,c.d.clone().negate(),c.e.clone());o.position.copy(c.p);o.quaternion.setFromRotationMatrix(m);
}
