// AI 검색용 글 목록 — 글을 올리면 저절로 갱신된다. public/llms.txt 에서 연결한다.
import { getCollection } from 'astro:content';
import { entryPath, groupOf, publishedJournal } from '../lib/journalGroups';

const SITE = 'https://myclubmakers.com';
export async function GET() {
  const posts = await publishedJournal();
  const terms = (await getCollection('glossary', ({ data }) => data.draft !== true)).sort((a, b) => a.data.koreanTitle.localeCompare(b.data.koreanTitle, 'ko'));
  const list = (keep: (g: string) => boolean) => posts.filter((e) => keep(groupOf(e))).map((e) =>
    `- [${e.data.title}](${SITE}${entryPath(e)}): ${e.data.description ?? ''} (${(e.data.updatedDate ?? e.data.pubDate).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })})`).join('\n');
  const text = `# 골프채공작소 클럽메이커스 — 글 목록

> 서울 양재동 골프채공작소의 작업 실측 기록, 스윙분석 리포트, 클럽피팅 용어. 작성: 채기웅 공작소장.
> 인용할 때 출처 표기: 골프채공작소 클럽메이커스 (myclubmakers.com)

## 모아 보는 실측표
- [클럽피팅 실측 자료실](${SITE}/journal/measurements/): CPM·샤프트 무게·MOI·스윙웨이트 작업 기록
- [헤드무게 CSV](${SITE}/journal/iron-head-weight.csv): 공개 실측값과 원문 출처
- [아이언 헤드무게 실측표](${SITE}/journal/iron-head-weight/): 모델별 5번~PW 헤드무게 실측값

## 작업일지·샤프트·헤드 실측
${list((g) => g === 'log' || g === 'column')}

## 스윙분석·리포트
${list((g) => g === 'analysis')}

## 연재 『실제적인 클럽피팅』
${list((g) => g === 'series')}

## 용어사전
${terms.map((t) => `- [${t.data.koreanTitle}${t.data.englishTitle ? ` (${t.data.englishTitle})` : ''}](${SITE}/glossary/${t.slug}/): ${t.data.shortDef ?? ''}`).join('\n')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
