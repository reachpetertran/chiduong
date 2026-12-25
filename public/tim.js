// Bộ tìm bài. Chạy trên máy người đọc, không gửi gì đi, không dùng AI.
// Dùng chung cho trang (app.js) và bộ chấm điểm (thu/cham.mjs).

const DAU = { '\u0300': '1', '\u0301': '2', '\u0309': '3', '\u0303': '4', '\u0323': '5' };
const VIET_TAT = { ko: 'không', k: 'không', hok: 'không', hong: 'không', dc: 'được', đc: 'được', ntn: 'như thế nào', mn: 'mọi người', ny: 'người yêu', tl: 'trả lời', sdt: 'số điện thoại', đt: 'điện thoại', dt: 'điện thoại', cty: 'công ty', nv: 'nhân viên', kh: 'khách hàng', hđ: 'hợp đồng', bh: 'bảo hiểm', tmdt: 'thương mại điện tử', tmđt: 'thương mại điện tử', gplx: 'giấy phép lái xe', attp: 'an toàn thực phẩm', vs: 'với' };
const DUNG = new Set(('thì là mà của và với cho có bị được các những một này đó kia ấy nào gì sao làm thế như ở tại từ đến tới khi nếu vì để ra vào lên xuống đi về lại còn đã đang sẽ rồi nữa quá lắm rất hoài mãi cứ hay hoặc không chưa chẳng đừng thôi nhé ạ à ư hả vậy thiệt tôi mình em anh chị ba bạn tui nên phải cần muốn biết cách bao nhiêu mấy đâu ai trong ngoài trên dưới trước sau cả mọi mỗi thấy nhà người').split(' '));
const TIENG_ANH = /tiếng anh|anh văn|english|ielts|listening|speaking|writing|reading|grammar|vocabulary|phát âm|ngữ pháp|từ vựng|\bband\b|tieng anh|anh van|phat am|ngu phap|tu vung/;

