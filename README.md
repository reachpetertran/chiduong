# Chỉ đường

Cổng nối 9 trang tự học miễn phí của Peter Tran: https://chiduong.daynentang.com

Trang tĩnh, không AI, không cookie, không theo dõi. Câu hỏi được tìm ngay trên máy người đọc, không gửi đi đâu.

## Cập nhật mục lục
1. Đặt 9 repo của các trang vào một thư mục (mỗi repo có `lessons.json`).
2. `CHIDUONG_KHO=/đường/dẫn python3 _build/muc_luc.py` để gộp mục lục. Lệnh dừng nếu có link hỏng hoặc trùng.
3. `python3 _build/trang.py` để dựng `public/index.html` và `public/sw.js`. Luôn chạy bước này sau khi đổi bất cứ tệp nào trong `public/`.
4. Thử: `node thu/cham.mjs` (100 câu hỏi), `node thu/cham-nhay-cam.mjs` (câu khẩn cấp), rồi phục vụ `public/` ở cổng 8099 và chạy `python3 thu/thu-trang.py`.
5. Đẩy lên `main`, Cloudflare Pages tự đăng.

## Sửa bằng tay ở `data/`
`hoi-dap.txt` câu thường gặp, `dong-nghia.txt` từ gần nghĩa, `tu-khoa.txt` từ khóa từng bài, `chi-duong.txt` nút chọn, `hanh-tinh.txt` lối đi nhiều trang, `vung.json` bản đồ, `chu-de.txt` tên chủ đề hay gõ, mỗi chủ đề có thể nhiều nghĩa (nút "Ý bạn là"), `chua-co.txt` chủ đề chưa có bài.

Số điện thoại khẩn cấp ở `public/khan-cap.js`: tra lại mỗi quý, đổi cả `NGAY_TRA`.
