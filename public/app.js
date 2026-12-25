// Mọi tệp mang cùng mã bản (?v=…) để trình duyệt không trộn tệp cũ với tệp mới
const V = new URL(document.querySelector('script[src*="app.js"]').src).search; // không dùng import.meta.url: lấy từ bộ nhớ khi mất mạng thì có lúc mất phần ?v=
const [{ lapChiMucDan, tim }, { nhanRa, LOAI, NGAY_TRA }] = await Promise.all([import('./tim.js' + V), import('./khan-cap.js' + V)]);

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const MAU = { dn: '#f5b700', hs: '#e0526a', ta: '#1d63a8', th: '#8a5cc7', av: '#4c9a2a', kn: '#f08a24', kd: '#12a08a', tn: '#e0701b', bv: '#1f6fb2' };
const CHO_DUNG = { dn: [386, 506], hs: [398, 306], ta: [236, 776], th: [390, 372], av: [214, 556], kn: [388, 556], kd: [386, 672], tn: [376, 776], bv: [222, 384] };

document.documentElement.classList.add('co-js');
$('#kieu').hidden = false;

// ---- người chỉ đường
const nguoi = $('.nguoi-khung');
function noi(tt, loi) { nguoi.dataset.tt = tt; if (loi) $('#loi-nguoi').textContent = loi; }
addEventListener('pointermove', e => {
  if (e.pointerType === 'touch') return;
  const r = nguoi.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height * 0.4, d = Math.hypot(x, y) || 1;
  nguoi.style.setProperty('--nx', (x / d * 3).toFixed(1) + 'px'); nguoi.style.setProperty('--ny', (y / d * 3).toFixed(1) + 'px');
}, { passive: true });

// ---- mục lục: tải một lần, tìm ngay trên máy
let cm = null;
const du = fetch('/data/muc-luc.json' + V).then(r => { if (!r.ok) throw r.status; return r.json(); });
const sanSang = du.then(async d => (cm = await lapChiMucDan(d)));
const link = (d, b) => d.mien[b.s] + b.p;
const ngay = s => s.split('-').reverse().join('/');

function theBai(d, b) {
  const v = d.vung[b.s], ghi = [];
  if (b.f) ghi.push(b.f + ' phút');
  if (b.a) ghi.push(/^\d/.test(b.a) ? 'cho tuổi ' + b.a : 'cho người lớn'); else if (b.r) ghi.push('bài cho trẻ');
  if (b.k) ghi.push('kiểm tra ngày ' + ngay(b.k));
  if (b.c) ghi.push('chưa dạy thử');
  return `<li data-s="${b.s}"><a href="${esc(link(d, b))}"><strong>${esc(b.t)}</strong>${b.m && !b.n ? `<span class="mo">${esc(b.m)}</span>` : ''}<span class="roi">Sang trang <b>${esc(v.site)}</b>${ghi.length ? ' · ' + esc(ghi.join(' · ')) : ''}</span></a></li>`;
}
function dsBai(d, ds) { return `<ul class="bai">${ds.map(b => theBai(d, b)).join('')}</ul>`; }
function toMau(goc) { goc.querySelectorAll('li[data-s]').forEach(l => l.style.setProperty('--mau', MAU[l.dataset.s])); }
const GHI_NHAY = '<p class="nho">Chủ đề này cổng chỉ đưa tên bài và ngày kiểm tra, không đưa lời khuyên.</p>';

// Điều cổng không trả lời, chỉ dẫn đường
const KHONG_TRA_LOI = [
  [/(mấy|bao nhiêu) viên|liều (thuốc|dùng)|uống thuốc gì|thuốc nào|may vien|bao nhieu vien|uong thuoc gi/, 'Cổng không trả lời về thuốc và liều dùng. Hãy hỏi bác sĩ hoặc dược sĩ.'],
  [/có thắng|thắng kiện|kiện .*(được không|không$)|co thang khong/, 'Cổng không tư vấn vụ việc. Bài đọc giúp bạn chuẩn bị giấy tờ và biết nơi hỏi.'],
  [/(đạo|tôn giáo).*(tốt hơn|đúng hơn|hơn kém|nào tốt|nào đúng)|bỏ đạo|theo đạo nào|cải đạo|(dao|ton giao).*(tot hon|dung hon)|bo dao/, 'Các truyền thống được giới thiệu ngang hàng. Cổng không so hơn kém, không khuyên theo hay bỏ.'],
];
const CHINH_TRI = /(^|\s)(đảng|dang nao|bầu cử|biểu tình|đa đảng|chính quyền|lật đổ|chủ quyền|hoàng sa|trường sa)(\s|$)/;

