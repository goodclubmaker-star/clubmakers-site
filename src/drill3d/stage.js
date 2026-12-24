// 돌려 보는 드릴 무대. 홈페이지의 /swing-app/drills/, 결점 페이지, 스윙공작소 소개 페이지가 함께 쓴다
// 브라우저는 이 폴더가 아니라 묶어 둔 public/drill3d/stage.v1.js 를 받는다. 고쳤으면 다시 묶는다:
//   저장소 밖의 빈 폴더에서  npm i three@0.187 esbuild
//   npx esbuild <이 폴더>/stage.js --bundle --minify --format=esm --outfile=<저장소>/public/drill3d/stage.v1.js
//   이미 올라간 뒤라면 이름의 번호를 v2 로 올리고 src/scripts/drillStage.ts 의 주소도 같이 바꾼다(브라우저가 옛 파일을 오래 갖고 있다)
import * as T from 'three';
import {Man} from './engine.js';
import {CLIPS, bake} from './clips.js';
import {BALL} from './poses.js';
import {loadGolfer, golferSet, DRILL} from './golfer.js';

const R = Math.PI / 180, FOV = 19, HALF = Math.tan(FOV * R / 2), TILT = .12, TOP = 1.46;
const VIEW = {front: [0, TILT], side: [-90 * R, TILT], back: [180 * R, TILT], top: [0, TOP]};
const SIZE = 1.3e6;                                                       // 골퍼 자료의 대략 크기(풀린 뒤). 불러오는 정도를 보여 줄 때만 쓴다
let data;

/**
 * 무대 하나를 연다. 3D가 안 되는 기기에서는 오류를 던지므로, 부르는 쪽이 영상으로 바꾼다
 *  box      무대가 들어갈 칸            canvas  그릴 자리
 *  tick(k)  내려받은 만큼(0~1)          onTime(초, 길이)  장면이 바뀔 때마다
 *  still    움직임 줄이기 설정           low     아래 단추 줄이 가리는 높이(px)
 */
