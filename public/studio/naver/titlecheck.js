// 네이버 블로그 제목 점검 — 네이버 올리기 화면과 scripts/journal/memo-check.mjs 가 함께 쓴다
globalThis.NaverTitle = {
  // m: {title, key}, others: 다른 글의 네이버 제목들, home: 홈페이지 제목 → [{ok, msg, fix}]
  check(m, others = [], home = '') {
    const flat = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    const t = String(m.title || '').trim(), key = flat(m.key), head = s => flat(String(s).split(/[|｜]/)[0]);
    const words = t.toLowerCase().split(/[^\p{L}\p{N}.-]+/u).filter(w => w.length > 1), rep = words.find((w, i) => words.indexOf(w) !== i);
    const out = [], add = (ok, msg, fix) => out.push({ ok: !!ok, msg, fix: ok ? '' : fix });
    add(t.length >= 15 && t.length <= 32, `길이 ${t.length}자`, t.length > 32 ? '32자 안쪽으로 줄여 주세요. 휴대폰에서 뒤가 잘립니다' : '15자 이상으로 늘려 주세요');
    add(key && flat(t).includes(key), key ? `대표 검색어 「${m.key}」` : '대표 검색어', key ? '대표 검색어가 제목에 그대로 들어가야 합니다' : '대표 검색어를 정하지 않았습니다');
    add(key && flat(t).startsWith(key), '검색어가 맨 앞', '대표 검색어로 제목을 시작해 주세요');
    add(!rep, '같은 말 반복 없음', `「${rep}」이 두 번 들어갔습니다`);
    add((t.match(/[|｜]/g) || []).length <= 1 && !/[!?]{2}|[★☆♥▶◆■『』【】]/.test(t), '기호 적게', '구분선은 하나만, 장식 기호는 빼 주세요');
    add(!/골프채\s*공작소|클럽메이커스/.test(t), '상호 없이 검색어만', '상호는 본문과 해시태그에 들어갑니다. 제목에서는 빼 주세요');
    add(!others.some(o => head(o) === head(t)), '다른 글과 겹치지 않음', '앞부분이 같은 제목이 이미 있습니다');
    add(flat(t) !== flat(home), '홈페이지 제목과 다름', '홈페이지 글과 다른 말로 바꿔 주세요');
    return out;
  },
};
