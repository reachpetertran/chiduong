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
  const N = muc.length;
  const hiem = (t, h) => Math.log(1 + N / ((dem[h].get(t) || 0) + 0.7));
  const nghia = du.nghia.map(nhom => nhom.map(tachCau));
  return { du, muc, hoi, hiem, nghia, co, N, chuaCo: (du.chua || []).map(tachCau) };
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

/** Trả về {ket: [{bai, diem, phu}], chac: 'co'|'gan'|'khong'} */
export function tim(cm, cau, gioiHan = 5) {
  const q = tachCau(cau);
  if (!q.co.length) return { ket: [], chac: 'khong' };
  const h = q.khongDau ? 1 : 0;
  const tu = h ? q.tron : q.co;
  const noiTA = TIENG_ANH.test(cau.toLowerCase().normalize('NFC'));

  // hỏi IELTS mà không nhắc tới con: đưa bài người lớn trước
  const choNguoiLon = /ielts|band/i.test(cau) && !q.tron.some(t => ['con', 'be', 'tre', 'chau', 'kids', 'flyers', 'tuoi', 'lop'].includes(t));

  // đơn vị tìm: từng tiếng, cụm hai tiếng, và cụm gần nghĩa
  const don = [];
  tu.forEach((t, i) => {
    if (!laDung(t, h)) don.push({ cum: t, w: cm.hiem(t, h), goc: 1, tron: !h && q.co[i] === q.tron[i] });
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

  const xep = [...diem.keys()].filter(i => diem[i] > 0).sort((a, b) => diem[b] - diem[a]);
  const ket = xep.slice(0, gioiHan).map(i => ({ bai: cm.du.bai[i], diem: diem[i], phu: phu[i] }));
  const dau = ket[0];
  // chủ đề biết rõ là chưa có bài (data/chua-co.txt): không nhận vơ bài trùng chữ
  const thieu = cm.chuaCo.some(x => chua(cauNoi, (h ? x.tron : x.co).join(' ')));
  const chac = !dau || thieu ? 'khong' : dau.phu >= 0.62 ? 'co' : dau.phu >= 0.34 ? 'gan' : 'khong';
  return { ket, chac, giongNhat };
}
