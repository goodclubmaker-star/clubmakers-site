// 아이언 헤드무게 실측표 — headModel 이 적힌 글의 표에서 헤드무게와 로프트를 읽는다. 글을 올리면 저절로 늘어난다.
import type { CollectionEntry } from 'astro:content';
import { entryPath, publishedJournal } from './journalGroups';

export const CLUBS = ['4번', '5번', '6번', '7번', '8번', '9번', 'PW'];
export interface HeadRow { model: string; path: string; title: string; date: Date; published: Date; weight: Record<string, number>; loft: Record<string, number> }

/** 첫 칸이 번호이고 머리글에 name 이 든 첫 번째 표의 그 열 */
function column(body: string, name: string): Record<string, number> {
  const cells = (l: string) => l.split('|').slice(1, -1).map((c) => c.trim());
  const lines = body.split('\n');
  for (let i = 0; i < lines.length; i++) {
    if (!/^\| *(번호|클럽) *\|/.test(lines[i])) continue;
    const col = cells(lines[i]).findIndex((c) => c.endsWith(name));
    if (col < 1) continue;
    const out: Record<string, number> = {};
    for (let j = i + 2; lines[j]?.startsWith('|'); j++) {
      const c = cells(lines[j]), n = parseFloat(c[col]);
      if (CLUBS.includes(c[0]) && !isNaN(n)) out[c[0]] = n;
    }
    return out;
  }
  return {};
}

export async function headWeights(): Promise<HeadRow[]> {
  const rows = (await publishedJournal()).filter((e) => e.data.headModel).map((e: CollectionEntry<'journal'>) => {
    const weight = column(e.body, '헤드무게');
    if (!Object.keys(weight).length) throw new Error(`${e.slug}: headModel 이 있는데 헤드무게 표를 찾지 못했습니다`);
    return { model: e.data.headModel!, path: entryPath(e), title: e.data.title, date: e.data.updatedDate ?? e.data.pubDate, published: e.data.pubDate, weight, loft: column(e.body, '로프트') };
  });
  return rows.sort((a, b) => a.model.localeCompare(b.model, 'ko'));
}
