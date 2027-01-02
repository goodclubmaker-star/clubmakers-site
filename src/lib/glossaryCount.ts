// 공개된 용어 개수. 화면에 숫자를 직접 적지 않고 이 값을 쓴다.
import { getCollection } from 'astro:content';
export const glossaryCount = (await getCollection('glossary', ({ data }) => data.draft !== true)).length;
