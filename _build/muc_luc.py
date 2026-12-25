#!/usr/bin/env python3
"""Gộp lessons.json của 9 trang thành public/data/muc-luc.json, kiểm từng đường dẫn với trang đã dựng.
Chạy:  python3 _build/muc_luc.py            (đọc các repo đặt cạnh nhau, xem KHO; đặt CHIDUONG_KHO để đổi thư mục gốc)
Trang nào thêm hoặc sửa bài: kéo repo đó về, chạy lại tệp này, chạy thu/cham.mjs, rồi đăng.
"""
import collections, glob, gzip, html, json, os, re, sys

GOC = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KHO = os.environ.get('CHIDUONG_KHO', os.path.dirname(GOC))
# mã: (tên miền, thư mục trang đã dựng)
TRANG = {
    'dn': ('https://daynentang.com/', 'daynentang/public'),
    'hs': ('https://hocsauhocrong.com/', 'hocsauhocrong/public'),
    'ta': ('https://www.tienganhcanban.com/', 'tienganhcanban/dist'),
    'th': ('https://tamhonkhoe.com/', 'tamhonkhoe/public'),
    'av': ('https://anuongvandong.com/', 'anuongvandong/public'),
    'kn': ('https://kynanglamviec.com/', 'kynanglamviec/public'),
    'kd': ('https://kinhdoanhnho.com/', 'kinhdoanhnho/public'),
    'tn': ('https://trachnhiemxahoi.com/', 'trachnhiemxahoi/public'),
    'bv': ('https://baovethiennhien.com/', 'baovethiennhien/public'),
}
# Trang mục lớn (khóa, chủ đề) cũng là đích đến. Không lấy trang hành chính.
MUC = {
    'hs': 'toan khoa-hoc doc-p4c hoi-nguon nha-khoa-hoc cong-dan cach-hoc-cach-nghi hoc-sau hoc-cung-con cac-mon nguoi-lon'.split(),
    'th': 'giao-thoa goc-tre khoa-hoc khoa-hoc/* khe khe/*'.split(),
    'dn': 'ca-nhan gia-dinh cong-cu can-giup-ngay khoa-hoc/* cong-cu/*'.split(),
    'bv': 'an-toan dat-nuoc-troi he-sinh-thai hoc-cung-con khoa-hoc-cong-dan loai-viet-nam nha-minh-nhe-tay nha-minh nhan-ai-dong-vat so-thien-nhien'.split(),
    'av': 'theo-tuoi'.split(),
    'kd': 'lo-trinh nganh-nghe chu-de/*'.split(),
    'tn': 'danh-ba tinh-huong nhom/*'.split(),
    'kn': 'lo-trinh lo-trinh/* ky-nang ky-nang/* tu-danh-gia tai-nguyen'.split(),
    'ta': 'ielts ielts/* kids kids/starters kids/movers kids/flyers kids/stories kids/ielts kids/sach-nho kids/tap-viet viet-nam viet-nam/*'.split(),
}
BO_TRANG = {'mien-tru', 'rieng-tu', 'gioi-thieu', 'nhat-ky-sua-doi', 'nguon-va-cap-nhat', 'khung-chuong-trinh', 'nguon-va-ban-quyen', 'bang-chung', ''}
GHI_DE = json.load(open(os.path.join(GOC, 'data', 'mo-ta-muc.json'), encoding='utf-8'))
loi = []


def gon(s, n=200):
    s = re.sub(r'\s+', ' ', html.unescape(s or '')).strip()
    if len(s) <= n:
        return s
    c = s[:n]
    return c[:c.rfind(' ')].rstrip(' ,;:–-') + '…'


def the(tep):
    h = open(tep, encoding='utf-8').read()
    t = re.search(r'<title>(.*?)</title>', h, re.S)
    d = re.search(r'<meta name="description" content="(.*?)"', h, re.S)
    return re.split(r' [–|—·] (?=[^–|—·]*$)', html.unescape(t[1]).strip())[0], html.unescape(d[1]) if d else ''