/** Một tiếng → [khóa có dấu, khóa không dấu]. Dấu thanh chuyển về cuối nên "hoà" và "hòa" là một. */
export function khoa(tieng) {
  let goc = '', thanh = '';
  for (const c of tieng.normalize('NFD')) {
    if (DAU[c]) thanh = DAU[c]; else goc += c;
  }
  goc = goc.normalize('NFC');
  if (/^[bcdđghklmnpqrstvx]+y$/.test(goc)) goc = goc.slice(0, -1) + 'i';
  return [goc + thanh, goc.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')];
}

export function tach(chuoi) {
  return (chuoi || '').toLowerCase().normalize('NFC').replace(/[’']/g, '').match(/[\p{L}\p{N}]+/gu) || [];
}

const nhoKhoa = new Map();
function khoaNho(t) {
  let k = nhoKhoa.get(t);
  if (!k) nhoKhoa.set(t, k = khoa(t));
  return k;
}
function chuoiKhoa(s) {
  let a = ' ', b = ' ';
  for (const t of tach(s)) { const k = khoaNho(t); a += k[0] + ' '; b += k[1] + ' '; }
  return [a, b];
}
const DUNG_CO = new Set([...DUNG].map(t => khoa(t)[0]));
const DUNG_TRON = new Set([...DUNG].map(t => khoa(t)[1]));

export function tachCau(cau) {
  const tu = [];
  for (const t of tach(cau)) for (const u of (VIET_TAT[t] || t).split(' ')) tu.push(u);
  const co = tu.map(t => khoaNho(t));
  return { co: co.map(k => k[0]), tron: co.map(k => k[1]), khongDau: tu.length > 0 && co.every(k => k[0] === k[1]) };
}

// Lứa tuổi của bài: theo ghi chú của bài, hoặc theo khóa
const TUOI_KHOA = [['khoa-hoc/gia-dinh-0-2', 0, 2], ['khoa-hoc/gia-dinh-2-8', 2, 8], ['khoa-hoc/gia-dinh-10-14', 10, 14], ['khoa-hoc/lon-len-an-toan', 10, 14], ['khoa-hoc/hieu-minh', 13, 17], ['goc-tre', 6, 12],
  ['tuoi/nhu-nhi', 0, 0], ['tuoi/an-dam', 0, 1], ['tuoi/tre-nho', 1, 2], ['tuoi/mam-non', 3, 5], ['tuoi/tieu-hoc', 6, 11], ['tuoi/vi-thanh-nien', 12, 17]];
function khoangTuoi(b) {
  const k = TUOI_KHOA.find(([p]) => b.p.startsWith(p));
  if (k) return [k[1], k[2]];
  const m = b.s === 'hs' || b.s === 'bv' ? /^(\d+)-(\d+)$/.exec(b.a || '') : null;
  return m ? [+m[1], +m[2]] : null;
}
/** "lớp 5", "5 tuổi", "8 tháng" trong câu hỏi → [tuổi, câu đã bỏ phần đó] */
export function docTuoi(cau) {
  let tuoi = null;
  const con = cau.normalize('NFC').replace(/(lớp|lop)\s*(\d{1,2})(?!\d)|(\d{1,3})\s*(tuổi|tuoi|tháng|thang)(?![\p{L}])/giu, (ca, lop, n, so, dv) => {
    if (lop ? +n < 1 || +n > 12 : /th/i.test(dv) ? +so > 24 || !/bé|con|trẻ|\bbe\b|\btre\b/i.test(cau) : +so > 18) return ca;
    tuoi = lop ? +n + 5 : /th/i.test(dv) ? Math.floor(+so / 12) : +so;
    return ' ';
  });
  return tuoi === null ? [null, cau] : [tuoi, con.trim() || cau];
}

/** Lập chỉ mục từng đợt: yield giữa các đợt để máy yếu không bị đứng hình. */
function* dungChiMuc(du) {
  const khoaBai = du.khoa.slice().sort((a, b) => b[0].length - a[0].length);
  const nguCanh = new Map(khoaBai.map(([p, s]) => [p, chuoiKhoa(s)]));
  const muc = [];
  for (const [i, b] of du.bai.entries()) {
    if (i % 100 === 99) yield;
    const ma = b.s + '/' + b.p;
    const nc = khoaBai.filter(([p]) => ma.startsWith(p)).map(([p]) => nguCanh.get(p));
    const t = chuoiKhoa(b.t), m = chuoiKhoa(b.m);
    // mỗi từ khóa một khoảng riêng, để không ghép nhầm hai từ khóa đứng cạnh nhau
    const w = (b.w || '').split(';').map(chuoiKhoa), noi = (l, h) => l.map(x => x[h]).join('·');
    muc.push({ i, t, m, w: [noi(w, 0), noi(w, 1)], c: [noi(nc, 0), noi(nc, 1)], dai: t[1].split(' ').length - 2 });
  }
  // độ hiếm của từng tiếng
  const dem = [new Map(), new Map()];
  const hoi = du.hoi.map(([cau, so]) => ({ so, cau: cau.map(tachCau) }));
  const co = [new Map(), new Map()]; // tiếng → các bài có tiếng đó (kể cả từ bối cảnh)
  for (const x of muc) for (const h of [0, 1]) {
    if (!h && x.i % 150 === 149) yield;
    for (const t of new Set((x.t[h] + x.m[h]).trim().split(/ +/))) dem[h].set(t, (dem[h].get(t) || 0) + 1);
    for (const t of new Set((x.t[h] + x.m[h] + x.w[h] + x.c[h]).trim().split(/[ ·]+/))) { const l = co[h].get(t); if (l) l.push(x.i); else co[h].set(t, [x.i]); }
  }
  const cap = [new Map(), new Map()]; // cặp hai tiếng → số bài có cặp đó
  for (const x of muc) for (const h of [0, 1]) {
    if (!h && x.i % 150 === 149) yield;
    const ds = new Set();
    for (const doan of [x.t[h], x.m[h], ...x.w[h].split('·')]) { const t = doan.trim().split(/ +/); for (let i = 1; i < t.length; i++) ds.add(t[i - 1] + ' ' + t[i]); }
    for (const c of ds) cap[h].set(c, (cap[h].get(c) || 0) + 1);
  }
  const N = muc.length;
  const hiem = (t, h) => Math.log(1 + N / ((dem[h].get(t) || 0) + 0.7));
  const nghia = du.nghia.map(nhom => nhom.map(tachCau));
  return { du, muc, hoi, hiem, nghia, co, cap, N, chuaCo: (du.chua || []).map(tachCau),
    chuDe: (du.chu_de || []).map(([goi, y]) => ({ goi: goi.map(tachCau), y, ten: y.map(([t]) => tachCau(t)) })), tuoi: du.bai.map(khoangTuoi) };
}

export function lapChiMuc(du) {
  const g = dungChiMuc(du);
  let b; do b = g.next(); while (!b.done);
  return b.value;
}
export async function lapChiMucDan(du) {
  const g = dungChiMuc(du);
  let b; while (!(b = g.next()).done) await new Promise(ok => setTimeout(ok));
  return b.value;
}

const laDung = (t, h) => (h ? DUNG_TRON : DUNG_CO).has(t);

/** Độ giống giữa câu hỏi và một cách hỏi mẫu, từ 0 đến 1. */
function giong(cm, q, m) {
  const h = q.khongDau ? 1 : 0, a = h ? q.tron : q.co, b = h ? m.tron : m.co;
  const nang = t => cm.hiem(t, h) * (laDung(t, h) ? 0.15 : 1);
  const doi = x => { const r = new Map(); x.forEach((t, i) => { r.set(t, nang(t)); if (i) { const p = x[i - 1]; r.set(p + ' ' + t, (nang(p) + nang(t)) * (laDung(p, h) && laDung(t, h) ? 0.2 : 0.6)); } }); return r; };
  const A = doi(a), B = m['_' + h] || (m['_' + h] = doi(b));
  let chung = 0, ta = 0, tb = 0;
  let quy = 0, thieu = false; // tiếng hiếm nhất trong câu hỏi: mẫu không có nó thì khó mà cùng chuyện
  for (const [t, w] of A) {
    ta += w;
    if (B.has(t)) chung += w;
    if (!t.includes(' ') && w > quy) { quy = w; thieu = !B.has(t); }
  }
  for (const w of B.values()) tb += w;
  return chung ? chung / (0.55 * ta + 0.45 * tb) * (thieu ? 0.85 : 1) : 0;
}

function chua(chuoi, cum) { return chuoi.includes(' ' + cum + ' '); }

// Chữ đệm khi hỏi: bỏ đi để thấy chủ đề chính của câu
const DEM = new Set([...DUNG_CO, ...'bài về tìm đọc học hỏi hiểu thêm bị bớt hơn giúp chỉ xin cho hãy lúc'.split(' ').map(t => khoa(t)[0])]);
const DEM_TRON = new Set([...DEM].map(t => t.replace(/\d$/, '')).map(t => khoa(t)[1]));

/** Các chủ đề khớp câu hỏi, sát nhất trước: [{y, phu}] với phu là phần câu hỏi mà chủ đề nói tới (0–1). */
function timChuDe(cm, tu, h) {
  const nang = t => cm.hiem(t, h) * ((h ? DEM_TRON : DEM).has(t) ? 0.12 : 1);
  const tong = tu.reduce((s, t) => s + nang(t), 0) || 1, ra = [];
  for (const c of cm.chuDe) {
    let tot = 0, dai = 0, goi = null;
    for (const g of c.goi) {
      const a = h ? g.tron : g.co;
      let i = tu.indexOf(a[0]);
      for (; i >= 0; i = tu.indexOf(a[0], i + 1)) {
        // đủ các tiếng, đúng thứ tự, cho phép xen một tiếng nếu cách gọi từ ba tiếng trở lên
        let j = i, k = 1, xen = 0;
        while (k < a.length && j + 1 < tu.length) { if (tu[j + 1] === a[k]) { j++; k++; } else if (a.length > 2 && !xen && tu[j + 2] === a[k]) { xen = 1; j++; } else break; }
        if (k < a.length) continue;
        const phu = a.reduce((s, t) => s + nang(t), 0) / tong * (xen ? 0.9 : 1);
        if (phu > tot) { tot = phu; dai = a.length; goi = a; }
      }
    }
    if (tot) ra.push({ y: c.y, ten: c.ten, goi, phu: Math.min(1, tot), dai });
  }
  return ra.sort((a, b) => b.phu - a.phu || b.dai - a.dai);
}

/** Trả về {ket: [{bai, diem, phu}], chac: 'co'|'gan'|'khong'} */
export function tim(cm, cau, gioiHan = 5) {
  const [tuoi, cauGon] = docTuoi(cau);
  const q = tachCau(cauGon);
  if (!q.co.length) return { ket: [], chac: 'khong', y: [] };
  // gõ sai dấu ("trầm cãm"): có tiếng không gặp ở bài nào mà bỏ dấu thì gặp, nên tìm theo chữ không dấu
  const saiDau = !q.khongDau && q.co.some((t, i) => !cm.co[0].has(t) && cm.co[1].has(q.tron[i]) && q.tron[i].length > 1);
  if (saiDau) q.khongDau = true;
  const h = q.khongDau ? 1 : 0;
  const tu = h ? q.tron : q.co;
  const noiTA = TIENG_ANH.test(cau.toLowerCase().normalize('NFC'));

  // hỏi IELTS mà không nhắc tới con: đưa bài người lớn trước
  const choNguoiLon = /ielts|band/i.test(cau) && !q.tron.some(t => ['con', 'be', 'tre', 'chau', 'kids', 'flyers', 'tuoi', 'lop'].includes(t));

  // đơn vị tìm: từng tiếng, cụm hai tiếng, và cụm gần nghĩa
  const don = [];
  // từ ghép ("đầu tư", "tiểu đường"): hai tiếng hay đi cùng nhau thì phải gặp cả cặp mới tính đủ
  const ghep = tu.map(() => null);
  for (let i = 1; i < tu.length; i++) {
    const a = tu[i - 1], b = tu[i];
    if (laDung(a, h) && laDung(b, h)) continue;
    const n = (cm.cap[h].get(a + ' ' + b) || 0), na = (cm.co[h].get(a) || []).length, nb = (cm.co[h].get(b) || []).length;
    if (n >= 2 && n * cm.N > 6 * na * nb) { ghep[i - 1] = ghep[i - 1] || a + ' ' + b; ghep[i] = a + ' ' + b; }
  }
  tu.forEach((t, i) => {
    if (!laDung(t, h)) don.push({ cum: t, w: cm.hiem(t, h), goc: 1, ghep: ghep[i], tron: !h && q.co[i] === q.tron[i] });
    if (i) {
      const p = tu[i - 1], d1 = laDung(p, h), d2 = laDung(t, h);
      if (!(d1 && d2)) don.push({ cum: p + ' ' + t, w: (cm.hiem(p, h) + cm.hiem(t, h)) * (d1 || d2 ? 0.3 : 0.9), doi: 1 });
    }
  });
  if (!don.some(d => d.goc)) tu.forEach(t => don.push({ cum: t, w: cm.hiem(t, h) * 0.4, goc: 1 }));
  const cauNoi = ' ' + tu.join(' ') + ' ';
  for (const nhom of cm.nghia) {
    const co = nhom.find(x => chua(cauNoi, (h ? x.tron : x.co).join(' ')));
    if (!co) continue;
    const dai = (h ? co.tron : co.co).reduce((s, t) => s + cm.hiem(t, h), 0);
    const khac = nhom.filter(x => x !== co).map(x => (h ? x.tron : x.co).join(' '));
    don.push({ nhom: khac, tu: new Set(h ? co.tron : co.co), w: dai * 0.6 });
  }
  const tong = don.reduce((s, d) => s + (d.goc ? d.w : 0), 0);

  const diem = new Float64Array(cm.N), phu = new Float64Array(cm.N);
  const da = new Map(); // bài → các tiếng của câu hỏi đã gặp
  for (const d of don) {
    const v = new Map();
    for (const c of d.nhom || [d.cum]) {
      // chỉ xét các bài có tiếng hiếm nhất của cụm
      let ds = null;
      for (const t of c.split(' ')) { const l = cm.co[h].get(t) || []; if (!ds || l.length < ds.length) ds = l; }
      if (d.tron) ds = cm.co[1].get(c) || [];
      for (const i of ds) {
        const x = cm.muc[i];
        let u = 0;
        if (chua(x.t[h], c)) u = 2.2 + 2.2 / (1 + x.dai / 4);
        else if (d.tron && chua(x.t[1], c)) u = 0.8;
        if (chua(x.m[h], c)) u += 1;
        if (chua(x.w[h], c)) u += c.includes(' ') ? 2.4 : 1.6;
        if (chua(x.c[h], c)) u += 0.8;
        if (d.ghep && u && !chua(x.t[h], d.ghep) && !chua(x.m[h], d.ghep) && !chua(x.w[h], d.ghep) && !chua(x.c[h], d.ghep)) u *= 0.2;
        if (u > (v.get(i) || 0)) v.set(i, u);
      }
    }
    for (const [i, u] of v) {
      diem[i] += u * d.w;
      let g = da.get(i);
      if (!g) da.set(i, g = new Set());
      if (d.goc) { phu[i] += d.w * Math.min(1, u); g.add(d.cum); }
      else if (d.nhom) for (const t of d.tu) if (!g.has(t) && !laDung(t, h)) { phu[i] += cm.hiem(t, h) * 0.8; g.add(t); }
    }
  }
  for (const i of da.keys()) {
    const b = cm.du.bai[i], f = Math.min(1, phu[i] / tong);
    let he = 0.25 + 0.75 * f;
    if (choNguoiLon && b.p.startsWith('kids/')) he *= 0.4;
    if (b.s === 'ta' && !noiTA) he *= 0.3;
    else if (b.i) he *= 0.75;
    if (b.g) he *= 1.1;
    if (tuoi !== null && cm.tuoi[i]) he *= tuoi >= cm.tuoi[i][0] && tuoi <= cm.tuoi[i][1] ? 1.5 : 0.35;
    diem[i] *= he / tong;
    phu[i] = f;
  }
  // câu thường gặp
  const ghim = new Map();
  let giongNhat = 0;
  for (const m of cm.hoi) {
    let g = 0;
    for (const c of m.cau) g = Math.max(g, giong(cm, q, c));
    if (g < 0.3) continue;
    giongNhat = Math.max(giongNhat, g);
    m.so.forEach((i, thu) => ghim.set(i, Math.max(ghim.get(i) || 0, g * (1 - 0.09 * thu))));
  }
  for (const [i, g] of ghim) { diem[i] += 7 * g * g + 1.5 * g; phu[i] = 1 - (1 - phu[i]) * (1 - Math.min(1, g * 1.1)); }

  // chủ đề: câu hỏi càng gọn đúng tên chủ đề thì bài chọn tay càng lên trước
  const hopTuoi = i => (tuoi === null || !cm.tuoi[i] ? 0 : tuoi >= cm.tuoi[i][0] && tuoi <= cm.tuoi[i][1] ? 1 : -1);
  let cd = timChuDe(cm, tu, h);
  if (tuoi !== null) { // "vào lớp 1" cũng là tên chủ đề
    const du = tachCau(cau), ca = timChuDe(cm, h ? du.tron : du.co, h);
    if ((ca[0]?.phu || 0) > (cd[0]?.phu || 0)) cd = ca;
  }
  cd = cd.filter(c => c.phu >= 0.34);
  let y = [];
  cd.slice(0, 3).forEach((c, thu) => {
    // nghĩa nào hợp tuổi, hoặc có tên nhắc tới các chữ còn lại của câu hỏi, thì lên trước
    const conLai = tu.filter(t => !c.goi.includes(t) && !laDung(t, h));
    const hop = c.y.map(([, so], n) => {
      const ten = h ? c.ten[n].tron : c.ten[n].co;
      return (tuoi === null ? 0 : 5 * Math.max(...so.map(hopTuoi)) + (/ (con|tre|be) /.test(` ${c.ten[n].tron.join(' ')} `) ? 3 : 0)) + conLai.reduce((s, t) => s + (ten.includes(t) ? cm.hiem(t, h) : 0), 0);
    });
    const cacY = c.y.map((n, i) => i).sort((a, b) => hop[b] - hop[a] || a - b).map(i => c.y[i]);
    if (!thu && cacY.length > 1 && c.phu >= 0.6) y = cacY.map(([ten, so]) => ({ ten, bai: so.map(i => cm.du.bai[i]) }));
    // nghĩa đầu đưa ba bài, mỗi nghĩa sau đưa một bài; câu càng dài thì càng nhường cho phần tìm theo chữ
    cacY.forEach(([, so], n) => so.forEach((i, k) => {
      if (n && k) return;
      const g = (c.phu > 0.95 ? 13 : 9) * c.phu * c.phu * (thu ? 0.6 : 1) * (1 - 0.06 * (n ? 3 + n : k)) * (hopTuoi(i) < 0 ? 0.3 : 1);
      if (g > 0.5) { diem[i] += g; phu[i] = Math.max(phu[i], c.phu); }
    }));
  });

  const cao = Math.max(...diem);
  // bỏ bài chỉ dính vài chữ khi đã có bài khớp hơn hẳn
  const phuDau = phu[diem.indexOf(cao)] || 0;
  const xep = [...diem.keys()].filter(i => diem[i] > 0 && (diem[i] === cao || diem[i] >= (phu[i] >= 0.55 * phuDau ? 0.12 : 0.35) * cao)).sort((a, b) => diem[b] - diem[a]);
  const ket = xep.slice(0, gioiHan).map(i => ({ bai: cm.du.bai[i], diem: diem[i], phu: phu[i] }));
  const dau = ket[0];
  // chắc chắn khi có chủ đề hoặc câu thường gặp khớp, hoặc bài đầu có ít nhất một cụm liền nhau của câu hỏi
  const cumLien = don.filter(d => d.doi && d.cum.split(' ').every(t => !laDung(t, h))).map(d => d.cum);
  const x0 = dau && cm.muc[xep[0]];
  const lien = !cumLien.length || cumLien.some(c => ['t', 'm', 'w', 'c'].some(o => chua(x0?.[o][h] || '', c)));
  const vung = lien || giongNhat >= 0.45 || (cd[0]?.phu || 0) >= 0.5;
  // chủ đề biết rõ là chưa có bài (data/chua-co.txt): không nhận vơ bài trùng chữ
  const thieu = cm.chuaCo.some(x => chua(cauNoi, (h ? x.tron : x.co).join(' ')));
  const chac = !dau || thieu ? 'khong' : dau.phu >= 0.62 && vung ? 'co' : dau.phu >= 0.34 ? 'gan' : 'khong';
  return { ket, chac, giongNhat, y, tuoi };
}
