// 검색·AI 검색(GEO)용 정보 — 글 본문에서 뽑아 구조화 데이터로 만든다. 화면에 없는 내용은 넣지 않는다.
const SITE = 'https://myclubmakers.com';
export const ORG = { '@id': `${SITE}/#organization` };
export const AUTHOR = { '@type': 'Person', '@id': `${SITE}/about/#person`, name: '채기웅', jobTitle: '공작소장', url: `${SITE}/about/`, worksFor: ORG };

/** 마크다운 → 글자만 */
export const plain = (md: string) => md
  .replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
  .replace(/\*\*|__|`/g, '').replace(/^\s*[-*>]\s+/gm, '').replace(/\\([~*_])/g, '$1').replace(/\s+/g, ' ').trim();

/** 본문의 "## 자주 묻는 질문" 아래 ### 질문과 답 */
export function faqOf(body: string): { q: string; a: string }[] {
  const sec = `${body}\n## `.match(/^## 자주 묻는 질문[^\n]*\n([\s\S]*?)(?=^## )/m)?.[1];
  if (!sec) return [];
  return sec.split(/^### /m).slice(1).map((s) => {
    const i = s.indexOf('\n');
    return { q: plain(s.slice(0, i)), a: plain(s.slice(i + 1)) };
  }).filter((x) => x.q && x.a);
}

export const faqSchema = (url: string, faq: { q: string; a: string }[]) => ({
  '@context': 'https://schema.org', '@type': 'FAQPage', '@id': `${url}#faq`, inLanguage: 'ko-KR',
  mainEntity: faq.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});

/** 본문이 링크한 바깥 자료(제조사 제원 등) */
export const citations = (body: string) =>
  [...new Set([...body.matchAll(/(?<!!)\[[^\]]*\]\((https?:\/\/[^)\s]+)\)/g)].map((m) => m[1]).filter((u) => !u.startsWith(SITE)))];