function khoiGap(loai) {
  const l = LOAI[loai];
  return `<div class="gap" role="alert"><h2>Cần giúp ngay</h2><p>${esc(l.loi)}</p><ul>${l.so.map(s => `<li><a href="tel:${s.so.replace(/ /g, '')}">${esc(s.so)}</a><span>${esc(s.ten)}<br><span class="nho">${esc(s.gio)}</span></span></li>`).join('')}</ul><p class="nho">Số tra lại ngày ${NGAY_TRA}. Không gọi được thì gọi 115 hoặc tới cơ sở y tế gần nhất. <a href="https://daynentang.com/can-giup-ngay/">Xem đủ các số và việc nên làm trong lúc chờ</a>.</p></div>`;
}

const DOC_THEM = {
  'tu-hai': [['tn', 'bai/suc-khoe-tam-than/'], ['dn', 'khoa-hoc/cham-tam-tri-co-ban/tuan-8/ket-noi/'], ['dn', 'khoa-hoc/cham-tam-tri-co-ban/tuan-10/ke-hoach-giu-vung/']],
  'bao-luc': [['tn', 'danh-ba/']],
  'tre-em': [['dn', 'khoa-hoc/lon-len-an-toan/'], ['tn', 'danh-ba/']],
  'bi-giu': [['tn', 'danh-ba/']],
  'ngo-doc': [['hs', 'cach-hoc-cach-nghi/hs-42/']],
  'cap-cuu': [['hs', 'cach-hoc-cach-nghi/hs-40/'], ['hs', 'cach-hoc-cach-nghi/hs-38/'], ['hs', 'cach-hoc-cach-nghi/hs-39/']],
};
let luot = 0;
async function hoi(cau, cuon) {
  cau = cau.trim();
  const o = $('#ket'), so = ++luot;
  if (cau.length < 2) { o.hidden = true; o.innerHTML = ''; sangVung([]); noi('nghe', 'Cứ kể như nói với một người quen, tôi chỉ bài cho.'); return; }
  // khối khẩn cấp không chờ mục lục tải xong
  const gap = nhanRa(cau);
  let ra = gap ? khoiGap(gap) : '';
  if (!cm) { o.hidden = false; o.innerHTML = ra + '<p>Đang mở mục lục…</p>'; }
  let d;
  try { d = await du; await sanSang; } catch { o.innerHTML = ra + '<p class="the canh">Chưa tải được mục lục. Bạn kiểm tra mạng rồi tải lại trang nhé.</p>'; return; }
  if (so !== luot) return;
  const thuong = cau.toLowerCase().normalize('NFC');
  if (CHINH_TRI.test(thuong) && !gap) {
    o.innerHTML = '<h2>Cổng không bàn chuyện này</h2><p>Bạn thử hỏi về dạy con, sức khỏe, công việc, buôn bán hoặc tiếng Anh nhé.</p>';
    o.hidden = false; sangVung([]); noi('chua', 'Chuyện này tôi không chỉ đường được.'); return;
  }
  let { ket, chac, y } = tim(cm, cau, 40), ds = ket.map(k => k.bai);
  // Lúc khẩn cấp không đưa bài tìm theo chữ (dễ ra bài nói về cái chết, về thuốc): chỉ đưa bài chọn tay, hoặc không đưa bài nào
  if (gap) { ds = (DOC_THEM[gap] || []).map(([s, p]) => d.bai.find(b => b.s === s && b.p === p)).filter(Boolean); chac = 'co'; }
  const nhac = KHONG_TRA_LOI.find(([m]) => m.test(thuong));
  if (nhac) ra += `<p class="the canh">${nhac[1]}</p>`;
  if (gap) ra += ds.length ? '<h2>Khi đã an toàn, đọc thêm</h2>' : '';
  else if (chac === 'co') ra += '<h2>Bài nên đọc</h2>';
  else if (chac === 'gan' && ds.length) ra += '<h2>Có thể là mấy bài này</h2><p>Chưa chắc đúng ý bạn. Thử thêm một hai chữ nữa cũng được.</p>';
  else ra += `<h2>Chưa có bài về việc này</h2>${ds.length ? '<p>Dưới đây là bài gần nhất, chỉ gần đúng thôi.</p>' : '<p>Bạn thử gõ cách khác, hoặc chọn việc ở bên dưới.</p>'}`;
  if (gap || chac !== 'co') y = [];
  o.innerHTML = ra + '<div id="ds-ket"></div>'; o.hidden = false;
  xemKet = { d, y, nghia: -1, trang: '', so: chac === 'khong' ? 3 : 5, ds: chac === 'khong' ? ds.slice(0, 3) : ds, loc: !gap && chac !== 'khong' };
  veKet();
  if (y.length) noi('nghe', 'Chữ này có mấy nghĩa. Ý bạn là việc nào bên dưới?');
  else noi(gap ? 'gap' : chac === 'co' ? 'thay' : 'chua', gap ? 'Xem số điện thoại ngay bên dưới.' : chac === 'co' ? 'Có rồi. Bạn đọc bài đầu trước nhé.' : chac === 'gan' ? 'Tôi đoán là lối này, bạn xem thử.' : 'Chỗ này tôi chưa có lối đi.');
  if (cuon) o.scrollIntoView({ block: gap ? 'start' : 'nearest' });
}

