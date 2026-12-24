// 드릴 무대의 단추와 불러오기. 3D 묶음(약 1MB)은 무대가 화면 가까이 왔을 때만 받는다
// - 3D가 안 되거나 받지 못하면 같은 동작을 찍은 영상으로 바꾼다. 그것도 안 되면 그림과 글이 남는다
// - 데이터 절약 모드에서는 단추를 누른 다음에 받는다. 움직임 줄이기 설정이면 멈춘 채로 연다
const SRC = '/drill3d/stage.v1.js';
type Show = { pick(id: string): string | void; view(v: string): void; play(on: boolean): void; speed(k: number): void; seek(k: number): void; seekTo(s: number): void; run(on: boolean): void; redraw(): void };
type Film = { id: string; name: string; src: string; poster: string; at: number[] };
const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const NORMAL = 0.6, SLOW = 0.25;

/** 같은 단추로 움직이는 영상판 */
function videoShow(stage: HTMLElement, films: Film[], onTime: (t: number, dur: number) => void, onFirst: () => void): Show {
  const v = document.createElement('video'); let on = false, playing = !still, raf = 0, rate = 1;
  v.muted = v.loop = v.playsInline = true; v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.className = 'ds-video'; v.setAttribute('aria-hidden', 'true'); stage.querySelector('canvas')!.before(v);
  const go = () => { v.playbackRate = rate; if (on && playing) v.play().catch(() => {}); else v.pause(); };
  const tick = () => { if (v.duration) onTime(v.currentTime, v.duration); raf = on ? requestAnimationFrame(tick) : 0; };
  v.addEventListener('loadeddata', onFirst);
  return {
    // 아이폰은 나눠 받기(Range)를 지원하는 서버의 영상만 바로 틀 수 있어, 통째로 받은 뒤 튼다
    pick(id) { const f = films.find((x) => x.id === id)!; fetch(f.src).then((r) => (r.ok ? r.blob() : Promise.reject(r.status))).then((b) => { v.src = URL.createObjectURL(b); go(); }).catch(() => { v.remove(); }); },
    view() {}, play(x) { playing = x; go(); }, speed(k) { rate = k === SLOW ? 0.5 : 1; v.defaultPlaybackRate = v.playbackRate = rate; },
    seek(k) { if (v.duration) v.currentTime = k * v.duration * 0.999; }, seekTo(s) { v.currentTime = s; },
    run(x) { on = x; go(); if (on && !raf) raf = requestAnimationFrame(tick); }, redraw() {},
  };
}

