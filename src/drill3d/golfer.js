// 셔츠 골퍼: 스윙공작소 앱의 3D 골퍼(swing-ios native/engine-v2/drill3d)와 같은 모델이다. 옷 끝단과 모자 이음새, 팔 결만 큰 화면에 맞게 다듬었다
// 뼈 계산은 engine.js 가 하고 여기서는 옷과 몸을 입히고, 볼 곳을 주황으로 칠하고, 드릴 도구를 놓는다
// 좌표: 골퍼가 +Z(공)를 보고, +X 가 목표, +Y 가 위
import * as T from 'three';
import {Man} from './engine.js';
import {iron, placeClub} from './club.js';
const v3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const HI = '#f0a02e', PROP = '#cf4524', WALL = '#93c9ae';

/** 자료 한 덩어리를 받아 푼다. tick 은 받은 바이트 수 */
export async function loadGolfer(url = './golfer.json', tick) {
  const r = await fetch(url); if (!r.ok) throw new Error('골퍼 자료를 받지 못했습니다.');
  let text; if (tick && r.body?.getReader) { const rd = r.body.getReader(), parts = []; let n = 0; for (;;) { const {done, value} = await rd.read(); if (done) break; parts.push(value); n += value.length; tick(n); } text = await new Blob(parts).text(); } else text = await r.text();
  const j = JSON.parse(text), s = atob(j.bin), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); j.buf = u.buffer; delete j.bin; return j;
}

