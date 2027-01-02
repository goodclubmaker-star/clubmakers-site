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
//   리포트   { file, type:"report", club?, chain?:"A → B → C", steps?:[{phase:"탑"|"다운스윙"|"임팩트", label, text}], bars?:[{label, value, unit, ref_min, ref_max, scale_min?, scale_max?, source?}] }
//            굿피팅 리포트 화면의 '결점 흐름'과 '측정 막대'를 앱과 같은 모양으로 그린다. 손님 이름·사진·영상 컷은 들어가지 않는다. bars 는 4개까지.
//   kind 는 "논문 수치" | "논문 재구성" | "설명용" — 오른쪽 위에 표시된다.
import { mkdirSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright-core';

const ROOT = path.resolve(import.meta.dirname, '../..');
const { slug, figures } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
// 리포트 카드의 글자는 글 검사(check.mjs)가 보지 못한다. 이름 목록을 주면 여기서 막는다:  figures.mjs 그림.json --names 이름목록.txt
const ni = process.argv.indexOf('--names');
const reportText = JSON.stringify(figures.filter((f) => f.type === 'report')).replace(/\s/g, '');
if (reportText.length > 2) {
  if (ni < 0) throw new Error('리포트 카드(type:"report")는 --names 이름목록.txt 로 이름 검사를 해야 합니다');
  for (const raw of readFileSync(process.argv[ni + 1], 'utf8').split('\n')) {
    const n = raw.replace(/\s/g, '');
    if (n.length >= 3 && n !== '채기웅' && reportText.includes(n)) throw new Error('리포트 카드에 손님 이름이 들어 있습니다');
  }
  if (/님\b|\d{2,3}-\d{3,4}-\d{4}|\d+\s*(세|살)/.test(reportText.replace(/고객님/g, ''))) throw new Error('리포트 카드에 이름 호칭, 전화번호, 나이로 보이는 글자가 있습니다');
}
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

// 굿피팅 리포트 카드 — 색과 모양은 앱(clubfitting ReportPreviewPage 의 rv-* 스타일)에서 옮겼다. 앱을 고치면 여기도 맞춘다.
function reportCard(f) {
  const n = (v) => { const x = typeof v === 'number' ? v : Number(String(v ?? '').replace(/[^\d.+-]/g, '')); return Number.isFinite(x) && String(v ?? '').trim() !== '' ? x : null; };
  const rows = (f.bars || []).map((b) => {
    const v = n(b.value), lo = n(b.ref_min), hi = n(b.ref_max);
    if (v == null || (lo == null && hi == null)) throw new Error(`${f.file}: 막대 '${b.label}' 에 값이나 기준이 없습니다`);
    const a = lo ?? hi, z = hi ?? lo, span = Math.max(Math.abs(z - a), Math.abs(v - a) * 0.5, 1);
    const sMin = n(b.scale_min) ?? Math.min(a - span, v - span * 0.3), sMax = n(b.scale_max) ?? Math.max(z + span, v + span * 0.3);
    const pos = (x) => Math.min(100, Math.max(0, ((x - sMin) / (sMax - sMin || 1)) * 100));
    const inR = v >= Math.min(a, z) && v <= Math.max(a, z), far = !inR && Math.min(Math.abs(v - a), Math.abs(v - z)) > Math.abs(z - a || 1) * 0.5;
    const tone = inR ? 'ok' : far ? 'bad' : 'warn';
    return `<div class="rv-bar"><div class="rv-bar-top"><span>${esc(b.label)}${b.source ? `<em> · ${esc(b.source)}</em>` : ''}</span><b class="rv-tone-${tone}">${esc(b.value)}${esc(b.unit ?? '')}</b></div><div class="rv-track"><div class="rv-zone" style="left:${pos(Math.min(a, z))}%;width:${Math.max(2, pos(Math.max(a, z)) - pos(Math.min(a, z)))}%"></div><div class="rv-dot rv-dotbg-${tone}" style="left:${pos(v)}%"></div></div><div class="rv-bar-ref">${lo != null && hi != null ? `기준 ${lo}~${hi}${esc(b.unit ?? '')}` : `기준 ${lo != null ? `${lo} 이상` : `${hi} 이하`}`}</div></div>`;
  });
  if (rows.length > 4) throw new Error(`${f.file}: 막대는 4개까지`);
  const chain = String(f.chain || '').split(/\s*(?:→|->)\s*/).map((x) => x.trim()).filter(Boolean);
  if (chain.length === 1 || chain.length > 5) throw new Error(`${f.file}: 결점 흐름은 2~5칸`);
  if (!chain.length && !rows.length && !(f.steps || []).length) throw new Error(`${f.file}: 그릴 내용이 없습니다`);
  const flow = chain.map((x, i) => `<div class="rv-chain-item"><div class="rv-chain-step"><span class="rv-chain-k">${i === chain.length - 1 ? '결과' : i + 1}</span>${esc(x)}</div>${i < chain.length - 1 ? '<span class="rv-chain-arrow">›</span>' : ''}</div>`).join('');
  const steps = (f.steps || []).map((x, i) => `<li class="chain-step"><div class="chain-step-head"><span class="chain-step-no">${i + 1}</span>${x.phase ? `<span class="chain-step-phase">${esc(x.phase)}</span>` : ''}<span class="chain-step-label">${esc(x.label)}</span></div><p class="chain-step-text">${esc(x.text)}</p></li>`).join('');
  const css = `.rp{--ink:#1a1714;--ink-soft:#3d3833;--ink-muted:#7a7470;--accent:#b5854a;--rule:#ddd8d0;width:720px;background:#faf8f5;color:var(--ink-soft);font-family:${SANS};font-size:16px;line-height:1.6;padding:26px 28px 18px}
.rp h3{margin:0 0 4px;font-family:'Noto Serif CJK KR',serif;font-size:21px;color:var(--ink)}.rp .cap{font-size:12px;color:var(--ink-muted);margin:0 0 14px}
.rp .sec{font-size:11px;font-weight:700;letter-spacing:.14em;color:var(--accent);margin:18px 0 0}
.rp .card{background:#fff;border:1px solid #e8e1d7;border-radius:14px;padding:14px 18px;margin-top:8px}
.rv-bars{display:grid;gap:14px}.rv-bar-top{display:flex;justify-content:space-between;gap:8px;font-size:14px}.rv-bar-top em{font-style:normal;font-size:12px;color:#8a8178}
.rv-track{position:relative;height:10px;margin-top:6px;border-radius:5px;background:#efe9e0}.rv-zone{position:absolute;top:0;bottom:0;border-radius:5px;background:#cfe6d6}
.rv-dot{position:absolute;top:50%;width:18px;height:18px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transform:translate(-50%,-50%)}
.rv-bar-ref{margin-top:4px;font-size:11px;color:#8a8178}.rv-tone-ok{color:#3f8f5a}.rv-dotbg-ok{background:#3f8f5a}.rv-tone-warn{color:#c98a2e}.rv-dotbg-warn{background:#d08a2e}.rv-tone-bad{color:#c4513b}.rv-dotbg-bad{background:#c4513b}
.rv-chain{display:flex;align-items:stretch;gap:6px}.rv-chain-item{display:flex;align-items:center;gap:6px;flex:1 1 130px}
.rv-chain-step{flex:1;padding:10px;border-radius:10px;font-size:13px;line-height:1.4;text-align:center;background:#f8f4ee;word-break:keep-all}
.rv-chain-item:last-child .rv-chain-step{background:var(--accent);color:#fff}.rv-chain-k{display:block;font-size:11px;font-weight:700;color:var(--accent);margin-bottom:2px}
.rv-chain-item:last-child .rv-chain-k{color:#fff;opacity:.85}.rv-chain-arrow{color:var(--accent);font-size:22px;font-weight:700;line-height:1}
.chain-steps{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;gap:10px}.chain-step{border:1px solid var(--rule);border-radius:12px;padding:12px 14px;background:#fff}
.chain-step-head{display:flex;align-items:center;gap:8px;margin-bottom:6px}.chain-step-no{width:22px;height:22px;border-radius:50%;background:var(--accent);color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}
.chain-step-phase{font-size:11px;font-weight:700;color:var(--accent);border:1px solid #e8d9c2;border-radius:999px;padding:1px 8px}.chain-step-label{font-weight:700;color:var(--ink)}.chain-step-text{margin:0;font-size:14px;line-height:1.7;word-break:keep-all}
.rp .foot{margin-top:16px;padding-top:10px;border-top:1px solid var(--rule);font-size:11px;color:var(--ink-muted);display:flex;justify-content:space-between}`;
  return `<style>${css}</style><div class="rp"><h3>굿피팅 스윙 리포트</h3><p class="cap">${esc(f.club ? `${f.club} · ` : '')}K-Vest 측정${f.date ? ` · ${esc(f.date)}` : ''}</p>${flow ? `<div class="sec">결점 흐름</div><div class="card"><div class="rv-chain">${flow}</div>${steps ? `<ol class="chain-steps">${steps}</ol>` : ''}</div>` : steps ? `<div class="sec">결점 흐름</div><ol class="chain-steps">${steps}</ol>` : ''}${rows.length ? `<div class="sec">측정값</div><div class="card"><div class="rv-bars">${rows.join('')}</div></div>` : ''}<div class="foot"><span>골프채공작소 · 굿피팅 리포트 양식</span><span>초록 띠가 기준 범위</span></div></div>`;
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
  const p = await b.newPage({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: f.type === 'sheet' || f.type === 'report' ? 2 : 1.25 });
  await p.setContent(`<body style="margin:0"><div id="f" style="display:inline-block;vertical-align:top;line-height:${f.type === 'sheet' || f.type === 'report' ? 1.35 : 0}">${f.type === 'sheet' ? sheet(f) : f.type === 'report' ? reportCard(f) : f.type === 'curves' ? curves(f) : f.type === 'svg' ? frame(f, f.body) : chart(f)}</div>`);
  await p.locator('#f').screenshot({ path: path.join(OUT, f.file), type: 'jpeg', quality: 88 });
  await p.close();
  console.log(`/images/journal/${slug}/${f.file}`);
}
await b.close();