function setup(box: HTMLElement) {
  const $ = <E extends HTMLElement>(q: string) => box.querySelector<E>(q)!, all = <E extends HTMLElement>(q: string) => [...box.querySelectorAll<E>(q)];
  const films: Film[] = JSON.parse(box.dataset.films!), stage = $('.ds-stage'), canvas = $<HTMLCanvasElement>('canvas'), img = $<HTMLImageElement>('.ds-stage img'), wait = $('.ds-wait'), hint = $('.ds-hint');
  const seek = $<HTMLInputElement>('.ds-seek input'), playB = $<HTMLButtonElement>('.ds-play'), slowB = $<HTMLButtonElement>('.ds-slow'), openB = $<HTMLButtonElement>('.ds-open'), picks = all<HTMLButtonElement>('[data-pick]'), views = all<HTMLButtonElement>('[data-view]');
  let show: Show | null = null, film = films[0], playing = !still, slow = false, visible = false, asked = false, step = -1;

  const lines = () => [...box.querySelectorAll<HTMLElement>(`[data-panel="${film.id}"] .ds-steps button`)];
  const onTime = (t: number, dur: number) => {
    let n = 0; film.at.forEach((s, i) => { if (t >= s - 0.001) n = i; });
    if (n !== step) { step = n; lines().forEach((l, i) => (i === n ? l.setAttribute('aria-current', 'step') : l.removeAttribute('aria-current'))); }
    if (playing || document.activeElement !== seek) seek.value = String(Math.round((t / dur) * 1000));
  };
  const onFirst = () => { box.classList.add('is-ready'); wait.hidden = true; };
  const setPlay = (x: boolean) => { playing = x; playB.textContent = x ? '멈춤' : '재생'; show?.play(x); };
  const face = (v: string) => views.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === v)));

  function pick(id: string) {
    film = films.find((f) => f.id === id) ?? films[0]; step = -1;
    picks.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pick === film.id)));
    all('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== film.id; });
    canvas.setAttribute('aria-label', `${film.name} 동작. 좌우 화살표 키를 누르면 돌아갑니다`);
    if (!box.classList.contains('is-ready')) { img.src = film.poster; img.alt = `${film.name} 동작`; }
    face(show?.pick(film.id) || '');
    const on = picks.find((b) => b.dataset.pick === film.id), row = on?.parentElement; if (on && row && row.scrollWidth > row.clientWidth) row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
  }

  function start(s: Show) { show = s; s.speed(slow ? SLOW : NORMAL); s.play(playing); face(s.pick(film.id) || ''); s.run(visible); box.classList.add('has-show'); }
  function toVideo() { if (box.classList.contains('is-video')) return; box.classList.remove('is-ready'); box.classList.add('is-video'); hint.hidden = true; canvas.hidden = true; wait.hidden = true; show?.run(false); img.src = film.poster; start(videoShow(stage, films, onTime, onFirst)); }
  async function load() {
    if (asked) return; asked = true; openB.hidden = true; wait.hidden = false;
    const say = (k: number) => { wait.textContent = k >= 1 ? '준비하고 있습니다' : `3D를 불러오는 중 ${Math.round(k * 100)}%`; }; say(0);
    try {
      if (!canvas.getContext || !window.WebGL2RenderingContext) throw new Error('3D 안 됨');
      const m = await import(/* @vite-ignore */ SRC);
      start(await m.mount({ box: stage, canvas, tick: say, onTime, onFirst: () => { onFirst(); hint.hidden = false; setTimeout(() => { hint.hidden = true; }, 9000); }, still }));
    } catch { toVideo(); }
  }

  canvas.addEventListener('turned', () => { hint.hidden = true; face(''); });
  canvas.addEventListener('lost', toVideo);
  picks.forEach((b) => b.addEventListener('click', () => { pick(b.dataset.pick!); if (!playing && !still) setPlay(true); }));
  views.forEach((b) => b.addEventListener('click', () => { show?.view(b.dataset.view!); face(b.dataset.view!); }));
  playB.addEventListener('click', () => { load(); setPlay(!playing); });
  slowB.addEventListener('click', () => { slow = !slow; slowB.setAttribute('aria-pressed', String(slow)); show?.speed(slow ? SLOW : NORMAL); });
  seek.addEventListener('input', () => { if (playing) setPlay(false); show?.seek(Number(seek.value) / 1000); });
  box.addEventListener('click', (e) => { const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.ds-steps button'); if (b) { show?.seekTo(film.at[Number(b.dataset.step)]); step = -1; } });
  openB.addEventListener('click', load);
  new ResizeObserver(() => show?.redraw()).observe(stage);

  setPlay(playing);
  const saving = (navigator as unknown as { connection?: { saveData?: boolean } }).connection?.saveData === true;
  if (saving) openB.hidden = false; else new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); load(); } }, { rootMargin: '300px 0px' }).observe(stage);
  new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; show?.run(visible); }, { threshold: 0.05 }).observe(stage);
  // 주소 끝에 #ms-28 처럼 붙여 오면 그 드릴부터 보여 준다
  const go = () => { const id = location.hash.slice(1); if (films.some((f) => f.id === id)) { pick(id); box.scrollIntoView({ block: 'start' }); } };
  window.addEventListener('hashchange', go); go();
}
document.querySelectorAll<HTMLElement>('.ds').forEach(setup);
export {};
