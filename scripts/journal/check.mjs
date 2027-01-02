#!/usr/bin/env node
// 공개 전 검사. 하나라도 걸리면 종료 코드 1 — 그 글은 올리지 않는다.
//   node scripts/journal/check.mjs 글.md [--names 이름목록.txt]
//   이름목록: 한 줄에 손님 이름 하나(저장소에 넣지 말 것). 스윙 리포트는 꼭 필요하다.
// 기록:  node scripts/journal/check.mjs --done <시트·세션 id> <club|shaft|setting|report>   이미 쓴 것인지: --used <id> <갈래>
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '../..');
const STATE = path.join(ROOT, 'scripts/data/auto-journal.json');
const a = process.argv.slice(2);
// 공개 저장소라 원래 id 대신 해시만 남긴다.
const key = (id, kind) => createHash('sha256').update(`${id}:${kind}`).digest('hex').slice(0, 16);
const state = () => JSON.parse(readFileSync(STATE, 'utf8'));
if (a[0] === '--used' || a[0] === '--done') {
  const s = state(), k = key(a[1], a[2]);
  if (!a[1] || !['club', 'shaft', 'setting', 'report'].includes(a[2])) throw new Error('id 와 갈래가 필요합니다');
  if (a[0] === '--used') console.log(s.done.includes(k) ? 'used' : 'new');
  else { if (!s.done.includes(k)) s.done.push(k); writeFileSync(STATE, JSON.stringify(s, null, 1) + '\n'); }
  process.exit(0);
}