// ---- danh sách kết quả: hỏi lại khi chữ có nhiều nghĩa, lọc theo trang, xem thêm
let xemKet = null;
function veKet(diem) {
  const { d, y, nghia, trang, so, ds, loc } = xemKet, o = $('#ds-ket');
  const goc = nghia < 0 ? ds : y[nghia].bai;
  const cacTrang = loc ? [...new Set(goc.map(b => b.s))] : [];
  const het = goc.filter(b => !trang || b.s === trang), hien = het.slice(0, so);
  const nut = (ten, gt, chon, loai) => `<button type="button" class="loc" data-${loai}="${gt}" aria-pressed="${chon}">${esc(ten)}</button>`;
  let ra = '';
  if (y.length) ra += `<div class="hoi-lai" role="group" aria-label="Ý bạn là"><p>Ý bạn là:</p>${y.map((n, i) => nut(n.ten, i, i === nghia, 'nghia')).join('')}</div>`;
  if (!y.length && goc.length > 5 && cacTrang.length > 1) ra += `<div class="hoi-lai" role="group" aria-label="Chỉ tìm trong"><p>Chỉ tìm trong:</p>${cacTrang.map(m => nut(d.vung[m].ten, m, m === trang, 'trang')).join('')}</div>`;
  if (hien.length) ra += dsBai(d, hien) + (hien.some(b => b.n) ? GHI_NHAY : '');
  if (het.length > so) ra += `<div class="lui"><button type="button" data-them>Xem thêm ${Math.min(10, het.length - so)} bài</button></div>`;
  o.innerHTML = ra; toMau(o);
  sangVung([...new Set(hien.map(b => b.s))]);
  if (diem) o.querySelector(diem)?.focus({ preventScroll: true });
}
$('#ket').addEventListener('click', e => {
  const b = e.target.closest('#ds-ket button'); if (!b) return;
  const k = xemKet, { nghia, trang } = b.dataset;
  if (nghia !== undefined) {
    k.nghia = +nghia === k.nghia ? -1 : +nghia; k.trang = ''; k.so = 5; veKet(`[data-nghia="${nghia}"]`);
    if (k.nghia >= 0) noi('thay', 'Vậy thì đọc mấy bài này nhé.');
  } else if (trang) { k.trang = trang === k.trang ? '' : trang; k.so = 5; veKet(`[data-trang="${trang}"]`); }
  else { const tu = k.so; k.so += 10; veKet(`.bai li:nth-child(${tu + 1}) a`); }
});

const oHoi = $('#o-hoi');
let cho;
oHoi.addEventListener('input', () => { clearTimeout(cho); noi('nghe'); cho = setTimeout(() => hoi(oHoi.value), 350); });
oHoi.addEventListener('focus', () => nguoi.dataset.tt === 'chao' && noi('nghe'));
$('#hoi').addEventListener('submit', e => { e.preventDefault(); clearTimeout(cho); hoi(oHoi.value, true); if (matchMedia('(pointer:coarse)').matches) oHoi.blur(); });
$('#goi-y').addEventListener('click', e => { if (e.target.tagName === 'BUTTON') { oHoi.value = e.target.textContent; hoi(oHoi.value, true); } });

