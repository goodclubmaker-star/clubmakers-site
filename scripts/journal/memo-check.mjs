#!/usr/bin/env node
// 네이버 검색 메모 점검. 하나라도 걸리면 종료 코드 1
//   node scripts/journal/memo-check.mjs <글 이름(.md 뺀 것)>   |   --all 전체
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import '../../public/studio/naver/titlecheck.js';

const ROOT = path.resolve(import.meta.dirname, '../..'), DIR = path.join(ROOT, 'src/content/journal');
const memo = JSON.parse(readFileSync(path.join(ROOT, 'public/studio/naver/memo.json'), 'utf8'));
const arg = process.argv[2]?.replace(/^.*\//, '').replace(/\.md$/, '');
if (!arg) { console.error('글 이름이나 --all 이 필요합니다'); process.exit(1); }
let bad = 0;
for (const slug of arg === '--all' ? readdirSync(DIR).filter(f => f.endsWith('.md')).map(f => f.slice(0, -3)) : [arg]) {
  const m = memo[slug];
  if (!m) { if (arg !== '--all') bad++; console.log(`메모 없음: ${slug}`); continue; }
  const home = readFileSync(path.join(DIR, slug + '.md'), 'utf8').match(/^title: *"?(.*?)"?$/m)?.[1];
  const miss = NaverTitle.check(m, Object.entries(memo).filter(([s]) => s !== slug).map(([, v]) => v.title), home).filter(i => !i.ok).map(i => i.fix);
  const same = Object.entries(memo).find(([s, v]) => s !== slug && !v.skip && v.key.replace(/\s/g, '') === m.key.replace(/\s/g, ''));
  if (same && !m.skip) miss.push(`대표 검색어 「${m.key}」를 이미 쓴 글이 있습니다: ${same[0]}. 다른 검색어로 바꿔 주세요`);
  if (m.tags?.length !== 8 || m.tags.some(t => /\s/.test(t))) miss.push('해시태그는 띄어쓰기 없이 8개');
  if (m.sub?.length !== 3) miss.push('함께 노릴 말은 3개');
  if (arg !== '--all' && !m.intro) miss.push('첫 문단이 없습니다');
  if (miss.length) { bad++; console.log(`✗ ${m.title} (${slug})\n   ${miss.join('\n   ')}`); } else if (arg !== '--all') console.log('통과');
}
console.log(bad ? `고칠 글 ${bad}편` : '모두 통과');
process.exit(bad ? 1 : 0);
