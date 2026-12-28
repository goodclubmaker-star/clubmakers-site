// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import rehypeLazyImages from './src/lib/rehypeLazyImages.mjs';
import rehypeNaverMobile from './src/lib/rehypeNaverMobile.mjs';

const SITE = 'https://myclubmakers.com';

// ── 사이트맵은 골프만 ──────────────────────────────────────────
// myclubmakers.com sitemap = 골프채공작소 + 굿피팅 + 스윙공작소.
// 낭만공작소·개인 취미 작업(우울폭주성탄절, 웅토, 인생4초, 채CINE, 사투링고,
// 시날로아, 에세이텔라, 학습 페이지 등)은 sitemap에서 제외한다.
// 개인 작업 페이지를 새로 올리면 아래 목록에 경로 앞부분을 추가할 것.
const PERSONAL_PREFIXES = [
  '/nangman', '/blue-christmas', '/sinaloa', '/essaytella', '/satulinggo',
  '/woongto', '/chaecine', '/life4sec', '/study', '/studio', '/write',
];
const isPersonal = (path) => PERSONAL_PREFIXES.some((p) => path === p || path.startsWith(p + '/') || path.startsWith(p + '-') || path.startsWith(p + '.'));

// public/ 안의 골프 관련 정적 HTML(스윙공작소 영문 등)만 sitemap에 포함.
// noindex 페이지와 개인정보·고객지원 페이지는 제외.
function staticPages(dir = 'public', base = '') {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const rel = base + '/' + name;
    if (isPersonal(rel)) continue;
    if (statSync(full).isDirectory()) { out.push(...staticPages(full, rel)); continue; }
    if (!name.endsWith('.html')) continue;
    if (/(privacy|support)(-en)?\.html$/.test(name)) continue;
    if (/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(readFileSync(full, 'utf8'))) continue;
    out.push(SITE + (name === 'index.html' ? rel.slice(0, -'index.html'.length) : rel));
  }
  return out;
}

// 글마다 마지막 수정일(updatedDate, 없으면 pubDate)을 sitemap lastmod 로 알린다.
const lastmod = new Map();
for (const kind of ['journal', 'glossary']) for (const f of readdirSync(`src/content/${kind}`)) {
  if (!f.endsWith('.md')) continue;
  const fm = readFileSync(`src/content/${kind}/${f}`, 'utf8').split(/^---$/m)[1] ?? '';
  const get = (k) => fm.match(new RegExp(`^${k}: *["']?([^"'\\n]+)`, 'm'))?.[1].trim();
  const d = new Date(get('updatedDate') ?? get('pubDate') ?? '');
  if (isNaN(d.valueOf())) continue;
  const base = kind === 'journal' && /^category: *["']?analysis/m.test(fm) ? 'swing-report' : kind;
  lastmod.set(`/${base}/${f.slice(0, -3)}/`, d.toISOString());
}

export default defineConfig({
  site: SITE,
  trailingSlash: 'always',
  integrations: [sitemap({
    customPages: staticPages(),
    serialize: (item) => { const d = lastmod.get(new URL(item.url).pathname); return d ? { ...item, lastmod: d } : item; },
    filter: (page) => { const p = new URL(page).pathname; return !isPersonal(p) && !p.startsWith('/swing-care') && p !== '/404/'; },
  })],
  markdown: { rehypePlugins: [rehypeNaverMobile, rehypeLazyImages] },
  build: {
    format: 'directory',
  },
});