// ---- nút chọn: việc → tình huống → bài
function veCay(d, i = -1, j = -1, nhan = true) {
  const o = $('#cay');
  if (i < 0) {
    o.innerHTML = `<div class="o-chon">${d.nhom.map((n, k) => `<button type="button" class="nut phu" data-i="${k}">${esc(n.ten)}</button>`).join('')}</div>`;
  } else if (j < 0) {
    const n = d.nhom[i];
    o.innerHTML = `<p class="hoi-tiep">${esc(n.ten)}. ${esc(n.cau)}</p><div class="o-chon dai">${n.loi.map((l, k) => `<button type="button" class="nut phu" data-i="${i}" data-j="${k}">${esc(l[0])}</button>`).join('')}</div><div class="lui"><button type="button" data-i="-1">Quay lại</button><button type="button" data-bd>Xem bản đồ</button></div>`;
  } else {
    const n = d.nhom[i], l = n.loi[j], ds = l[1].map(x => d.bai[x]);
    o.innerHTML = `<p class="hoi-tiep">${esc(l[0])}</p>${dsBai(d, ds)}${ds.some(b => b.n) ? GHI_NHAY : ''}<div class="lui"><button type="button" data-i="${i}">Quay lại</button><button type="button" data-i="-1">Chọn việc khác</button><button type="button" data-bd>Xem bản đồ</button></div>`;
    toMau(o); sangVung([...new Set(ds.map(b => b.s))]);
  }
  if (nhan) { o.tabIndex = -1; o.focus({ preventScroll: true }); const r = $('#chon').getBoundingClientRect(); if (r.top < 0) $('#chon').scrollIntoView(); }
}
du.then(d => {
  veCay(d, -1, -1, false);
  $('#cay').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if ('bd' in b.dataset) { doiKieu('ve'); $('#ban-do-khu').scrollIntoView(); return; }
    veCay(d, +b.dataset.i, b.dataset.j === undefined ? -1 : +b.dataset.j);
  });
}).catch(() => { $('#cay').innerHTML = '<p>Chưa tải được mục lục. Bạn tải lại trang nhé.</p>'; });

// ---- bản đồ
const nho = $('#ban-nho');
function diToi(ma) { nho.style.setProperty('--bx', CHO_DUNG[ma][0] + 'px'); nho.style.setProperty('--by', CHO_DUNG[ma][1] + 'px'); }
function sangVung(ds) {
  document.querySelectorAll('.vung').forEach(v => v.classList.toggle('sang', ds.includes(v.dataset.vung)));
  if (ds.length) diToi(ds[0]);
}
const liBai = (d, b) => `<li><a href="${esc(link(d, b))}">${esc(b.t)}</a></li>`;
function moTam(html, nhan) {
  const t = $('#tam'); t.innerHTML = html; t.hidden = false;
  t.focus({ preventScroll: true });
  if (nhan && matchMedia('(max-width:899px)').matches) t.scrollIntoView({ block: 'start' });
}
$('#ban-do').addEventListener('click', async e => {
  const a = e.target.closest('a'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
  e.preventDefault();
  let d; try { d = await du; } catch { if (a.dataset.vung) location.href = a.href.baseVal; return; }
  if (a.dataset.vung) {
    const m = a.dataset.vung, v = d.vung[m];
    sangVung([m]);
    moTam(`<h3>${esc(v.ten)}</h3><p>${esc(v.cau)}</p><p class="nho">${esc(v.noi)}, ${d.so_bai[m].toLocaleString('vi-VN')} bài.</p><h4>Nên đọc trước</h4><ol>${v.truoc.map(i => liBai(d, d.bai[i])).join('')}</ol><h4>Các chủ đề</h4><ul>${v.chu_de.map(i => liBai(d, d.bai[i])).join('')}</ul><a class="nut" href="${esc(d.mien[m])}">Sang ${esc(v.site)}</a>`, true);
  } else {
    const [ten, so] = d.tinh[+a.dataset.tinh], ds = so.map(i => d.bai[i]);
    sangVung([...new Set(ds.map(b => b.s))]);
    moTam(`<h3>${esc(ten)}</h3><p>Lối đi qua nhiều trang, đọc từ trên xuống.</p><ol>${ds.map(b => `<li><a href="${esc(link(d, b))}">${esc(b.t)}<br><span class="nho">${esc(d.vung[b.s].site)}${b.k ? ', kiểm tra ngày ' + ngay(b.k) : ''}</span></a></li>`).join('')}</ol>`, true);
  }
});
function doiKieu(k) {
  $('#khung-ve').hidden = k === 'ds'; $('#ds-trang').classList.toggle('mo', k === 'ds');
  if (k === 'ds') $('#tam').hidden = true;
  document.querySelectorAll('#kieu button').forEach(b => b.setAttribute('aria-pressed', b.dataset.kieu === k));
}
$('#kieu').addEventListener('click', e => e.target.dataset.kieu && doiKieu(e.target.dataset.kieu));

// ---- dùng khi mất mạng và cài lên điện thoại
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js');
const mang = () => { $('#mat-mang').hidden = navigator.onLine; };
addEventListener('online', mang); addEventListener('offline', mang); mang();
let moiCai = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); moiCai = e; $('#cai').hidden = false; });
$('#cai').addEventListener('click', () => { moiCai?.prompt(); moiCai = null; $('#cai').hidden = true; });
