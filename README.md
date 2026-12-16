# The Vista An Phú — Cổng Giám Sát Cư Dân (`theartofnoting/portal`)

Cổng thông tin tĩnh minh bạch cho **750 hộ cư dân The Vista An Phú (2023–2026)** — tách bạch dữ kiện chứng từ, không lưu PII, phục vụ đọc nhanh theo 04 phân khu:

- `#/tong-quan` — Tổng quan 04 tầng số liệu, góc nhìn 3 đối tượng, máy tính quy đổi theo diện tích căn hộ (m²) & 05 nhóm quyền lợi (`R1..R5`).
- `#/lo-trinh` — Sơ đồ **Lộ trình kiến nghị 8 bước (S-curve)**, ghim *"Chúng ta đang ở đây"* và bộ theo dõi 06 kênh cơ quan chức năng liên kết thẳng tới bảng kiểm chứng.
- `#/hanh-dong` — **05 việc cư dân làm ngay** (Zalo 4:5 mẫu trung tính, Phiếu đồng thuận A4, biểu quyết HNNCC, gửi biên nhận đã che PII, và công cụ Ủy quyền Zero-PII / kiểm đếm song song 2 mẫu số) + 08 FAQ.
- `#/kiem-chung` — Bảng tra cứu **130 mã gốc + 3 mã con (`NH04A–C`)** và kiểm tra **SHA-256 cục bộ** trên trình duyệt.

## Kiểm thử, Kiểm toán & Build cục bộ

```bash
npm ci
npm run validate         # Gates 1–3: CSP, schema JSON, 130+3 mã, 0 từ cấm & Zero-PII
npm run audit:integrity  # Kiểm toán 6 nhóm sâu hơn (asOf/config, tham chiếu chéo, CR-101, font, HTML/MD)
npm run check            # Chạy toàn bộ: validate + audit:integrity + build + Gate 4 (validate:dist)
npm run build:standalone # Đóng gói tệp offline 133/133 mã + audit:integrity:full (--dist --standalone)
npm run test:e2e         # Kiểm thử Chromium Playwright E2E (TC-W01..TC-W14: Desktop, Mobile & file://)
npm run test:all         # Quy trình đầy đủ: build:standalone + test:e2e
```

## Tài liệu Kiến trúc & Quy trình CI/CD

- [ARCHITECTURE.md](./ARCHITECTURE.md) — Kiến trúc tổng thể, Stakeholder Matrix, luồng dữ liệu & backlog SSOT.
- [docs/ADR.md](./docs/ADR.md) — Nhật ký Quyết định Kiến trúc (`ADR-001`..`ADR-010`).
- [docs/SAFEGUARDS.md](./docs/SAFEGUARDS.md) — Ma trận phòng vệ đa tầng, quy trình CI Gate & Rollback.
- **CI/CD tự động:** Mọi Pull Request chạy [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) và mọi push lên `main` chạy [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) — yêu cầu vượt qua toàn bộ QA Gates, Integrity Audit (`--dist --standalone --json`), bản Offline Standalone và Chromium E2E (`14/14`) trước khi xuất bản lên GitHub Pages.

