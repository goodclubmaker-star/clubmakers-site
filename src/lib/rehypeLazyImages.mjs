// 본문 그림은 화면에 가까워질 때 불러온다.
const walk = (n) => {
  if (n.tagName === 'img') n.properties = { loading: 'lazy', decoding: 'async', ...n.properties };
  (n.children || []).forEach(walk);
};
export default function rehypeLazyImages() { return walk; }
