#!/usr/bin/env python3
"""Dựng public/index.html từ mau.html, ban-do.svg, nguoi.svg. Chạy sau muc_luc.py."""
import datetime, hashlib, html, json, os, re, zoneinfo
G = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
doc = lambda *p: open(os.path.join(G, *p), encoding='utf-8').read()
d = json.loads(doc('public', 'data', 'muc-luc.json'))
gon = lambda s: re.sub(r'<!--.*?-->', '', s).replace('\n', '')
tong = f"{sum(d['so_bai'].values()):,}".replace(',', '.')
ds = ''.join(f'<li data-vung="{k}"><a href="{d["mien"][k]}"><b>{html.escape(v["ten"])}</b> {html.escape(v["site"])}</a><span>{html.escape(v["cau"])}</span></li>' for k, v in d['vung'].items())
h = doc('_build', 'mau.html')
ngay = datetime.datetime.now(zoneinfo.ZoneInfo('Asia/Ho_Chi_Minh')).strftime('%d/%m/%Y')
for a, b in {'NGUOI': gon(doc('_build', 'nguoi.svg')), 'BANDO': gon(doc('_build', 'ban-do.svg')), 'DSTRANG': ds, 'TONG': tong, 'NGAY': ngay}.items():
    h = h.replace('{{' + a + '}}', b)
assert '{{' not in h and 'style=' not in h
# Mã bản theo nội dung: gắn ?v= vào js, css, json; service worker lưu sẵn cả bộ dưới cùng mã
CONG = os.path.join(G, 'public')
tep = sorted(os.path.relpath(os.path.join(r, f), CONG).replace(os.sep, '/') for r, _, fs in os.walk(CONG) for f in fs
             if f not in ('_headers', 'sw.js', 'index.html', '404.html') and not f.endswith('.txt'))
bam = hashlib.sha256((h + doc('_build', 'sw.mau.js')).encode())
for t in tep: bam.update(t.encode() + open(os.path.join(CONG, t), 'rb').read())
ma = bam.hexdigest()[:10]
h = re.sub(r'((?:href|src)="/[^"]+\.(?:js|css))"', rf'\1?v={ma}"', h)
open(os.path.join(CONG, 'index.html'), 'w', encoding='utf-8').write(h)
co_ma = lambda t: f'/{t}?v={ma}' if t.endswith(('.js', '.css', '.json')) else '/' + t
sw = doc('_build', 'sw.mau.js').replace('{{MA}}', ma).replace('{{TEP}}', json.dumps(['/'] + [co_ma(t) for t in tep]))
open(os.path.join(CONG, 'sw.js'), 'w', encoding='utf-8').write(sw)
print('index.html', len(h) // 1024, 'KB,', tong, 'bài')