bai, thay = [], set()
dem = collections.OrderedDict()
for ma, (mien, thu_muc) in TRANG.items():
    goc = os.path.join(KHO, thu_muc)
    d = json.load(open(os.path.join(goc, 'lessons.json'), encoding='utf-8'))
    n = 0
    for b in d['bai']:
        u = b.get('url', '')
        if not u.startswith(mien):
            loi.append(f'{ma}: sai tên miền {u}'); continue
        p = u[len(mien):]
        if p.strip('/') in BO_TRANG:
            continue
        if not b.get('tieu_de'):
            loi.append(f'{ma}: thiếu tiêu đề {u}'); continue
        if not os.path.exists(os.path.join(goc, p, 'index.html')):
            loi.append(f'{ma}: không có trang {u}'); continue
        if (ma, p) in thay:
            loi.append(f'{ma}: trùng {u}'); continue
        thay.add((ma, p))
        mo = b.get('mo_ta') or ' '.join(b.get('muc_tieu') or [])
        if ma == 'ta':
            ielts = str(b['khoa']).startswith('ielts/')
            mo = '' if ielts else gon(mo, 110)
        o = {'s': ma, 'p': p, 't': gon(b['tieu_de'], 160)}
        if mo:
            o['m'] = gon(mo)
        t = b.get('tuoi')
        if t:
            o['a'] = ', '.join(t) if isinstance(t, list) else str(t)
        if b.get('phut'):
            o['f'] = b['phut']
        if b.get('kiem_ngay'):
            o['k'] = b['kiem_ngay']
        if b.get('chua_day_thu'):
            o['c'] = 1
        if b.get('cho_tre') or p.startswith('kids/'):
            o['r'] = 1
        if ma == 'ta' and ielts:
            o['i'] = 1  # buổi IELTS: chỉ hiện khi câu hỏi nói về tiếng Anh
        bai.append(o); n += 1
    m = 0
    for mau in MUC[ma]:
        for tep in sorted(glob.glob(os.path.join(goc, mau, 'index.html'))):
            p = os.path.relpath(os.path.dirname(tep), goc) + '/'
            if (ma, p) in thay:
                continue
            thay.add((ma, p))
            t, mo = the(tep)
            g = GHI_DE.get(f'{ma}/{p}', {})
            o = {'s': ma, 'p': p, 't': gon(g.get('t', t), 160), 'm': gon(g.get('m', mo)), 'g': 1}
            bai.append(o); m += 1
    dem[ma] = [n, m]

# Câu hỏi thường gặp, từ gần nghĩa, từ bối cảnh
def dong(tep):
    for d in open(os.path.join(GOC, 'data', tep), encoding='utf-8'):
        d = d.strip()
        if d and not d.startswith('#'):
            yield d


vi_tri = {b['s'] + '/' + b['p']: i for i, b in enumerate(bai)}
hoi = []
for d in dong('hoi-dap.txt'):
    cau, bai_dung = d.split('|')
    so = []
    for p in bai_dung.split():
        if p not in vi_tri:
            loi.append(f'hoi-dap: không có bài {p}')
        else:
            so.append(vi_tri[p])
    hoi.append([[c.strip() for c in cau.split(';') if c.strip()], so])
# Từ người đọc hay dùng mà tựa bài không có, viết tay cho từng bài
for d in dong('tu-khoa.txt'):
    p, tu = [c.strip() for c in d.split('|')]
    if p not in vi_tri:
        loi.append(f'tu-khoa: không có bài {p}')
    else:
        bai[vi_tri[p]]['w'] = re.sub(r'\s*;\s*', ';', tu)
