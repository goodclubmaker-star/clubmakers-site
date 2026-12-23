// 머리말에 naverMobile: true 인 글만 — 문장 끝마다 휴대폰용 줄바꿈을 넣고, 표 칸에 열 이름을 붙인다.
// 넓은 화면에서는 CSS로 숨기므로 그대로다 (JournalArticle.astro 의 .nvm).
const SENT = /(?<=[가-힣a-z)\]"'%”’][.!?])\s+/;
const br = () => ({ type: 'element', tagName: 'br', properties: { className: ['nvm-br'] }, children: [] });
const text = (n) => (n.type === 'text' ? n.value : (n.children || []).map(text).join(''));
const els = (n, tag) => (n.children || []).filter((c) => c.type === 'element' && (!tag || c.tagName === tag));

function sentences(p) {
  const out = [];
  p.children.forEach((c, i) => {
    if (c.type !== 'text') return void out.push(c);
    const parts = c.value.split(SENT);
    parts.forEach((t, k) => {
      const more = k < parts.length - 1;
      if (t || more) out.push({ type: 'text', value: t + (more ? ' ' : '') });
      if (more && (parts[k + 1] || i < p.children.length - 1)) out.push(br());
    });
  });
  p.children = out;
}

function walk(n) {
  if (n.tagName === 'p' || (n.tagName === 'li' && !els(n, 'p').length)) return sentences(n);
  if (n.tagName === 'table') {
    const head = els(els(els(n, 'thead')[0] || {}, 'tr')[0] || {}).map((c) => text(c).trim());
    for (const b of els(n, 'tbody')) for (const r of els(b, 'tr'))
      els(r).forEach((c, i) => { if (i && head[i] && !/^(내용|값)$/.test(head[i])) c.properties = { ...c.properties, 'data-label': head[i] }; });
    return;
  }
  (n.children || []).forEach(walk);
}

export default function rehypeNaverMobile() {
  return (tree, file) => { if (file.data?.astro?.frontmatter?.naverMobile) walk(tree); };
}
