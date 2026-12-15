# The Vista An Phú — Cổng Thông tin Giám sát Cư dân (`portal`)

Cổng thông tin tĩnh (Static SPA) minh bạch hóa dữ liệu đối chiếu giai đoạn `2023–2026` cho **750 hộ cư dân The Vista An Phú**, Kiểm toán viên, Luật sư và Cơ quan chức năng.

- **Thiết kế & Bảo mật:** Xem chi tiết tại [ARCHITECTURE.md](./ARCHITECTURE.md).
- **Nguồn chuẩn (SSOT):** Toàn bộ `130 mã gốc + 3 mã con (NH04A–C)` và số liệu phân tuyến `06` đơn được nạp động từ `public/data/*.json` (xuất một chiều từ `audit_issues_master.csv` & `File 1`).

## Tính năng chính
- **60 giây đầu:** 04 lớp tiền phơi nhiễm độc lập (không cộng thành thiệt hại) + quy đổi bình quân cho 1 căn hộ (`~76,8 tr` quỹ chung · `~33,1 tr/năm` phí quản lý) + Timeline `06` mốc (`11/2023 → 12/2026`).
- **05 Nhóm quyền lợi cốt lõi của `750` hộ:** Tách bạch 02 nhãn trung tính (*Đã ghi nhận trên chứng từ* · *Đang đề nghị làm rõ*), so sánh 2 cột đặt cạnh nhau, tải thẻ ảnh **Zalo PNG 4:5** trực tiếp trên trình duyệt.
- **05 Việc cụ thể làm được ngay (`localStorage`):** Tin nhắn mẫu Zalo, Phiếu đồng thuận in A4 (tách riêng Giấy ủy quyền), 03 nội dung biểu quyết HNNCC, hướng dẫn che PII gửi biên nhận, và mô phỏng **Việc 5** (4 trạng thái dự họp/ủy quyền + trần `≤ 03` chủ sở hữu + kiểm đếm song song 2 mẫu số Căn & `m²`).
- **08 Câu hỏi thường gặp (FAQ)** & **Lớp Kiểm chứng gấp gọn:** Số liệu động `06` kênh đơn, tra cứu + lọc + xuất CSV đủ `133` dòng, và kiểm chứng toàn vẹn tệp PDF bằng **Web Crypto `SHA-256`** ngay trên trình duyệt.
- **Song ngữ `VI / EN`**, **Sáng / Tối** và **chế độ in A4 (`@media print`)**.

## Chạy cục bộ & Kiểm thử
```bash
npm install
npm run validate   # Chạy đủ cổng kiểm thử Security/CSP, 130/130 mã, 0 từ cấm, 0 PII
npm run build      # Xuất bản tĩnh vào ./dist
npm run dev        # Xem trực tiếp khi phát triển
```

## Chuyển quyền sở hữu sang `thevistaanphu/portal` (khi đăng nhập lại tài khoản chính)
1. Vào **Settings → General → Danger Zone → Transfer ownership** trên GitHub.
2. Chọn tài khoản đích `thevistaanphu` (giữ tên repo `portal`).
3. Bật **Settings → Pages → Build and deployment → Source: GitHub Actions** khi sẵn sàng công khai.
