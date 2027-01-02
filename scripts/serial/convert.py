#!/usr/bin/env python3
"""『실제적인 클럽피팅』 원고(docx) → 연재 글 초안.
원고는 저장소에 넣지 않는다(공개 저장소). 작업 파일은 모두 저장소 밖에 둔다.

  python3 scripts/serial/convert.py list  원고.docx
  python3 scripts/serial/convert.py text  원고.docx s021-s033
  python3 scripts/serial/convert.py build 원고.docx s021-s033 수정.json 글본문.md

절 번호(s001~s205)는 작업판(/write)과 같다. 수정.json: [{"id":"s021","from":"원문","to":"고친 글"}]  원문이 정확히 한 번 나와야 한다.
"""
import json, re, subprocess, sys, tempfile, zipfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[2]

def sections(docx):
    tmp = Path(tempfile.mkdtemp()); xml = tmp / 'd.xml'
    xml.write_bytes(zipfile.ZipFile(docx).read('word/document.xml'))
    js = ("const fs=require('fs');const {DOMParser}=require('@xmldom/xmldom');globalThis.window=globalThis;"
          "(0,eval)(fs.readFileSync(process.argv[2],'utf8'));"
          "process.stdout.write(JSON.stringify(globalThis.SerialSplitter.split(fs.readFileSync(process.argv[1],'utf8'),DOMParser)))")
    subprocess.run(['npm', 'i', '--silent', '--no-save', '@xmldom/xmldom'], cwd=tmp, check=True, capture_output=True)
    r = subprocess.run(['node', '-e', js, str(xml), str(ROOT / 'public/studio/serial/splitter.js')], cwd=tmp, check=True, capture_output=True, text=True)
    return json.loads(r.stdout)

def pick(secs, rng):
    a, _, b = rng.partition('-'); ids = [s['id'] for s in secs]
    return secs[ids.index(a): ids.index(b or a) + 1]

def table(b):
    """칸이 하나뿐인 병합 줄은 표 밖 문단으로 뺀다."""
    keep, out = [], []
    for i, row in enumerate(b.split('\n')):
        cells = [c.strip() for c in re.split(r'(?<!\\)\|', row)[1:-1]]
        if i > 1 and len(cells) > 2 and cells[0] and not any(cells[1:]) and len(cells[0]) > 40: out.append(cells[0])
        else: keep.append(row)
    return ['\n'.join(keep)] + out

def md(sec):
    out = []
    for b in sec['text'].split('\n\n'):
        b = b.strip('\n')
        if not b.strip(): continue
        if b.startswith('>'):
            L = [x[1:].strip() for x in b.split('\n')]
            if '확인 문제' in L[0] and len(L) > 1:
                out.append('## 확인 문제')
                out += [re.sub(r'^문제 (\d+)\. ', r'**문제 \1.** ', q.strip()) for q in L[1].split(' / ') if q.strip().startswith('문제')]
            else: out.append('> **' + L[0] + '**' + ''.join('\n>\n> ' + x for x in L[1:]))
        elif b.startswith('|'): out += table(b)
        elif b.startswith('▶'): out.append('**' + b[1:].strip() + '**')
        elif len(b) < 40 and not re.search(r'[.다]$', b) and not b.startswith('·') and b != '[그림]': out.append('### ' + b)
        else:
            if b.startswith('· '): b = '- ' + b[2:]
            out.append(b.replace('~', '\\~') if b.count('~') > 1 else b)
    return '\n\n'.join(out)

if __name__ == '__main__':
    cmd, docx, *a = sys.argv[1:]
    secs = sections(docx)
    if cmd == 'list':
        for s in secs: print(s['id'], '|', s['group'], '|', s['title'], '|', len(s['text']), '| 그림', s['text'].count('[그림]'))
    elif cmd == 'text':
        for s in pick(secs, a[0]): print('=====', s['id'], s['title']); print(s['text'])
    elif cmd == 'build':
        part = pick(secs, a[0]); by = {s['id']: s for s in part}
        for f in json.load(open(a[1])):
            n = by[f['id']]['text'].count(f['from'])
            if n != 1: sys.exit(f"{f['id']}: 원문이 {n}번 나옵니다 — {f['from'][:40]}")
            by[f['id']]['text'] = by[f['id']]['text'].replace(f['from'], f['to'])
        Path(a[2]).write_text(''.join(f"\n## {s['title']}\n\n{md(s)}\n" for s in part))
        print(a[2], sum(len(s['text']) for s in part), '자')