/** 천과 살: 점마다 색과 틈새 그늘. 볼 곳(골반·왼다리·오른다리·팔)은 또렷한 선으로 주황을 칠한다 */
function cloth(on, pelvis) {
  const m = new T.MeshStandardMaterial({vertexColors: true, roughness: .78, metalness: 0, side: T.DoubleSide});
  m.onBeforeCompile = s => {
    s.uniforms.uOn = on; s.uniforms.uHi = {value: new T.Color(HI)};
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part;varying vec3 vRest;varying float vPart;varying float vAo;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvRest=position;vPart=part;vAo=vColor.a;vColor=vec4(pow(vColor.rgb,vec3(2.2)),1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vRest;varying float vPart;varying float vAo;uniform vec4 uOn;uniform vec3 uHi;
float edge(float a,float x){float w=max(fwidth(x),1e-5);return smoothstep(a-w,a+w,x);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{float on=0.;if(vPart>1.5&&vPart<2.5){float up=edge(${pelvis.toFixed(3)},vRest.y),left=edge(0.,vRest.x);on=uOn.x*up+mix(uOn.z,uOn.y,left)*(1.-up);}else if(vPart>5.5&&vPart<7.5)on=uOn.w;diffuseColor.rgb=mix(diffuseColor.rgb,uHi,on);}`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vAo;reflectedLight.indirectSpecular*=vAo;reflectedLight.directDiffuse*=mix(1.,vAo,.30);');
  };
  return m;
}
export class Golfer {
  constructor(data) {
    const man = this.man = new Man({...data.rig, g: null}, {cap: null}); this.group = man.group; this.on = {value: new T.Vector4()};
    this.skel = new T.Skeleton(man.bones, man.rest.map(r => new T.Matrix4().makeTranslation(-r.x, -r.y, -r.z))); const mat = cloth(this.on, data.pelvis);
    const add = n => { const o = new T.SkinnedMesh(this.geo(data, n), mat); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; man.mesh.add(o); o.bind(this.skel, new T.Matrix4()); return o; };
    this.main = add('main'); this.grip = add('grip'); this.flat = add('flat'); this.club = iron(); this.club.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); this.group.add(this.club);
  }
  geo({buf, sets}, n) {
    const m = sets[n], q = new Uint16Array(buf, m.pos, m.n * 3), p = new Float32Array(m.n * 3), nn = new Int8Array(buf, m.nor, m.n * 4), g = new T.BufferGeometry(), part = new Uint8Array(m.n); for (let i = 0; i < p.length; i++) { const k = i % 3; p[i] = m.lo[k] + (m.hi[k] - m.lo[k]) * q[i] / 65535; } for (let i = 0; i < m.n; i++) part[i] = nn[i * 4 + 3];
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(nn, 4, true)); g.setAttribute('part', new T.BufferAttribute(part, 1)); g.setAttribute('color', new T.BufferAttribute(new Uint8Array(buf, m.col, m.n * 4), 4, true)); g.setIndex(new T.BufferAttribute(new Uint16Array(buf, m.idx, m.f * 3), 1));
    g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(buf, m.si, m.n * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(buf, m.sw, m.n * 4), 4, true)); return g;
  }
  /** 볼 곳: pelvis, legL, legR, arms */
  paint(...k) { this.on.value.set(...['pelvis', 'legL', 'legR', 'arms'].map(n => +k.includes(n))); }
  pose(P) { this.man.at.club = null; this.man.pose(P); const c = this.man.at.club, open = P.arms.kind !== 'club'; this.club.visible = !!c; if (c) placeClub(this.club, c); this.grip.visible = !open; this.flat.visible = open; return this; }
  pos(n) { return this.man.pos(n); }
}

// ── 드릴마다 볼 곳, 처음 보는 쪽, 공을 맞히는 때(초), 화면에 담을 자리 [폭, 위, 아래, 가운데] (m)
export const DRILL = {
  'MS-24': {on: ['pelvis', 'legL'], view: 'front', hit: 1.88, box: [1.84, 2.02, -.17, -.02]},
  'MS-28': {on: ['pelvis', 'legL', 'legR'], view: 'front', hit: 3.17, box: [1.88, 2.02, -.17, -.24]},
  'MS-12': {on: ['pelvis'], view: 'front', box: [1.30, 1.76, -.07, 0]},
  'MS-13': {on: ['pelvis', 'legL', 'legR'], view: 'front', box: [1.80, 2.02, -.17, -.14]},
  'MS-17': {on: ['arms'], view: 'front', hit: 2.318, box: [2.28, 1.80, -.17, -.02]},
  'MS-26': {on: ['pelvis'], view: 'side', box: [1.30, 1.76, -.07, 0], wall: -.220},
};
const envs = new WeakMap();
/** 부드러운 상자 조명 몇 개로 만든 주변광 */
function studio(r) {
  if (envs.has(r)) return envs.get(r); const s = new T.Scene(), put = (w, h, x, y, z, c, k) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = new T.Color('#bccbc3'); put(30, 30, 0, -6, 0, '#dfe9e3', .85); put(9, 8, 6, 8, 8, '#ffffff', 5.2); put(8, 7, -9, 5, 5, '#f2f7f4', 1.9); put(7, 4, -3, 8, -8, '#ffffff', 1.7);
  const g = new T.PMREMGenerator(r), t = g.fromScene(s, .06).texture; g.dispose(); envs.set(r, t); return t;
}
export function golferSet(renderer, data, BALL) {
  const s = new T.Scene(), turn = new T.Group(), man = new Golfer(data), std = (color, o = {}) => new T.MeshStandardMaterial({color, roughness: .62, ...o}), put = m => { m.castShadow = m.receiveShadow = true; turn.add(m); return m; };
  s.environment = studio(renderer); s.environmentIntensity = .95; s.add(turn); turn.add(man.group);
  const sun = new T.DirectionalLight('#fffaf2', 2.0); sun.position.set(2.5, 4.8, 3.4); sun.target.position.set(0, .7, 0); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); sun.shadow.radius = 7; sun.shadow.blurSamples = 14; sun.shadow.bias = -.0006; sun.shadow.normalBias = .012; Object.assign(sun.shadow.camera, {left: -1.75, right: 1.75, top: 1.75, bottom: -1.55, near: 1, far: 12}); s.add(sun, sun.target);
  const fill = new T.DirectionalLight('#eef6f2', .6); fill.position.set(-3.4, 2, 2.8); const back = new T.DirectionalLight('#ffffff', .8); back.position.set(-1.8, 3, -2.6); s.add(fill, back);
  const floor = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({color: '#24473a', opacity: .24})); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; s.add(floor);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 4, 64, 64, 62); g.addColorStop(0, 'rgba(24,52,42,.55)'); g.addColorStop(.45, 'rgba(24,52,42,.24)'); g.addColorStop(1, 'rgba(24,52,42,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const tex = new T.CanvasTexture(c), blot = (w, h) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({map: tex, transparent: true, depthWrite: false})); m.rotation.x = -Math.PI / 2; m.position.y = .002; m.renderOrder = -1; turn.add(m); return m; };
  const feet = {L: blot(.26, .44), R: blot(.26, .44)}, dot = blot(.10, .10);
  // 도구
  const home = v3(...BALL), ball = put(new T.Mesh(new T.SphereGeometry(.0214, 28, 18), std('#ffffff', {roughness: .45}))), prop = std(PROP, {roughness: .6}), hue = std(HI, {roughness: .6}), soft = put(new T.Mesh(new T.SphereGeometry(1, 32, 22), prop));
  const band = put(new T.Mesh(new T.BufferGeometry(), std(PROP, {roughness: .7, side: T.DoubleSide}))); band.frustumCulled = false;
  const stick = new T.Mesh(new T.CapsuleGeometry(.0105, 1.02, 6, 14), hue); stick.rotation.z = Math.PI / 2; stick.castShadow = true; const hold = new T.Group(); hold.add(stick); hold.position.set(0, -.025, .172); man.man.bones[0].add(hold);
  const wall = new T.Mesh(new T.BoxGeometry(1.24, 1.62, .012), new T.MeshStandardMaterial({color: WALL, roughness: .5, transparent: true, opacity: .55})); wall.position.set(0, .81, DRILL['MS-26'].wall - .006); turn.add(wall);
  const flat = pts => { const q = new T.Shape(); pts.forEach(([a, b], i) => q[i ? 'lineTo' : 'moveTo'](a, -b)); const m = new T.Mesh(new T.ShapeGeometry(q), new T.MeshBasicMaterial({color: HI, polygonOffset: true, polygonOffsetFactor: -2})); m.rotation.x = -Math.PI / 2; m.position.y = .004; turn.add(m); return m; };
  const print = flat(Array.from({length: 48}, (_, i) => { const t = Math.PI * 2 * i / 48, c2 = Math.cos(t), s2 = Math.sin(t), k = Math.min(1, Math.max(0, c2 + .2)), r = .045 + .011 * k * k * (3 - 2 * k), p = r * s2, q = (c2 > 0 ? .140 : .080) * c2 + .062, a = 18 * Math.PI / 180; return [.225 + p * Math.cos(a) + q * Math.sin(a), -p * Math.sin(a) + q * Math.cos(a)]; }));
  const arrow = flat([[0, .016], [.12, .016], [.12, .044], [.185, 0], [.12, -.044], [.12, -.016], [0, -.016]].map(([a, b]) => [a - .02, b + .275]));
  function wrap() {                                                       // 두 허벅지를 감는 밴드
    // 바짓가랑이 가운데는 뼈보다 앞으로 1.1cm, 안쪽으로 1.3cm 치우쳐 있고 반지름은 8.3cm 다(재어 본 값)
    const P = q => man.pos('upperleg01.' + q).clone().lerp(man.pos('lowerleg01.' + q), .80).add(v3(q === 'L' ? -.0133 : .0133, 0, .0105).applyQuaternion(man.man.quat('upperleg02.' + q))), L = P('L'), R = P('R'), A = q => man.pos('upperleg01.' + q).clone().sub(man.pos('lowerleg01.' + q)).normalize(), nL = A('L'), nR = A('R'), n = nL.clone().add(nR).normalize(), x2 = L.clone().sub(R), len = x2.length(); x2.addScaledVector(n, -x2.dot(n)).normalize(); const y = n.clone().cross(x2), r = .092, mid = L.clone().add(R).multiplyScalar(.5), p = [], idx = [], N = 84, per = 2 * len + 2 * Math.PI * r;
    for (let i = 0; i <= N; i++) { const q = per * (i % N) / N; let a, b; if (q < len) { a = -len / 2 + q; b = r; } else if (q < len + Math.PI * r) { const e = (q - len) / r; a = len / 2 + r * Math.sin(e); b = r * Math.cos(e); } else if (q < 2 * len + Math.PI * r) { a = len / 2 - (q - len - Math.PI * r); b = -r; } else { const e = (q - 2 * len - Math.PI * r) / r; a = -len / 2 - r * Math.sin(e); b = -r * Math.cos(e); } const k = Math.min(1, Math.max(0, a / len + .5)), w = mid.clone().addScaledVector(x2, a).addScaledVector(y, -b - .006 * k * Math.max(0, b / r) + .008 * (1 - k) * Math.max(0, -b / r)), up = nR.clone().lerp(nL, k * k * (3 - 2 * k)).normalize(); for (const h of [-.026, .026]) { const e = w.clone().addScaledVector(up, h); p.push(e.x, e.y, e.z); } }   // 띠의 결은 그쪽 허벅지를 따라 눕는다
    for (let i = 0; i < N; i++) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1); } const g2 = band.geometry; g2.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g2.setIndex(idx); g2.computeVertexNormals();
  }
  const o = {s, turn, man, ball, floor, id: null, club: man.club,
    /** 느린 기기: 그림자를 작게 그린다 */
    lite() { const w = sun.shadow; w.mapSize.set(1024, 1024); w.blurSamples = 8; for (const k of ['map', 'mapPass']) { w[k]?.dispose(); w[k] = null; } },
    /** 드릴마다 볼 곳과 도구를 정한다 */
    dress(id) { o.id = id; const d = DRILL[id]; man.paint(...(d?.on || [])); hold.visible = id === 'MS-12'; band.visible = id === 'MS-13'; soft.visible = id === 'MS-17'; wall.visible = id === 'MS-26'; print.visible = arrow.visible = id === 'MS-24'; ball.visible = dot.visible = !!man.club && !!d && !['MS-12', 'MS-26'].includes(id); },
    /** 자세를 바꾼 뒤 도구를 따라 옮긴다 */
    follow(t) {
      const id = o.id, hit = DRILL[id]?.hit, f = hit ? t - hit : -1; for (const q of ['L', 'R']) { const a = man.pos('foot.' + q), b = man.pos('toe.' + q), up = Math.max(0, a.y - .085); feet[q].position.set(a.x * .45 + b.x * .55, .002, a.z * .45 + b.z * .55); feet[q].rotation.z = Math.atan2(b.x - a.x, b.z - a.z); feet[q].material.opacity = Math.max(.25, 1 - up * 6); }
      if (f > 0) ball.position.set(home.x + 15 * f, home.y + 5 * f, home.z); else ball.position.copy(home); ball.visible = dot.visible = !!id && !['MS-12', 'MS-26'].includes(id) && f < .3; dot.position.set(ball.position.x, .002, ball.position.z); if (f > 0) dot.visible = false;
      if (id === 'MS-24') { print.visible = t < 1.46; arrow.visible = t < 1.40; }
      if (id === 'MS-13') wrap();
      if (id === 'MS-17') { const a = man.pos('lowerarm01.L').clone().lerp(man.pos('wrist.L'), .30), z = man.pos('lowerarm01.R').clone().lerp(man.pos('wrist.R'), .30), d = a.distanceTo(z); soft.position.copy(a).lerp(z, .5); soft.scale.setScalar(Math.max(.02, d / 2 - .040)); }
    }};
  o.dress(null); return o;
}
