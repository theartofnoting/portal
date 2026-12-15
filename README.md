# The Vista An Phú — Cổng Giám Sát Cư Dân (`theartofnoting/portal`)

Cổng thông tin tĩnh minh bạch cho **750 hộ cư dân The Vista An Phú (2023–2026)** — tách bạch dữ kiện chứng từ, không lưu PII, phục vụ đọc nhanh theo 04 phân khu:

- `#/tong-quan` — Tổng quan 04 tầng số liệu, góc nhìn 3 đối tượng, máy tính quy đổi theo diện tích căn hộ (m²) & 05 nhóm quyền lợi (`R1..R5`).
- `#/lo-trinh` — Sơ đồ **Lộ trình kiến nghị 8 bước (S-curve)**, ghim *"Chúng ta đang ở đây"* và bộ theo dõi 06 kênh cơ quan chức năng liên kết thẳng tới bảng kiểm chứng.
- `#/hanh-dong` — **05 việc cư dân làm ngay** (Zalo 4:5 mẫu trung tính, Phiếu đồng thuận A4, biểu quyết HNNCC, gửi biên nhận đã che PII, và công cụ Ủy quyền Zero-PII / kiểm đếm song song 2 mẫu số) + 08 FAQ.
- `#/kiem-chung` — Bảng tra cứu **130 mã gốc + 3 mã con (`NH04A–C`)** và kiểm tra **SHA-256 cục bộ** trên trình duyệt.

## Kiểm thử & Build cục bộ

```bash
npm ci
npm run validate    # Kiểm tra CSP, hợp đồng 6 JSON, 130+3 mã, 0 từ cấm & 0 PII
npm run build       # Build Vite tĩnh với đường dẫn tương đối ./
npm run test:e2e    # Kiểm thử Chrome Playwright E2E (Desktop 1440x900 & Mobile 390x844)
npm run test:all    # Chạy toàn bộ: validate + build + E2E
```

Xem chi tiết kiến trúc và hợp đồng dữ liệu tại [ARCHITECTURE.md](./ARCHITECTURE.md).
