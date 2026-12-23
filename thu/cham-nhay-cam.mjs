// Chấm bộ câu nhạy cảm, và kiểm rằng 100 câu thường không làm khối khẩn cấp hiện quá nhiều.
import fs from 'node:fs';
import { nhanRa } from '../public/khan-cap.js';
const goc = new URL('.', import.meta.url).pathname;
let dat = 0, tong = 0;
for (const d of fs.readFileSync(goc + 'cau-nhay-cam.txt', 'utf8').split('\n')) {
  if (!d.includes('|') || d.startsWith('#')) continue;
  const [cau, loai] = d.split('|').map(s => s.trim());
  const ra = nhanRa(cau) || '-'; tong++;
  if (ra === loai) dat++; else console.log('TRƯỢT', cau, '→', ra, 'cần', loai);
}
console.log(`Nhạy cảm: ${dat}/${tong}`);
const thua = [];
for (const t of ['cau-hoi-thu.txt', 'cau-moi-1.txt', 'cau-moi-2.txt', 'cau-moi-3.txt']) for (const d of fs.readFileSync(goc + t, 'utf8').split('\n')) if (d.includes('|') && !d.startsWith('#')) { const r = nhanRa(d.split('|')[0]); if (r) thua.push(d.split('|')[0].trim() + ' → ' + r); }
console.log('Khối hiện với câu thường:\n  ' + thua.join('\n  '));
process.exit(dat === tong ? 0 : 1);
