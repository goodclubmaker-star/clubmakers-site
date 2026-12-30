#!/usr/bin/env node
// 앱에서 고른 일지 사진을 파일로 꺼낸다.
//   node scripts/journal/photo.mjs <SQL 결과 파일> <저장할 .jpg>
// 결과 파일: select jpeg_base64 from journal_photos where id = '…' 를 _save_result_to_file 로 받은 것(한 번에 한 장).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
const [src, out] = process.argv.slice(2);
if (!src || !out?.endsWith('.jpg')) throw new Error('사용법: photo.mjs <결과 파일> <저장할 .jpg>');
const all = [...readFileSync(src, 'utf8').matchAll(/jpeg_base64\\*"\s*:\s*\\*"((?:[A-Za-z0-9+/=]|\\+\/)+)/g)];
if (all.length !== 1) throw new Error(`사진이 ${all.length}장입니다. 한 장씩 받으세요`);
const raw = Buffer.from(all[0][1].replace(/\\/g, ''), 'base64');
if (raw[0] !== 0xff || raw[1] !== 0xd8 || raw.at(-2) !== 0xff || raw.at(-1) !== 0xd9) throw new Error('온전한 JPEG 가 아닙니다');
// 촬영 정보(EXIF·XMP·IPTC·설명) 구간만 잘라 낸다. 화면 데이터는 그대로라 화질은 변하지 않는다.
// 앱이 캔버스로 다시 그려도 브라우저가 색상·크기만 적은 EXIF 를 새로 붙이는 경우가 있다.
const keep = [raw.subarray(0, 2)];
let i = 2;
while (raw[i] === 0xff && raw[i + 1] !== 0xda) {
  const end = i + 2 + raw.readUInt16BE(i + 2);
  if (![0xe1, 0xed, 0xfe].includes(raw[i + 1])) keep.push(raw.subarray(i, end));
  i = end;
}
if (raw[i] !== 0xff || raw[i + 1] !== 0xda) throw new Error('JPEG 구조를 읽지 못했습니다. 쓰지 마세요');
const buf = Buffer.concat([...keep, raw.subarray(i)]);
if (buf.includes('Exif\0')) throw new Error('촬영 정보가 남아 있는 사진입니다. 쓰지 마세요');
mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
writeFileSync(out, buf);
console.log(`${out} ${Math.round(buf.length / 1024)}KB`);
