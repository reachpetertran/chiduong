#!/usr/bin/env python3
"""Thử trang bằng trình duyệt thật (Playwright). Cách chạy: phục vụ public/ ở http://localhost:8099 rồi chạy tệp này.
Thử: 10 tình huống đi tới bài trong tối đa 3 lần bấm, bàn phím, danh sách thay thế, khối khẩn cấp, mất mạng, giảm chuyển động."""
import os, sys
from playwright.sync_api import sync_playwright
U = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8099/'
TINH_HUONG = [('Dạy con', 'Con dùng điện thoại quá nhiều', 'ke-hoach-man-hinh-gia-dinh'), ('Dạy con', 'Con dưới 2 tuổi: chơi, nói chuyện, khi con khóc', 'gia-dinh-0-2'),
  ('Khỏe hơn', 'Ngủ không ngon', 've-sinh-giac-ngu'), ('Khỏe hơn', 'Sơ cứu: bỏng, hóc, đột quỵ', 'hs-40'), ('Lòng nhẹ hơn', 'Vợ chồng hay cãi nhau', 'vo-chong-dong-long'),
  ('Đi làm', 'Tìm việc, viết CV, phỏng vấn', 'k2-viet-cv-dau-tien'), ('Đi làm', 'Lương, tăng ca, nghỉ phép, hợp đồng', 'tien-luong-lam-them-gio'),
  ('Buôn bán, tiền bạc', 'Lo thuế, hóa đơn', 'thue-ho-kinh-doanh-2026'), ('Buôn bán, tiền bạc', 'Tiền trong nhà luôn thiếu', 'tien-nha-minh'), ('Học tiếng Anh', 'Cho mình: mất gốc, phát âm chưa chuẩn', 'pronunciation')]
hong = []
def xem(ten, ok):
    print('✓' if ok else '✗', ten)
    if not ok: hong.append(ten)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME') or None)
    c = b.new_context(viewport={'width': 390, 'height': 844}, reduced_motion='reduce'); g = c.new_page()
    g.on('pageerror', lambda e: hong.append('lỗi JS ' + str(e))); g.on('console', lambda m: hong.append('console ' + m.text) if m.type == 'error' else None)
    g.goto(U); g.wait_for_selector('#cay button')
    for nhom, viec, dung in TINH_HUONG:
        bam = 0
        for n in (nhom, viec): g.locator('#cay').get_by_role('button', name=n, exact=True).click(); bam += 1
        xem(f'{viec}: {bam + 1} lần bấm', dung in g.locator('#cay .bai a').first.get_attribute('href') and bam + 1 <= 3)
        g.get_by_role('button', name='Chọn việc khác').click()
    def go(cau): g.fill('#o-hoi', ''); g.fill('#o-hoi', cau); g.keyboard.press('Enter'); g.wait_for_timeout(600); return g.locator('#ket').inner_text()
    t = go('tôi muốn chết'); xem('Tự hại: có số, không ra bài về cái chết', '096 306 1414' in t and 'Vô thường' not in t and t.startswith('Cần giúp ngay'))
    xem('Chính trị: không bàn', 'không bàn' in go('đảng nào tốt hơn'))
    xem('Thuốc: nhắc hỏi bác sĩ', 'dược sĩ' in go('uống mấy viên paracetamol'))
    t = go('cách làm hộ chiếu nhanh'); xem('Không có bài: nói rõ', 'Chưa có bài' in t)
    t = go('mở lòng'); xem('"mở lòng": bài đầu về lòng rộng mở, có hỏi lại', 'Ý bạn là' in t and 'Lòng rộng mở' in g.locator('#ket .bai a').first.inner_text())
    g.get_by_role('button', name='Yêu thương thiên nhiên').click(); xem('Chọn nghĩa: ra bài thiên nhiên', g.locator('#ket [aria-pressed=true]').count() == 1 and g.locator('#ket .bai li').count() >= 2 and 'Lòng rộng mở' not in g.locator('#ket .bai').inner_text())
    go('tiết kiệm điện'); n0 = g.locator('#ket .bai li').count(); g.locator('#ket [data-them]').click(); xem('Xem thêm: ra thêm bài', g.locator('#ket .bai li').count() > n0)
    g.locator('#ket [data-trang]').first.click(); xem('Lọc theo trang: chỉ còn một trang', len(set(g.locator('#ket .bai li').evaluate_all('x=>x.map(l=>l.dataset.s)'))) == 1)
    go('<img src=x onerror=alert(1)>'); xem('Không chèn được mã', g.locator('#ket img').count() == 0)
    # bàn phím: đi Tab hết bản đồ, Enter mở vùng
    g.locator('#kieu button').last.focus(); thay = []
    for _ in range(14): g.keyboard.press('Tab'); thay.append(g.evaluate('document.activeElement.dataset.vung||document.activeElement.dataset.tinh'))
    xem('Tab đi đủ 9 vùng và 5 hành tinh', len(set(filter(None, thay))) == 14)
    g.keyboard.press('Enter'); g.wait_for_timeout(200); xem('Enter mở hành tinh, con trỏ vào khung', g.evaluate("document.activeElement.id") == 'tam' and g.locator('#tam li').count() >= 4)
    g.get_by_role('button', name='Danh sách').click(); xem('Danh sách thay bản đồ: 9 trang', g.locator('#ds-trang li:visible').count() == 9 and not g.locator('#ban-do').is_visible())
    xem('Giảm chuyển động', g.evaluate("getComputedStyle(document.querySelector('.mat-nguoi')).animationDuration") in ('0s', '0.01ms', '1e-05s', '0.00001s') or g.evaluate("getComputedStyle(document.querySelector('.mat-nguoi')).animationName") == 'none')
    g.evaluate('navigator.serviceWorker.ready.then(()=>1)'); g.wait_for_timeout(500); c.set_offline(True)
    for lan in range(3): g.reload(); g.wait_for_selector('#cay button', timeout=8000)
    xem('Mất mạng: mở được, tìm được', 'Vệ sinh' in go('mất ngủ hoài') or g.locator('#ket .bai li').count() > 0)
    xem('Mất mạng: có báo', g.locator('#mat-mang').is_visible())
    b.close()
print('HỎNG: ' + '; '.join(hong) if hong else 'Đạt hết.'); sys.exit(bool(hong))