# Trang Học sâu đặt tựa bài kiểu câu đố; trong bài có dòng "Ở trường gọi là: …" với tên chủ đề mà người đọc hay gõ
def ten_o_truong(b):
    tep = os.path.join(KHO, TRANG[b['s']][1], b['p'], 'index.html')
    chu = re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', open(tep, encoding='utf-8').read())))
    m = re.search(r'Ở trường gọi là:\s*(.*?)\.\s', chu)
    if not m:
        return ''
    t = re.sub(r'\[[^\]]*\]?|\([^)]*\)?', ' ', m[1])
    t = re.sub(r'(Suy luận|Kết nối tri thức|Chân trời sáng tạo|Cánh Diều|SGK\S*|bổ trợ (môn|phần)|Đã xác nhận.*)', ' ', t, flags=re.I)
    if re.search(r'chưa có|không có bài|không bám', t, re.I):
        return ''
    t = re.sub(r'\b(Toán|Tiếng Việt|Ngữ văn|Khoa học|Đạo đức|Khoa học tự nhiên|Vật lí|Hóa học|Sinh học) (\d+)', r'\1 lớp \2', t)
    t = re.sub(r'[Bb]ài \d+( (và|đến) (Bài )?\d+)*', ' ', t)
    return re.sub(r'\s*[,;:"“”.]+\s*', ';', re.sub(r'\s+', ' ', t)).strip(' ;')[:170]


for b in bai:
    if b['s'] == 'hs' and not b.get('g'):
        h = ten_o_truong(b)
        if h:
            b['w'] = ';'.join(filter(None, [b.get('w'), h]))
nghia = [[c.strip() for c in d.split(';')] for d in dong('dong-nghia.txt')]
khoa = [[c.strip() for c in d.split('|')] for d in dong('khoa.txt')]
for k, _ in khoa:
    if not any(v.startswith(k) for v in vi_tri):
        loi.append(f'khoa: tiền tố không khớp bài nào {k}')



def so_bai(ds, noi):
    ra = []
    for p in ds:
        if p in vi_tri:
            ra.append(vi_tri[p])
        else:
            loi.append(f'{noi}: không có bài {p}')
    return ra


# Người chỉ đường, hành tinh, vùng trên bản đồ
nhom = []
for d in open(os.path.join(GOC, 'data', 'chi-duong.txt'), encoding='utf-8').read().splitlines()[1:]:
    if d.startswith('# '):
        ma, ten, cau = [c.strip() for c in d[2:].split('|')]
        nhom.append({'ma': ma, 'ten': ten, 'cau': cau, 'loi': []})
    elif d.strip():
        ten, ds = [c.strip() for c in d.split('|')]
        nhom[-1]['loi'].append([ten, so_bai(ds.split(), 'chi-duong')])
tinh = [[d.split('|')[0].strip(), so_bai(d.split('|')[1].split(), 'hanh-tinh')] for d in dong('hanh-tinh.txt')]
# Bảng chủ đề: cách gọi → các nghĩa → bài
def tim_bai(k):
    trang, p = k.split(':', 1)
    ds = [i for v, i in vi_tri.items() if v.startswith(trang + '/') and v[len(trang) + 1:-1].endswith(p)
          and (v[len(trang) + 1:-1] == p or v[:-1].endswith('/' + p))]
    if len(ds) > 1:
        ds = [i for i in ds if bai[i]['p'].rstrip('/') == p] or ds
    if not ds:
        ds = [i for v, i in vi_tri.items() if v.startswith(trang + '/') and v[:-1].split('/')[-1].startswith(p + '-')]
    if len(ds) != 1:
        loi.append(f'chu-de: "{k}" khớp {len(ds)} bài')
    return ds[0] if ds else 0


chu_de, goi_roi = [], set()
for d in dong('chu-de.txt'):
    goi, phan = d.split(' | ', 1)
    goi = [g.strip() for g in goi.split(';')]
    for g in goi:
        if g in goi_roi:
            loi.append(f'chu-de: trùng cách gọi "{g}"')
        goi_roi.add(g)
    y = []
    for n in phan.split(' || '):
        m = re.match(r'(?:(.*?): )?((?:[a-z]{2}:\S+\s*)+)$', n.strip())
        if not m:
            loi.append(f'chu-de: không đọc được "{n}"'); continue
        y.append([m[1] or '', [tim_bai(k) for k in m[2].split()]])
    chu_de.append([goi, y])
