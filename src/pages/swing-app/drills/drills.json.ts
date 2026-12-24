// /swing-app/drills/drills.json — 스윙공작소 앱이 그대로 읽는 자료 (열쇠는 앱의 결점 키)
import type { APIRoute } from 'astro';
import { FAULTS, FILMS, DRILLS, CLUB_TEXT, UPDATED, faultUrl } from '../../../data/swingDrills';

export const GET: APIRoute = ({ site }) => {
  const abs = (p: string) => new URL(p, site).toString();
  const films = Object.fromEntries(FILMS.map((f) => [f.id, {
    name: f.name, alias: f.alias, who: f.who, look: f.look, steps: f.steps.map(([at, text]) => ({ at, text })), video: abs(f.src), poster: abs(f.poster),
  }]));
  const drills = Object.fromEntries(Object.values(DRILLS).map(({ id, ...d }) => [id, d]));
  const faults = Object.fromEntries(FAULTS.map((f) => [f.slug.replace(/-/g, '_'), {
    name: f.name, en: f.en, tag: f.tag, what: f.what, body: f.body, move: f.move, note: f.note, club: [f.club, CLUB_TEXT].filter(Boolean).join(' '),
    films: f.films, drills: f.drills, prep: f.prep, url: abs(`${faultUrl(f.slug)}?from=app-drill`),
  }]));
  return new Response(JSON.stringify({ version: 1, updated: UPDATED, page: abs('/swing-app/drills/?from=app-drill'), faults, films, drills }), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
