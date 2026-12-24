// 스윙공작소 앱에서 온 손님인지 기억한다 (?from=app-drill). /swing-care/ 가 같은 값을 읽어 문의 문구 앞에 [스윙공작소 앱]을 붙인다
let from = '';
try {
  from = new URLSearchParams(location.search).get('from') || sessionStorage.getItem('sc_from') || '';
  if (from) sessionStorage.setItem('sc_from', from);
} catch { /* 저장이 막힌 브라우저 */ }
if (/^app/.test(from)) document.querySelectorAll<HTMLElement>('[data-hide-from-app]').forEach((el) => { el.hidden = true; });
export {};