const file = path.resolve(a[0]);
const src = readFileSync(file, 'utf8');
const m = src.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
const bad = [];
const no = (ok, msg) => { if (!ok) bad.push(msg); };
no(m, '머리말이 없습니다');
const fm = m?.[1] ?? '', body = m?.[2] ?? '';
const g = (k) => (fm.match(new RegExp(`^${k}: *(.*)$`, 'm'))?.[1] ?? '').replace(/^"|"$/g, '');
const report = g('category') === 'analysis';
// 연재 「골프 스윙 바이오메카닉스」 — 기준은 docs/연재_바이오메카닉스_작성기준.md
const mech = g('category') === 'series' && g('series') === 'swing-mechanics';
// 연재 「피팅룸에서 읽는 키네마틱 체인」(실전편) — 기준은 docs/연재_실전편_작성기준.md
const prac = g('category') === 'series' && g('series') === 'kinematic-practice';
const name = path.basename(file, '.md'), title = g('title'), desc = g('description');
no(/^\d{4}-\d{2}-\d{2}-[a-z0-9-]+$/.test(name), '파일 이름은 날짜-영문소문자');
no(mech || prac || ['log', 'review', 'analysis', 'column', 'trends'].includes(g('category')), '분류는 log, review, analysis, column, trends 중 하나');
no(title.length >= 10 && title.length <= 45, `제목 ${title.length}자 (10~45)`);
no(!/^(골프채\s*공작소|클럽메이커스)/.test(title), '제목이 상호로 시작');
no(desc.length >= 40 && desc.length <= 120, `요약 ${desc.length}자 (40~120)`);
const tags = [...(fm.match(/^tags: *\[(.*)\]/m)?.[1] ?? '').matchAll(/"([^"]+)"/g)];
no(tags.length >= 3 && tags.length <= 8, `태그 ${tags.length}개 (3~8)`);
no((body.match(/^## /gm) ?? []).length >= 2, '소제목 2개 이상');
no(body.replace(/\s|[|#*-]/g, '').length >= 600, '본문 600자 이상');
const dir = path.dirname(file);
for (const f of readdirSync(dir)) if (f !== path.basename(file) && f.endsWith('.md'))
  no(!readFileSync(path.join(dir, f), 'utf8').includes(`title: "${title}"`), `같은 제목이 있음: ${f}`);
no(g('naverMobile') === 'true', '머리말에 naverMobile: true 가 없습니다');
for (const p of body.split(/\n{2,}/)) if (!/^\s*(#|\||!\[|[-*>]|\d+\.)/.test(p)) {
  const s = p.trim().split(/(?<=[가-힣a-z)\]][.!?])\s+/);
  no(s.length <= 4, `문단이 김(${s.length}문장, 4문장까지): ${p.trim().slice(0, 30)}`);
  for (const t of s) { const n = t.replace(/\]\([^)]*\)|[\[\]*\\]/g, '').length; no(n <= 90, `문장이 김(${n}자, 90자까지): ${t.slice(0, 30)}`); }
}
const imgs = [...body.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)];
no(imgs.length >= 1 || /^cover: *"\/images/m.test(fm), '그림이 없습니다');
for (const [, alt, p] of imgs) { no(alt.length >= 8, `그림 설명이 짧음: ${p}`); no(p.startsWith('/images/') && existsSync(path.join(ROOT, 'public', p)), `그림 파일 없음: ${p}`); }
const cover = g('cover'); if (cover) no(existsSync(path.join(ROOT, 'public', cover)), `대표 그림 없음: ${cover}`);
for (const [, s] of body.matchAll(/\(\/glossary\/([a-z0-9-]+)\/\)/g)) no(existsSync(path.join(ROOT, 'src/content/glossary', s + '.md')), `용어 글 없음: ${s}`);
for (const [, s] of body.matchAll(/\(\/(?:journal|swing-report)\/(\d{4}-[^/)]+)\/\)/g)) no(existsSync(path.join(dir, s + '.md')), `연결한 글 없음: ${s}`);
for (const p of body.split('\n')) no((p.replace(/\\~/g, '').match(/~/g) ?? []).length < 2 || p.startsWith('|'), `물결표 두 개 — 취소선이 됩니다. \\~ 로: ${p.slice(0, 40)}`);
const all = `${title}\n${desc}\n${fm}\n${body}`;
// 연재는 논문 주소와 DOI 의 숫자가 전화번호로 잡히지 않게 주소를 빼고 본다
const scan = mech || prac ? all.replace(/https?:\/\/[^\s)]+|doi:\s*10\.\S+/g, '') : all;
const hit = (re, why) => { const x = scan.match(re); no(!x, `${why}: ${x?.[0]}`); };
hit(/01[016789][-. ]?\d{3,4}[-. ]?\d{4}/, '전화번호');
hit(/[™®]|최고의|완벽한|혁신적|강력 추천|샤프트 거동/, '쓰지 않는 표현');
hit(/\d[\d,]*\s*만?\s*원(?![가-힣])/, '금액');
hit(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}/, '내부 번호');
hit(/supabase|screenshots\//i, '내부 주소');
// AI 검색(GEO): 첫 문단 수치, 질문·답변, 출처 표기, 헤드무게 실측표 연결
no(/\d/.test(body.trim().split(/\n{2,}/)[0]), '첫 문단에 핵심 수치가 없습니다');
const qa = (`${body}\n## `.match(/^## 자주 묻는 질문[^\n]*\n([\s\S]*?)(?=^## )/m)?.[1] ?? '').split(/^### /m).slice(1);
no(qa.length >= 2, `자주 묻는 질문 ${qa.length}개 (2개 이상)`);
for (const q of qa) no(q.split('\n').slice(1).join('\n').trim().length >= 10, `답이 없는 질문: ${q.split('\n')[0]}`);
if (!report && !mech) {
  no(body.includes('골프채공작소'), '본문에 "골프채공작소에서 잰"처럼 출처가 없습니다');
  if (g('clubType') === 'iron' && /^\| *(번호|클럽) *\|.*헤드무게 *\|/m.test(body) && !g('headModel')) {
    const same = readdirSync(dir).some((f) => f !== path.basename(file) && f.startsWith(name.slice(0, 10)) && /^headModel:/m.test(readFileSync(path.join(dir, f), 'utf8')));
    no(same, '헤드무게 표가 있는데 머리말에 headModel 이 없습니다');
  }
}
if (mech) {
  const no_ = Number(g('seriesNo')), plan = readFileSync(path.join(ROOT, 'src/lib/swingMechanicsPlan.ts'), 'utf8');
  no(plan.includes(`{ no: ${no_}, part: "${g('seriesPart')}"`), 'seriesNo 와 seriesPart 가 목차(swingMechanicsPlan.ts)와 다릅니다');
  for (const f of readdirSync(dir)) if (f !== path.basename(file) && f.endsWith('.md')) { const t = readFileSync(path.join(dir, f), 'utf8'); no(!(/^series: swing-mechanics$/m.test(t) && new RegExp(`^seriesNo: ${no_}$`, 'm').test(t)), `같은 회차가 있음: ${f}`); }
  for (const h of ['한계', '자주 묻는 질문', '참고문헌']) no(new RegExp(`^## .*${h}`, 'm').test(body), `소제목이 없음: ${h}`);
  if (g('pubDate').slice(0, 10) > '2026-12-30') {
    no(body.replace(/\s|[|#*-]/g, '').length >= 3500, '본문 3,500자 이상');
    no(imgs.length >= 3, `그림 ${imgs.length}개 (3개 이상)`);
    no((body.match(/^## 참고문헌[\s\S]*/m)?.[0].match(/^- /gm) ?? []).length >= 4, '참고문헌 4개 이상');
    no(/\]\(https?:\/\//.test(body), '원문 링크가 없습니다');
  }
  hit(/굿피팅|우리 샵|공작소 기준|공작소에서는/, '공작소 자료를 섞지 않습니다');
}
if (prac) {
  const no_ = Number(g('seriesNo')), plan = readFileSync(path.join(ROOT, 'src/lib/kinematicPracticePlan.ts'), 'utf8');
  no(plan.includes(`{ no: ${no_}, part: "${g('seriesPart')}"`), 'seriesNo 와 seriesPart 가 목차(kinematicPracticePlan.ts)와 다릅니다');
  for (const f of readdirSync(dir)) if (f !== path.basename(file) && f.endsWith('.md')) { const t = readFileSync(path.join(dir, f), 'utf8'); no(!(/^series: kinematic-practice$/m.test(t) && new RegExp(`^seriesNo: ${no_}$`, 'm').test(t)), `같은 회차가 있음: ${f}`); }
  for (const h of ['먼저 시험할 한 가지', '한계', '자주 묻는 질문', '참고문헌']) no(new RegExp(`^## .*${h}`, 'm').test(body), `소제목이 없음: ${h}`);
  no(body.replace(/\s|[|#*-]/g, '').length >= 2500, '본문 2,500자 이상');
  no(imgs.length >= 3, `그림 ${imgs.length}개 (3개 이상)`);
  no(/교육용 합성/.test(body.trim().split(/\n## /)[0]), '첫 소제목 전에 "교육용 합성" 사례임을 밝혀야 합니다');
  no((body.match(/^## 참고문헌[\s\S]*/m)?.[0].match(/^- /gm) ?? []).length >= 2, '참고문헌 2개 이상');
  no(/\]\(https?:\/\//.test(body), '원문 링크가 없습니다');
  hit(/님\(가명\)|실제 (손님|고객)의|세션\s*코드|P[0-4]\s*(등급|재측정|우선|연관|독립|유지)|\[운영\]|매뉴얼\s*\d+쪽/, '손님 기록이나 내부 문서 표기');
  hit(/(비거리|헤드스피드|볼스피드)[가-힣 ]{0,12}(늘어납니다|빨라집니다|보장)/, '결과 약속');
}
if (report) {
  no(/이번 고객님/.test(body), '"이번 고객님" 표시가 없습니다');
  no(!/\(가명\)/.test(body), '가명을 쓰지 않습니다. "이번 고객님"으로 씁니다');
  hit(/부상|수술|재활|통증|디스크|골절|관절염|엘보|진단서|질환|병원|복용|시니어|\d+\s*(세|살)(?![가-힣])|\d{2}대\s|신장|체중|키\s*\d{3}|직업|거주/, '건강·신상');
  no(!/\.(png|webp)\)/.test(body), '리포트에는 사진을 넣지 않습니다');
}
// 중복: 같은 측정으로 쓴 리포트, 같은 헤드 모델, 문장이 많이 겹치는 글
{
  const main = (t) => t.split('## 자주 묻는 질문')[0].replace(/\]\([^)]*\)/g, ']').replace(/\\~/g, '~');
  const nums = (t) => new Set(main(t).match(/(?<![\d.])\d{1,3}(?:,\d{3})*\.\d+(?![\d.])/g)?.map((n) => String(parseFloat(n.replace(/,/g, '')))) ?? []);
  const grams = (t) => { const s = main(t).replace(/[^가-힣]/g, ''), o = new Set(); for (let i = 0; i + 12 <= s.length; i++) o.add(s.slice(i, i + 12)); return o; };
  const both = (x, y) => [...x].filter((v) => y.has(v));
  const myN = nums(body), myG = grams(body);
  for (const f of readdirSync(dir)) if (f !== path.basename(file) && f.endsWith('.md')) {
    const o = readFileSync(path.join(dir, f), 'utf8').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
    if (!o) continue;
    const same = both(myN, nums(o[2])), og = grams(o[2]), share = both(myG, og).length / (Math.min(myG.size, og.size) || 1);
    no(!(report && /^category: *"?analysis/m.test(o[1]) && same.length >= 3), `같은 측정으로 쓴 리포트로 보임: ${f} (겹치는 값 ${same.slice(0, 6).join(', ')})`);
    no(share < 0.35, `문장이 ${Math.round(share * 100)}% 겹치는 글이 있음: ${f}`);
    const hm = g('headModel');
    no(!hm || o[1].match(/^headModel: *"?(.*?)"?$/m)?.[1] !== hm, `같은 헤드 모델 글이 있음: ${f}. 새 글 대신 그 글에 실측값을 더합니다`);
  }
}
const ni = a.indexOf('--names');
if (ni > 0) {
  for (const raw of readFileSync(a[ni + 1], 'utf8').split('\n')) {
    const n = raw.replace(/\s/g, '');
    if (n.length >= 3 && n !== '채기웅') no(!all.replace(/\s/g, '').includes(n), '손님 이름이 들어 있음(가명 포함)');
  }
} else no(!report, '스윙 리포트는 --names 로 이름 검사를 해야 합니다');
if (bad.length) { console.error('공개 불가\n- ' + [...new Set(bad)].join('\n- ')); process.exit(1); }
console.log('통과');
