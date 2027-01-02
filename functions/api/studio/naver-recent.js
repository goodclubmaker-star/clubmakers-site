// GET /api/studio/naver-recent — 공작소 블로그의 최근 공개 글 (올린 글 자동 확인용)
import { guard, json, fail } from "../../../lib/studio.js";
import { BLOG_ID, parseRss } from "../../../lib/naver-board.js";

export async function onRequestGet({ request, env }) {
  const g = await guard(request, env);
  if (g.res) return g.res;
  let res;
  try { res = await fetch(`https://rss.blog.naver.com/${BLOG_ID}.xml`, { headers: { "accept-language": "ko-KR,ko;q=0.9" }, signal: AbortSignal.timeout(8000) }); }
  catch { return fail(424, "fetch_failed", "네이버 블로그에 연결하지 못했습니다. 직접 체크해 주세요."); }
  if (!res.ok) return fail(424, "fetch_failed", `네이버 블로그 글 목록을 읽지 못했습니다 (${res.status}). 직접 체크해 주세요.`);
  const posts = parseRss(await res.text());
  return posts.length ? json({ posts }) : fail(424, "empty", "네이버 블로그 글 목록이 비어 있습니다. 직접 체크해 주세요.");
}