export async function mount({box, canvas, tick, onTime = () => {}, onFirst = () => {}, still = false, low = 60}) {
  const r = new T.WebGLRenderer({canvas, antialias: true, alpha: true});
  r.setPixelRatio(Math.min(2, devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T.VSMShadowMap; r.toneMapping = T.NeutralToneMapping;
  data ??= loadGolfer(new URL('./golfer.v1.json', import.meta.url), (n) => tick?.(Math.min(1, n / SIZE)));
  const d = await data.catch((e) => { data = null; throw e; });
  const set = golferSet(r, d, BALL), sizer = new Man({...d.rig, g: null}, {cap: null}), baked = {}, eye = new T.PerspectiveCamera(FOV, 1, .1, 60);
  const cam = {yaw: 0, pitch: TILT}; let want = {...cam}, half = false;
  let id = null, t = 0, speed = .6, playing = !still, on = false, last = 0, spin = 0, held = false, first = true, open = 0, dirty = true, lost = false, drag = null, slow = 0, seen = 0;
  const clip = () => baked[id] ??= bake(CLIPS[id], sizer);

  function render(dt) {
    const W = box.clientWidth, H = box.clientHeight, p = r.getPixelRatio(); if (!W || !H) return false;
    if (canvas.width !== Math.round(W * p) || canvas.height !== Math.round(H * p)) r.setSize(W, H, false);
    set.man.pose(clip().at(t)); set.follow(t);
    // 드릴마다 정해 둔 폭과 높이가 다 담기게 물러선다. 가운데는 돌릴 때 몸 쪽으로 옮겨 온다
    const [w0, hi, lo, x0] = DRILL[id].box, h0 = hi - lo, up = Math.min(1, Math.max(0, (cam.pitch - .5) / .9)), w = w0 + (1.75 - w0) * up, h = h0 + (1.75 - h0) * up;
    const dist = Math.max(w / (W / H), h / ((H - low) / H)) / (2 * HALF), cy = (hi + lo) / 2 * (1 - up) - low / 2 / H * 2 * dist * HALF * (1 - up), cx = x0 * Math.cos(cam.yaw), cz = .10 + .18 * up;
    set.turn.rotation.y = -cam.yaw;
    eye.aspect = W / H; eye.updateProjectionMatrix(); eye.position.set(cx, cy + Math.sin(cam.pitch) * dist, cz + Math.cos(cam.pitch) * dist); eye.lookAt(cx, cy, cz);
    r.render(set.s, eye); onTime(t, clip().dur); return true;
  }
  function loop(ms) {
    if (lost || !on) return; requestAnimationFrame(loop); const dt = Math.min(.05, (ms - last) / 1000 || 0); last = ms; if (!id) return;
    if (playing) { t += dt * speed; if (t >= clip().dur) t = 0; dirty = true; }
    if (!held && Math.abs(spin) > .02) { want.yaw += spin * dt; spin *= Math.exp(-3.4 * dt); dirty = true; }
    const ease = open > 0 ? 3.2 : 11; open -= dt;
    for (const k of ['yaw', 'pitch']) { const e = want[k] - cam[k]; if (Math.abs(e) > .0004) { cam[k] += e * Math.min(1, dt * ease); dirty = true; } }
    if (!dirty) return; dirty = false; if (render(dt) && first) { first = false; onFirst(); }
    // 느린 기기: 한 장에 0.036초(초당 28장)가 넘는 일이 이어지면 화면과 그림자의 촘촘함을 낮추고, 그래도 느리면 그림자를 한 장 걸러 그린다
    if (first || dt >= .05 && seen < 8) { seen++; return; } seen++; slow += dt > .036 ? 1 : -.5; if (slow < 0) slow = 0;
    if (slow > 24) { slow = 0; const p = r.getPixelRatio(); if (p > 1) { r.setPixelRatio(Math.max(1, p * .72)); set.lite(); } else half = true; } if (half) { r.shadowMap.autoUpdate = false; if (seen % 2) r.shadowMap.needsUpdate = true; }
  }

  const turned = () => canvas.dispatchEvent(new Event('turned'));
  canvas.addEventListener('pointerdown', (e) => { drag = {x: e.clientX, y: e.clientY, t: e.timeStamp}; held = true; spin = 0; open = 0; canvas.setPointerCapture?.(e.pointerId); });
  canvas.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y, s = Math.max(1, e.timeStamp - drag.t) / 1000;
    want.yaw -= dx * .0095; if (e.pointerType === 'mouse') want.pitch = Math.max(-.04, Math.min(TOP, want.pitch + dy * .005));
    spin = spin * .6 - dx * .0095 / s * .4; drag = {x: e.clientX, y: e.clientY, t: e.timeStamp}; dirty = true; if (dx) turned();
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, (e) => { if (drag && e.timeStamp - drag.t > 90) spin = 0; spin = still ? 0 : Math.max(-7, Math.min(7, spin)); drag = null; held = false; });
  canvas.addEventListener('keydown', (e) => { const k = {ArrowLeft: -.3, ArrowRight: .3}[e.key]; if (k) { want.yaw += k; dirty = true; e.preventDefault(); turned(); } });
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; canvas.dispatchEvent(new Event('lost')); });

  const api = {
    /** 드릴을 고른다. 처음 보는 쪽의 이름을 돌려준다 */
    pick(x) { id = x.toUpperCase(); set.dress(id); t = 0; api.view(DRILL[id].view); return DRILL[id].view; },
    view(v) {
      const [a, pitch] = VIEW[v] ?? VIEW.front, n = Math.round((cam.yaw - a) / (2 * Math.PI)); want = {yaw: a + n * 2 * Math.PI, pitch}; spin = 0; dirty = true;
      if (first) { Object.assign(cam, want); if (!still) { cam.yaw += .62; open = 1.6; } }   // 처음 열 때 살짝 돌며 멈춰, 돌려 볼 수 있다는 것을 알린다
    },
    play(x) { playing = x; dirty = true; },
    speed(x) { speed = x; },
    seek(k) { t = Math.min(.9995, Math.max(0, k)) * clip().dur; dirty = true; },
    seekTo(s) { t = Math.min(clip().dur * .9995, Math.max(0, s)); dirty = true; },
    run(x) { if (x === on) return; on = x; if (on) { last = performance.now(); dirty = true; requestAnimationFrame(loop); } },
    redraw() { dirty = true; },
    /** 영상과 그림을 찍을 때 쓴다: 그 순간 한 장만 그린다 */
    shot(s, dt = 0, yaw, pitch) { if (yaw !== undefined) { cam.yaw = want.yaw = yaw; cam.pitch = want.pitch = pitch ?? TILT; } else Object.assign(cam, want); t = s; first = false; return render(dt) && clip().dur; },
  };
  return api;
}
