// 네이버 올리기 관리판 공용 함수
export const BLOG_ID = "clubmakers";

// 글 주소를 https://blog.naver.com/아이디/글번호 로 맞춘다. 앱 공유 주소(naver.me)는 그대로. 아니면 null
export function cleanNaverUrl(raw) {
  let u;
  try { u = new URL(String(raw).trim()); } catch { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  if (u.hostname === "naver.me" && /^\/[A-Za-z0-9]{4,20}$/.test(u.pathname)) return "https://naver.me" + u.pathname;
  if (!/^(m\.)?blog\.naver\.com$/.test(u.hostname)) return null;
  const q = u.searchParams, m = u.pathname.match(/^\/([A-Za-z0-9_-]+)\/(\d{6,})\/?$/);
  const id = m ? m[1] : q.get("blogId"), no = m ? m[2] : q.get("logNo");
  return /^[A-Za-z0-9_-]+$/.test(id || "") && /^\d{6,}$/.test(no || "") ? `https://blog.naver.com/${id}/${no}` : null;
}
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
const text = s => String(s || "").replace(/^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/, "$1")
  .replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (all, e) => {
    if (e[0] !== "#") return ENT[e.toLowerCase()] ?? all;
    const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : all;
  }).trim();
// 블로그 RSS → [{title, url, date}]
export function parseRss(xml) {
  return [...String(xml).matchAll(/<item\b[^>]*>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    const get = k => text(it.match(new RegExp(`<${k}\\b[^>]*>([\\s\\S]*?)</${k}>`))?.[1]);
    const url = cleanNaverUrl(get("link")) || cleanNaverUrl(get("guid")), t = Date.parse(get("pubDate"));
    return { title: get("title"), url, date: Number.isNaN(t) ? "" : new Date(t).toISOString() };
  }).filter(p => p.title && p.url);
}
