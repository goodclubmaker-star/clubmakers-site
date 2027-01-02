// 공작소 일지 연재 정의
import { getCollection, type CollectionEntry } from 'astro:content';
import { SWING_MECHANICS_PLAN } from './swingMechanicsPlan';
import { KINEMATIC_PRACTICE_PLAN } from './kinematicPracticePlan';

export const SERIES: Record<string, { name: string; short: string; path: string; lead: string; plan?: { no: number; part: string; title: string }[] }> = {
  'practical-fitting': {
    name: '새로 쓰는 『실제적인 클럽피팅』',
    short: '실제적인 클럽피팅',
    path: '/journal/series/practical-fitting/',
    lead: '『실제적인 클럽피팅』 원고를 처음부터 다시 읽으며 한 편씩 손보아 올립니다. 인터뷰에서 시작해 판단 구조, 볼 비행, 헤드와 샤프트, 론치모니터 해석까지 책의 순서를 따라갑니다.',
  },
  'swing-mechanics': {
    name: '골프 스윙 바이오메카닉스',
    short: '스윙 바이오메카닉스',
    path: '/journal/series/swing-mechanics/',
    plan: SWING_MECHANICS_PLAN,
    lead: '키네마틱 시퀀스와 스트레칭·라이딩·패닝을 출발점으로, 골반에서 클럽까지 힘과 에너지가 전달되는 과정을 논문으로 검토합니다. 널리 알려진 설명 가운데 확인된 것과 아직 가설인 것을 나누고, 교정 방법에는 근거의 수준을 함께 적습니다.',
  },
  'kinematic-practice': {
    name: '피팅룸에서 읽는 키네마틱 체인',
    short: '키네마틱 체인 실전편',
    path: '/journal/series/kinematic-practice/',
    plan: KINEMATIC_PRACTICE_PLAN,
    lead: '키네마틱 시퀀스 그래프를 실제로 읽고 첫 시타를 정하는 과정을 사례로 따라갑니다. 그래프에서 본 것, 가능한 원인, 먼저 시험할 한 가지, 그 판단을 뒤집을 결과를 차례로 적습니다. 원리는 「골프 스윙 바이오메카닉스」 연재에서 다룹니다.',
  },
};

// 발행된 연재 글을 원고 순서대로
export async function seriesEntries(key: string) {
  const now = new Date();
  const all = await getCollection('journal', ({ data }) => data.draft !== true && data.pubDate <= now && data.series === key);
  return all.sort((a, b) =>
    (a.data.seriesNo ?? 1e9) - (b.data.seriesNo ?? 1e9) || a.data.pubDate.valueOf() - b.data.pubDate.valueOf());
}

export function seriesNeighbors(list: CollectionEntry<'journal'>[], slug: string) {
  const i = list.findIndex(e => e.slug === slug);
  return { index: i, prev: i > 0 ? list[i - 1] : null, next: i >= 0 && i < list.length - 1 ? list[i + 1] : null };
}