chua = sum(([c.strip() for c in d.split('|')] for d in dong('chua-co.txt')), [])
vung = json.load(open(os.path.join(GOC, 'data', 'vung.json'), encoding='utf-8'))
for v in vung.values():
    v['truoc'] = so_bai(v['truoc'], 'vung'); v['chu_de'] = so_bai(v['chu_de'], 'vung')
# Chủ đề nhạy cảm: chỉ hiện tên bài và ngày kiểm tra, không hiện mô tả, để cổng không thành lời khuyên
NHAY = re.compile(r'^(av|kd|tn)/|^hs/cach-hoc-cach-nghi/(hs-(0[2567]|1[34567]|2[89]|3\d|4[0-2]|48|49|5[012]|6[3-9]|7\d)|tl-13)/|^hs/cong-dan/cd-(07|08|1[5-8]|2[0-4])/'
                  r'|^dn/khoa-hoc/(tien-nha-minh|cham-tam-tri|lon-len-an-toan|tu-tin-an-toan|van-dong-an-toan|nha-gon-nha-an-toan)|^dn/khoa-hoc/gia-dinh-10-14/tuan-(5|6|7)|^th/(than-the|khoa-hoc/than-the)|^dn/can-giup-ngay')
for b in bai:
    if NHAY.search(b['s'] + '/' + b['p']):
        b['n'] = 1

chuoi = json.dumps(bai, ensure_ascii=False, separators=(',', ':'))
# Tên riêng không được xuất hiện: để ngoài repo, trong biến môi trường CHIDUONG_CAM (cách nhau bằng dấu phẩy)
for ten_cam in filter(None, os.environ.get('CHIDUONG_CAM', '').split(',')):
    if ten_cam.lower() in chuoi.lower():
        loi.append('mục lục có tên riêng không được đăng')
if loi:
    print('\n'.join(loi[:40])); sys.exit(f'{len(loi)} lỗi, không ghi mục lục')
ra = os.path.join(GOC, 'public', 'data')
os.makedirs(ra, exist_ok=True)
open(os.path.join(ra, 'muc-luc.json'), 'w', encoding='utf-8').write(
    '{"phien_ban":1,"mien":' + json.dumps({k: v[0] for k, v in TRANG.items()}) + ',"so_bai":' + json.dumps({k: v[0] for k, v in dem.items()}) + ',"hoi":' + json.dumps(hoi, ensure_ascii=False, separators=(',', ':'))
    + ',"nghia":' + json.dumps(nghia, ensure_ascii=False, separators=(',', ':'))
    + ',"nhom":' + json.dumps(nhom, ensure_ascii=False, separators=(',', ':'))
    + ',"tinh":' + json.dumps(tinh, ensure_ascii=False, separators=(',', ':'))
    + ',"chu_de":' + json.dumps(chu_de, ensure_ascii=False, separators=(',', ':'))
    + ',"chua":' + json.dumps(chua, ensure_ascii=False, separators=(',', ':'))
    + ',"vung":' + json.dumps(vung, ensure_ascii=False, separators=(',', ':'))
    + ',"khoa":' + json.dumps(khoa, ensure_ascii=False, separators=(',', ':')) + ',"bai":' + chuoi + '}\n')
for k in ('muc-luc.json',):
    print('nén:', len(gzip.compress(open(os.path.join(ra, k), 'rb').read(), 9)) // 1024, 'KB')
print(dict(dem), 'bài:', sum(v[0] for v in dem.values()), 'mục:', sum(v[1] for v in dem.values()), 'câu thường gặp:', len(hoi))
