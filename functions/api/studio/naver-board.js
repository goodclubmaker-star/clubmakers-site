// /api/studio/naver-board — 네이버 올리기 관리판의 체크 상태 (폰·PC 공통)
// GET  → {items:{글이름:{status,url,auto,at}}}
// POST {items:[{slug,status:"posted"|"skip"|"todo",url?,auto?,at?(올린 날)}]} → 바뀐 줄
import { guard, json, fail, readJson, nowKst } from "../../../lib/studio.js";
import { cleanNaverUrl } from "../../../lib/naver-board.js";

const TABLE = "CREATE TABLE IF NOT EXISTS studio_naver (slug TEXT PRIMARY KEY, status TEXT NOT NULL, url TEXT, auto INTEGER NOT NULL DEFAULT 0, at TEXT)";
const row = r => ({ status: r.status, url: r.url || "", auto: !!r.auto, at: r.at || "" });

export async function onRequestGet({ request, env }) {
  const g = await guard(request, env);
  if (g.res) return g.res;
  await g.db.prepare(TABLE).run();
  const items = {};
  // 네이버 글을 가져와 만든 작업일지는 이미 네이버에 있는 글이다
  for (const r of (await g.db.prepare("SELECT meta, file FROM studio_posts WHERE file IS NOT NULL").all()).results) {
    let url = "";
    try { url = JSON.parse(r.meta || "{}").naverUrl || ""; } catch {}
    if (url) items[r.file.split("/").pop().replace(/\.md$/, "")] = { status: "posted", url, auto: true, at: "" };
  }
  for (const r of (await g.db.prepare("SELECT slug, status, url, auto, at FROM studio_naver").all()).results) items[r.slug] = row(r);
  return json({ items });
}
export async function onRequestPost({ request, env }) {
  const g = await guard(request, env);
  if (g.res) return g.res;
  const { body, error } = await readJson(request, 100000);
  if (error) return error;
  const list = body?.items;
  if (!Array.isArray(list) || !list.length || list.length > 300) return fail(400, "invalid", "바꿀 글이 없습니다.");
  const now = nowKst(), out = {};
  for (const x of list) {
    if (!/^[\p{L}\p{N}._-]{1,160}$/u.test(x?.slug || "") || !["posted", "skip", "todo"].includes(x.status)) return fail(400, "invalid", "글 이름이나 상태가 맞지 않습니다.");
    const url = x.status === "posted" && x.url ? cleanNaverUrl(x.url) : "";
    if (url === null) return fail(400, "invalid", "네이버 블로그 글 주소를 넣어 주세요.");
    out[x.slug] = { status: x.status, url, auto: !!x.auto, at: typeof x.at === "string" && /^(\d{4}-\d{2}-\d{2})?$/.test(x.at) ? x.at : now };
  }
  await g.db.prepare(TABLE).run();
  // 자동 확인은 직접 정한 상태를 덮어쓰지 않는다
  await g.db.batch(Object.entries(out).map(([s, v]) => g.db.prepare(
    "INSERT INTO studio_naver (slug, status, url, auto, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(slug) " +
    (v.auto ? "DO NOTHING" : "DO UPDATE SET status = excluded.status, url = excluded.url, auto = excluded.auto, at = excluded.at")
  ).bind(s, v.status, v.url, v.auto ? 1 : 0, v.at)));
  const rows = (await g.db.prepare("SELECT slug, status, url, auto, at FROM studio_naver WHERE slug IN (SELECT value FROM json_each(?))").bind(JSON.stringify(Object.keys(out))).all()).results;
  return json({ ok: true, items: Object.fromEntries(rows.map(r => [r.slug, row(r)])) });
}
