// Chấm bộ câu hỏi thử: node thu/cham.mjs [tệp câu hỏi] [--chitiet]
import fs from 'node:fs';
import { lapChiMuc, tim } from '../public/tim.js';
const goc = new URL('..', import.meta.url).pathname;
const du = JSON.parse(fs.readFileSync(goc + 'public/data/muc-luc.json', 'utf8'));
const tep = process.argv.slice(2).find(a => !a.startsWith('--')) || goc + 'thu/cau-hoi-thu.txt';
const chiTiet = process.argv.includes('--chitiet');
const co = new Set(du.bai.map(b => b.s + '/' + b.p));
let t0 = performance.now();
const cm = lapChiMuc(du);
const lap = performance.now() - t0;
let dat = 0, tong = 0, dat5 = 0, coBai = 0, datBai = 0; t0 = performance.now();
for (const d of fs.readFileSync(tep, 'utf8').split('\n')) {
  if (!d.includes('|') || d.startsWith('#')) continue;
  const [cau, dung] = d.split('|').map(s => s.trim());
  const ds = dung === '-' ? [] : dung.split(/\s+/);
  for (const p of ds) if (!co.has(p)) console.log('!! đáp án không có trong mục lục:', p);
  const k = tim(cm, cau, 5);
  const ra = k.ket.map(x => x.bai.s + '/' + x.bai.p);
  tong++;
  let ok;
  if (!ds.length) ok = k.chac !== 'co';
  else { coBai++; ok = k.chac !== 'khong' && ra.slice(0, 3).some(p => ds.includes(p)); if (ok) datBai++; if (ra.some(p => ds.includes(p))) dat5++; }
  if (ok) dat++;
  if (!ok || chiTiet) console.log((ok ? 'ĐẠT ' : 'TRƯỢT'), cau, `[${k.chac} phủ ${k.ket[0]?.phu.toFixed(2)} giống ${k.giongNhat?.toFixed(2)}]`, '\n     ', k.ket.slice(0, 3).map(x => `${x.bai.s}/${x.bai.p} “${x.bai.t.slice(0, 40)}” ${x.diem.toFixed(1)}`).join('\n      '));
}
console.log(`\nĐạt ${dat}/${tong}. Riêng câu có bài: ${datBai}/${coBai} có bài đúng trong 3 kết quả đầu. Lập chỉ mục ${lap.toFixed(0)} ms, mỗi câu ${((performance.now() - t0) / tong).toFixed(1)} ms.`);
