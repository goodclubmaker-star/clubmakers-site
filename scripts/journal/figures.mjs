#!/usr/bin/env node
// 일지 그림 만들기 — 그래프와 작업시트 이미지.
//   npm i --no-save playwright-core && node scripts/journal/figures.mjs 그림.json
// 그림.json: { "slug": "2026-..", "figures": [ {...} ] }
//   그래프   { file, type:"line"|"bar", title, sub, foot?, cols:[], min, max, ticks:[], sw?:true, series:[{name?, values:[]}] }
//            sw:true 면 values 는 "D0.5" 같은 스윙웨이트. 막대는 min 을 0 으로.
//   작업시트 { file, type:"sheet", title, club, date, cols:[], rows:[{label, cells:[]}], points?:[], grips?:[], last?:true }
//   곡선     { file, type:"curves", title, sub, foot, kind, xlabel, ylabel, x:[min,max], y:[min,max], xticks:[[값,글자]], yticks:[값],
//              lines:[{ name, seg:"pelvis|thorax|arm|club"(또는 color), dash?, points:[[x,y],…], label?:[x,y] }], marks?:[[x,글자]], bands?:[[x0,x1,글자]] }
//   그림     { file, type:"svg", title, sub, foot, kind, body:"<svg 안쪽 요소>" }  1200x800, 본문은 y 170~740 안에 그린다. 화살표는 marker-end="url(#a)"
//   kind 는 "논문 수치" | "논문 재구성" | "설명용" — 오른쪽 위에 표시된다.
import { mkdirSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(import.meta.dirname, '../..');
const { slug, figures } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (!/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(slug)) throw new Error('slug 형식: 2026-01-02-영문-소문자');
const OUT = path.join(ROOT, 'public/images/journal', slug);
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const GREEN = '#0F7F5A', OCHRE = '#B07A1E';
const SANS = "'Noto Sans CJK KR','Noto Sans KR',sans-serif";
const swNum = (v) => (v.charCodeAt(0) - 65) * 10 + Number(v.slice(1));
const swText = (n) => String.fromCharCode(65 + Math.floor(n / 10)) + +(n % 10).toFixed(1);

function chart(f) {
  const W = 1200, L = 90, R = 60, T = 230, B = 690;
  const num = (v) => (f.sw ? swNum(String(v)) : Number(v));
  const min = num(f.min), max = num(f.max), n = f.cols.length, two = f.series.length > 1;
  if (f.type === 'bar' && min !== 0) throw new Error('막대그래프는 0에서 시작해야 합니다');
  if (f.series.length > 2) throw new Error('계열은 두 개까지');
  for (const s of f.series) {
    if (s.values.length !== n) throw new Error(`${f.file}: 값 개수가 항목 수와 다릅니다`);
    for (const v of s.values) if (!(num(v) >= min && num(v) <= max)) throw new Error(`${f.file}: ${v} 가 축 범위를 벗어납니다`);
  }
  const COLORS = two ? [OCHRE, GREEN] : [GREEN]; // 두 계열이면 앞이 '전', 뒤가 '후'
  const x = (i) => L + 70 + (W - L - R - 120) * (n > 1 ? i / (n - 1) : 0.5);
  const y = (v) => B - ((v - min) / (max - min)) * (B - T);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" font-family="${SANS}" fill="#0F0F0E"><rect width="1200" height="800" fill="#FAFAF6"/><rect width="1200" height="10" fill="#0F2922"/><text x="60" y="90" font-size="42" font-weight="700" font-family="'Noto Serif CJK KR',serif">${esc(f.title)}</text><text x="60" y="138" font-size="25" fill="#6B6B64">${esc(f.sub)}</text>`;
  for (const t of f.ticks) s += `<line x1="${L}" x2="${W - R}" y1="${y(num(t))}" y2="${y(num(t))}" stroke="#DEDDD3"/><text x="${L - 12}" y="${y(num(t)) + 8}" text-anchor="end" font-size="22" fill="#6B6B64">${f.sw ? swText(num(t)) : t}</text>`;
  if (two) { let lx = 70; f.series.forEach((q, k) => { s += `<circle cx="${lx}" cy="180" r="9" fill="${COLORS[k]}"/><text x="${lx + 18}" y="188" font-size="24">${esc(q.name)}</text>`; lx += 60 + q.name.length * 24; }); }
  f.series.forEach((q, k) => {
    const vs = q.values.map(num);
    if (f.type === 'line') s += `<polyline fill="none" stroke="${COLORS[k]}" stroke-width="3" points="${vs.map((v, i) => `${x(i)},${y(v)}`).join(' ')}"/>`;
    const upper = !two || vs.reduce((a, b) => a + b, 0) >= f.series[1 - k].values.map(num).reduce((a, b) => a + b, 0);
    vs.forEach((v, i) => {
      if (f.type === 'bar') {
        const w = two ? 34 : 56, x0 = x(i) + (two ? (k ? 2 : -w - 2) : -w / 2), h = v === 0 ? 0 : Math.max(B - y(v), 5);
        if (h) s += `<path d="M${x0} ${B}v${4 - h}q0 -4 4 -4h${w - 8}q4 0 4 4v${h - 4}z" fill="${COLORS[k]}"/>`;
        s += `<text x="${x0 + w / 2}" y="${B - h - 10}" text-anchor="middle" font-size="${two ? 20 : 24}">${esc(q.values[i])}</text>`;
      } else s += `<circle cx="${x(i)}" cy="${y(v)}" r="9" fill="${COLORS[k]}" stroke="#FAFAF6" stroke-width="2"/><text x="${x(i)}" y="${y(v) + (upper ? -20 : 36)}" text-anchor="middle" font-size="25" font-weight="600">${esc(q.values[i])}</text>`;
    });
  });
  f.cols.forEach((c, i) => { s += `<text x="${x(i)}" y="${B + 38}" text-anchor="middle" font-size="25">${esc(c)}</text>`; });
  return s + `<text x="60" y="775" font-size="20" fill="#6B6B64">${esc(f.foot || '골프채공작소 작업시트 실측')}</text></svg>`;
}

const SEG = { pelvis: '#C0392B', thorax: '#1E8449', arm: '#1F5FA8', club: '#D9730D' };
const KINDS = ['논문 수치', '논문 재구성', '설명용'];
function frame(f, inner) {
  if (!KINDS.includes(f.kind)) throw new Error(`${f.file}: kind 는 ${KINDS.join(' | ')} 중 하나`);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800" font-family="${SANS}" fill="#0F0F0E"><defs><marker id="a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs><rect width="1200" height="800" fill="#FAFAF6"/><rect width="1200" height="10" fill="#0F2922"/><text x="60" y="84" font-size="40" font-weight="700" font-family="'Noto Serif CJK KR',serif">${esc(f.title)}</text><text x="60" y="130" font-size="24" fill="#6B6B64">${esc(f.sub)}</text><rect x="${1140 - f.kind.length * 22 - 28}" y="106" width="${f.kind.length * 22 + 28}" height="38" rx="19" fill="${f.kind === '설명용' ? '#F3E3C3' : '#D8EBE2'}"/><text x="1126" y="132" text-anchor="end" font-size="20" font-weight="600">${esc(f.kind)}</text>${inner}<text x="60" y="778" font-size="19" fill="#6B6B64">${esc(f.foot)}</text></svg>`;
}
function curves(f) {
  const L = 130, R = 190, T = 190, B = 670, [x0, x1] = f.x, [y0, y1] = f.y;
  const X = (v) => L + ((v - x0) / (x1 - x0)) * (1200 - L - R), Y = (v) => B - ((v - y0) / (y1 - y0)) * (B - T);
  let s = '';
  for (const [a, b, t] of f.bands || []) s += `<rect x="${X(a)}" y="${T}" width="${X(b) - X(a)}" height="${B - T}" fill="#EDE8DA"/><text x="${(X(a) + X(b)) / 2}" y="${T + 26}" text-anchor="middle" font-size="19" fill="#6B6B64">${esc(t)}</text>`;
  for (const t of f.yticks) s += `<line x1="${L}" x2="${1200 - R}" y1="${Y(t)}" y2="${Y(t)}" stroke="${t === 0 ? '#8A8A82' : '#DEDDD3'}"/><text x="${L - 12}" y="${Y(t) + 7}" text-anchor="end" font-size="20" fill="#6B6B64">${t}</text>`;
  for (const [v, t] of f.xticks) s += `<text x="${X(v)}" y="${B + 32}" text-anchor="middle" font-size="20" fill="#6B6B64">${esc(t)}</text>`;
  for (const [v, t] of f.marks || []) s += `<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${B}" stroke="#0F0F0E" stroke-dasharray="6 6"/><text x="${X(v)}" y="${T - 10}" text-anchor="middle" font-size="20" font-weight="600">${esc(t)}</text>`;
  for (const l of f.lines) {
    const c = SEG[l.seg] || l.color; if (!c) throw new Error(`${f.file}: ${l.name} 의 색이 없습니다`);
    for (const [a, b] of l.points) if (a < x0 || a > x1 || b < y0 || b > y1) throw new Error(`${f.file}: ${l.name} 이 축을 벗어납니다`);
    s += `<polyline fill="none" stroke="${c}" stroke-width="4" stroke-linejoin="round" ${l.dash ? 'stroke-dasharray="12 8"' : ''} points="${l.points.map(([a, b]) => `${X(a)},${Y(b)}`).join(' ')}"/>`;
    const [a, b] = l.label || l.points.at(-1);
    s += `<text x="${X(a) + 12}" y="${Y(b) + 7}" font-size="22" font-weight="700" fill="${c}" stroke="#FAFAF6" stroke-width="5" paint-order="stroke">${esc(l.name)}</text>`;
  }
  s += `<text x="${(L + 1200 - R) / 2}" y="${B + 66}" text-anchor="middle" font-size="21">${esc(f.xlabel)}</text><text transform="translate(44 ${(T + B) / 2}) rotate(-90)" text-anchor="middle" font-size="21">${esc(f.ylabel)}</text>`;
  return frame(f, s);
}

// 굿피팅 작업시트의 '이미지로 저장' 모양. 손님 이름 자리에는 상호가 들어간다.
function sheet(f) {
  const line = 'border-bottom:1px solid #efece5;';
  const row = (r, i) => {
    const hi = f.last && i === f.rows.length - 1;
    if (r.cells.length !== f.cols.length) throw new Error(`${f.file}: '${r.label}' 칸 수가 다릅니다`);
    let td = '';
    for (let c = 0; c < r.cells.length;) {
      let k = c + 1; const v = String(r.cells[c] ?? '');
      while (v.length > 5 && k < r.cells.length && r.cells[k] === r.cells[c]) k++;
      td += `<td colspan="${k - c}" style="${line}padding:10px 3px;text-align:center;font-size:13px;word-break:keep-all">${esc(v)}</td>`; c = k;
    }
    return `<tr style="${hi ? 'background:#fdf4f0' : ''}"><td style="${line}padding:10px 12px;font-size:12px;font-weight:600;background:${hi ? '#FAECE7' : '#faf8f3'};color:${hi ? '#993C1D' : '#5F5E5A'}">${esc(r.label)}</td>${td}</tr>`;
  };
  const box = (t, a) => (a?.length ? `<div style="flex:1;border:1px solid #ece7dd;border-radius:10px;padding:12px 14px;background:#fffaf7"><b style="font-size:11px;color:#993C1D">${t}</b>${a.map((v) => `<div style="font-size:12.5px;line-height:1.7">• ${esc(v)}</div>`).join('')}</div>` : '');
  return `<div style="width:760px;background:#fff;color:#2c2c2a;font-family:${SANS}"><div style="background:#2c2c2a;color:#fff;padding:16px 22px;display:flex;justify-content:space-between"><div style="font-size:17px">Fitting Report<div style="color:#D85A30;font-size:10.5px;margin-top:3px">THE CLUBMAKERS · since 1985</div></div><div style="text-align:right;font-size:15px">골프채공작소<div style="color:#B4B2A9;font-size:10.5px;margin-top:3px">${esc(f.date)} · 공작소장 채기웅</div></div></div><div style="padding:20px 22px"><div style="margin-bottom:16px;font-size:14px"><span style="background:#FAECE7;color:#993C1D;font-size:11px;font-weight:700;padding:4px 10px;border-radius:4px;margin-right:10px">${esc(f.club)}</span>${esc(f.title)}</div><table style="border-collapse:collapse;width:100%;table-layout:fixed"><tr><th style="width:124px;text-align:left;padding:9px 12px;font-size:13px;background:#faf8f3;border-bottom:2px solid #D85A30">항목</th>${f.cols.map((c) => `<th style="padding:9px 3px;font-size:13px;border-bottom:2px solid #D85A30">${esc(c)}</th>`).join('')}</tr>${f.rows.map(row).join('')}</table>${f.points?.length || f.grips?.length ? `<div style="display:flex;gap:12px;margin-top:20px">${box('제작 포인트', f.points)}${box('그립', f.grips)}</div>` : ''}</div><div style="border-top:1px solid #efece5;text-align:center;padding:12px;font-size:12px;font-weight:600">골프채공작소 <span style="color:#B4B2A9;font-weight:400">· CLUBMAKERS</span></div></div>`;
}

function browserPath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  const base = process.env.PLAYWRIGHT_BROWSERS_PATH || '/opt/pw-browsers';
  if (existsSync(base)) for (const d of readdirSync(base).filter((d) => /^chromium-\d/.test(d)))
    for (const s of ['chrome-linux64/chrome', 'chrome-linux/chrome']) if (existsSync(path.join(base, d, s))) return path.join(base, d, s);
  return ['/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
}
const b = await chromium.launch({ executablePath: browserPath() });
mkdirSync(OUT, { recursive: true });
for (const f of figures) {
  if (!/^\d\d-[a-z0-9-]+\.jpg$/.test(f.file)) throw new Error('file 형식: 01-이름.jpg');
  const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: f.type === 'sheet' ? 2 : 1.25 });
  await p.setContent(`<body style="margin:0"><div id="f" style="display:inline-block;vertical-align:top;line-height:${f.type === 'sheet' ? 1.35 : 0}">${f.type === 'sheet' ? sheet(f) : f.type === 'curves' ? curves(f) : f.type === 'svg' ? frame(f, f.body) : chart(f)}</div>`);
  await p.locator('#f').screenshot({ path: path.join(OUT, f.file), type: 'jpeg', quality: 88 });
  await p.close();
  console.log(`/images/journal/${slug}/${f.file}`);
}
await b.close();
