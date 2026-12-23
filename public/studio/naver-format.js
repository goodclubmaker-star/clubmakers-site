// 네이버 모바일 양식 — /write 작업판과 /studio/naver/ 가 함께 쓴다
const nvEsc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
// 사이트 안 주소(/images/…, /glossary/…)를 네이버에서도 열리는 온전한 주소로
// 목록으로 풀 때 뜻이 없는 열 이름은 뺀다
const nvLabel=t=>/^(내용|값)$/.test(t||'')?'':(t||'');
const nvAbs=md=>String(md).replace(/\]\(\/(?!\/)/g,'](https://myclubmakers.com/');
// 네이버 모바일 양식 설정 (이 기기에 기억)
const NV_DEFAULT={align:'center',sentence:true,gap:1,head:'bold',table:'list',size:15,wrap:20};
// 이모지·장식 기호 빼기 (소제목용)
const EMOJI_RE=/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}\u{20E3}\u{E0020}-\u{E007F}]/gu;
const cleanHead=t=>String(t).replace(EMOJI_RE,'').replace(/^[\s▍■□●○◆◇▶▷►✔✅☑︎·\-–—#*]+/,'').replace(/\*\*/g,'').replace(/\s{2,}/g,' ').trim();
// 굵게만 있는 줄(**1단계. 결과 확인**)을 소제목(## 1단계. 결과 확인)으로
function boldLinesToHeads(md){return String(md).replace(/^[ \t]*\*\*([^*\n]{2,80})\*\*[ \t]*$/gm,(_,t)=>'## '+cleanHead(t)).replace(/^(#{2,4})\s+(.+)$/gm,(_,h,t)=>h+' '+cleanHead(t))}
function nvOpts(){try{return{...NV_DEFAULT,...JSON.parse(localStorage.getItem('nvOpts')||'{}')}}catch(_){return{...NV_DEFAULT}}}
function nvSave(o){try{localStorage.setItem('nvOpts',JSON.stringify(o))}catch(_){}}
const NV_SENT=/(?<=[가-힣a-z)\]"'%”’])([.!?。])(\s+)(?=\S)/g;
// 모바일 한 줄 글자 수에 맞춰 낱말 사이에서 줄을 바꾼다 (태그는 건드리지 않음)
function wrapLineHtml(html,max){
  if(!max)return html;
  let out='',count=0,lastSp=-1,i=0;
  while(i<html.length){
    if(html[i]==='<'){const j=html.indexOf('>',i);const tag=html.slice(i,j+1);out+=tag;i=j+1;continue}
    let ch=html[i];if(ch==='&'){const j=html.indexOf(';',i);if(j>i&&j-i<10){ch=html.slice(i,j+1)}}
    if(ch===' '){lastSp=out.length}
    out+=ch;count+=1;i+=ch.length;
    if(count>max&&lastSp>=0){out=out.slice(0,lastSp)+'<br>'+out.slice(lastSp+1);count=out.length-lastSp-4;count=out.slice(lastSp+4).replace(/<[^>]*>/g,'').replace(/&[^;]+;/g,'x').length;lastSp=-1}
  }
  return out;
}
function wrapParaHtml(html,max){return max?html.split(/<br\s*\/?>/i).map(l=>wrapLineHtml(l,max)).join('<br>'):html}
// 표를 그림(PNG)으로 — 네이버 모바일에서 표가 깨지지 않게
function tableToCanvas(rows){
  const W=900,pad=14,font=26,lh=36;const cols=Math.max(...rows.map(r=>r.length));
  const FONT=`${font}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
  const c=document.createElement('canvas');const x=c.getContext('2d');x.font=FONT;
  // 칸 너비: 내용 길이 비례
  const need=Array.from({length:cols},(_,j)=>Math.max(60,...rows.map(r=>x.measureText(r[j]||'').width+pad*2)));
  const sum=need.reduce((a,b)=>a+b,0);const cw=need.map(v=>Math.max(90,v/sum*W));const cs=cw.reduce((a,b)=>a+b,0);const scale=W/cs;for(let j=0;j<cols;j++)cw[j]*=scale;
  const wrap=(t,w)=>{const out=[];let line='';for(const ch of String(t)){if(x.measureText(line+ch).width>w-pad*2&&line){out.push(line);line=ch}else line+=ch}if(line)out.push(line);return out.length?out:['']};
  const cells=rows.map(r=>Array.from({length:cols},(_,j)=>wrap(r[j]||'',cw[j])));
  const rh=cells.map(r=>Math.max(...r.map(l=>l.length))*lh+pad*2);
  c.width=W+2;c.height=rh.reduce((a,b)=>a+b,0)+2;const g=c.getContext('2d');
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.font=FONT;g.textBaseline='top';
  let y=1;cells.forEach((r,i)=>{let xx=1;if(i===0){g.fillStyle='#E9EFEC';g.fillRect(1,y,W,rh[i])}
    r.forEach((lines,j)=>{g.fillStyle=i===0||j===0?'#0F2922':'#222';g.font=(i===0||j===0?'bold ':'')+FONT;lines.forEach((l,k)=>g.fillText(l,xx+pad,y+pad+k*lh+4));g.strokeStyle='#C9D3CE';g.lineWidth=2;g.strokeRect(xx,y,cw[j],rh[i]);xx+=cw[j]});y+=rh[i]});
  return c;
}
function mdTables(md){return (String(md).match(/(^\|.*\|[ \t]*\n?)+/gm)||[]).map(b=>b.trim().split('\n').filter(l=>!/^\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(l)).map(l=>l.replace(/^\|\s?|\s?\|$/g,'').split('|').map(v=>v.trim().replace(/\*\*/g,''))))}
// 마크다운 → 네이버 에디터용 HTML (모바일에서 다시 손보지 않도록 정렬·줄바꿈·빈 줄·소제목·표를 미리 맞춘다)
function naverHtml(md,photoMap,o=nvOpts()){
  let n=0;
  const src=boldLinesToHeads(nvAbs(md).replace(/\r\n/g,'\n'));
  const html=window.marked?marked.parse(src,{gfm:true,breaks:true}):'<p>'+nvEsc(src).replace(/\n/g,'<br>')+'</p>';
  const d=document.createElement('div');d.innerHTML=html;
  d.querySelectorAll('script,iframe,object,hr').forEach(x=>x.remove());
  // 사진: 한 문단에 한 장
  d.querySelectorAll('img').forEach(im=>{
    n++;const m=(im.getAttribute('src')||'').match(/^photo:([a-z0-9]+)/);
    const url=m?photoMap[m[1]]:(/^https?:/.test(im.getAttribute('src')||'')?im.getAttribute('src'):'');
    const p=document.createElement('p');p.dataset.k='img';
    if(url){const i=document.createElement('img');i.src=url;i.alt=im.alt||'';i.style.maxWidth='100%';p.appendChild(i)}
    else{p.textContent=`[사진 ${n}]`;p.style.color='#888'}
    const host=im.closest('p');
    if(host&&host.textContent.trim()&&host.querySelectorAll('img').length===1){im.replaceWith(document.createTextNode(''));host.after(p)}else(host||im).replaceWith(p);
  });
  // 소제목
  d.querySelectorAll('h1,h2,h3,h4').forEach(h=>{
    const p=document.createElement('p');p.dataset.k='head';const b=document.createElement('b');
    b.textContent=(o.head==='bar'?'▍':'')+cleanHead(h.textContent);b.style.fontSize=h.tagName==='H2'||h.tagName==='H1'?'19px':'16px';p.appendChild(b);
    h.replaceWith(p);
    if(o.head==='line'){const l=document.createElement('p');l.dataset.k='line';l.textContent='────────────';l.style.color='#B8985C';p.after(l)}
  });
  // 표: 모바일에서 넘치는 표는 '항목 / 값' 목록으로 (또는 그림으로)
  let tIdx=0;
  d.querySelectorAll('table').forEach(t=>{
    const rows=[...t.querySelectorAll('tr')].map(tr=>[...tr.children].map(c=>c.textContent.trim()));
    const cols=Math.max(...rows.map(r=>r.length));
    if(o.table==='image'){tIdx++;const ph=document.createElement('p');ph.dataset.k='img';ph.textContent=`[표 ${tIdx} — 사진 묶음의 table-${String(tIdx).padStart(2,'0')}.png]`;ph.style.color='#888';t.replaceWith(ph);return}
    const toList=o.table==='list'||(o.table==='auto'&&cols>=4);
    if(!toList){t.setAttribute('border','1');t.style.borderCollapse='collapse';t.style.width='100%';t.querySelectorAll('th,td').forEach(c=>{c.style.padding='6px 8px';c.style.fontSize='14px'});t.querySelectorAll('th').forEach(c=>c.style.background='#f1f4f2');return}
    const [head,...body]=rows;const frag=document.createDocumentFragment();
    body.forEach(r=>{
      if(!r.some(Boolean))return;
      const p=document.createElement('p');p.dataset.k='trow';
      const b=document.createElement('b');b.textContent=r[0]||'';p.appendChild(b);
      r.slice(1).forEach((v,i)=>{if(!v)return;p.appendChild(document.createElement('br'));p.appendChild(document.createTextNode(`${nvLabel(head[i+1])} ${v}`.trim()))});
      frag.appendChild(p);
    });
    t.replaceWith(frag);
  });
  d.querySelectorAll('blockquote').forEach(q=>{const p=document.createElement('p');p.innerHTML=q.innerHTML.replace(/<\/?p>/g,'');p.style.color='#555';p.dataset.k='quote';p.prepend(document.createTextNode('“ '));p.append(document.createTextNode(' ”'));q.replaceWith(p)});
  d.querySelectorAll('ul,ol').forEach(l=>{const ord=l.tagName==='OL';const p=document.createElement('p');p.dataset.k='list';[...l.children].forEach((li,i)=>{if(i)p.appendChild(document.createElement('br'));p.appendChild(document.createTextNode((ord?(i+1)+'. ':'· ')+li.textContent.trim()))});l.replaceWith(p)});
  // 문장마다 줄바꿈 (본문 문단만)
  if(o.sentence)d.querySelectorAll('p').forEach(p=>{
    if(p.dataset.k)return;
    const w=document.createTreeWalker(p,NodeFilter.SHOW_TEXT);const nodes=[];while(w.nextNode())nodes.push(w.currentNode);
    nodes.forEach(t=>{if(t.parentElement&&t.parentElement.closest('a'))return;const tail=t.nextSibling&&/[가-힣a-z)\]][.!?]\s+$/.test(t.nodeValue);const parts=t.nodeValue.split(NV_SENT);if(parts.length<4&&!tail)return;
      const f=document.createDocumentFragment();for(let i=0;i<parts.length;i+=3){f.appendChild(document.createTextNode(parts[i]+(parts[i+1]||'')));if(parts[i+1]&&i+3<parts.length)f.appendChild(document.createElement('br'))}if(tail)f.appendChild(document.createElement('br'));t.replaceWith(f)});
  });
  // 정렬 + 문단 사이 빈 줄
  const blocks=[...d.children];const out=document.createElement('div');
  blocks.forEach((el,i)=>{
    if(el.tagName==='P'||el.tagName==='TABLE')el.style.textAlign=el.tagName==='TABLE'?'':o.align;
    if(el.tagName==='P'&&el.dataset.k!=='img'&&el.dataset.k!=='line'){
      if(el.dataset.k!=='head')el.style.fontSize=o.size+'px';
      if(o.wrap)el.innerHTML=wrapParaHtml(el.innerHTML,el.dataset.k==='head'?Math.round(o.wrap*0.8):o.wrap);
    }
    if(i&&el.dataset.k!=='line'){const g=el.dataset.k==='head'?Math.max(o.gap,1)+1:o.gap;for(let k=0;k<g;k++){const e=document.createElement('p');e.innerHTML='<br>';out.appendChild(e)}}
    delete el.dataset.k;out.appendChild(el);
  });
  return{html:out.innerHTML,count:n};
}
function naverPlain(md,o=nvOpts()){
  let n=0;const gap='\n'.repeat(o.gap+1);
  const blocks=boldLinesToHeads(nvAbs(md).replace(/\r\n/g,'\n')).split(/\n{2,}/).map(b=>b.trim()).filter(Boolean).map(b=>{
    if(/^!\[/.test(b))return `[사진 ${++n}]`;
    if(/^#{1,4}\s/.test(b))return (o.head==='bar'?'▍':'')+cleanHead(b.replace(/^#{1,4}\s+/,''))+(o.head==='line'?'\n────────────':'');
    if(/^\|/.test(b)){const rows=b.split('\n').filter(l=>!/^\|(\s*:?-{3,}:?\s*\|)+\s*$/.test(l)).map(l=>l.replace(/^\|\s?|\s?\|$/g,'').split('|').map(x=>x.trim()));const [h,...r]=rows;return r.map(x=>x[0]+'\n'+x.slice(1).map((v,i)=>v?`${nvLabel(h[i+1])} ${v}`.trim():'').filter(Boolean).join('\n')).join(gap)}
    let t=b.replace(/\\([~*_])/g,'$1').replace(/\*\*([^*]+)\*\*/g,'$1').replace(/\[([^\]]+)\]\(https:\/\/myclubmakers\.com\/[^)]*\)/g,'$1').replace(/\[([^\]]+)\]\(([^)]+)\)/g,'$1 $2');
    if(o.sentence&&!/^(\d+\.|[-·*])\s/.test(t))t=t.replace(NV_SENT,'$1\n');
    if(o.wrap)t=t.split('\n').map(l=>wrapLineHtml(nvEsc(l),o.wrap).replace(/<br>/g,'\n').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')).join('\n');
    return t;
  });
  return blocks.join(gap);
}
