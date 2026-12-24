# The Vista An Phú — Cổng Giám Sát Cư Dân (`theartofnoting/portal`)

Cổng thông tin tĩnh minh bạch cho **750 hộ cư dân The Vista An Phú (2023–2026)** — tách bạch dữ kiện chứng từ, không lưu PII, phục vụ đọc nhanh theo **05 phân khu**:

- `#/tong-quan` — Các vấn đề đã duyệt, ô tìm không dấu, máy tính quy đổi theo diện tích căn hộ (m²), 05 chủ đề (`R1..R5`) & 04 tầng số liệu trong khối mở rộng.
- `#/bao-cao(/R1..R5)` — Danh sách vấn đề đã duyệt, trang đọc nhanh `#/bao-cao/<MÃ>`, Lightbox xem nhanh, Báo cáo đối chiếu 2 cột & tải ảnh Zalo PNG 4:5 cục bộ.
- `#/lo-trinh` — Sơ đồ **Lộ trình kiến nghị 8 bước (S-curve)**, ghim *"Chúng ta đang ở đây"* và bộ theo dõi 06 kênh cơ quan chức năng liên kết thẳng tới bảng kiểm chứng.
- `#/hanh-dong` — **05 việc cư dân làm ngay** (Zalo 4:5 mẫu trung tính, Phiếu đồng thuận A4, biểu quyết HNNCC, gửi biên nhận đã che PII, và công cụ Ủy quyền Zero-PII / kiểm đếm song song 2 mẫu số) + 08 FAQ.
- `#/kiem-chung` — Bảng tra cứu **130 mã gốc + 3 mã con (`NH04A–C`)** và kiểm tra **SHA-256 cục bộ** trên trình duyệt.

## Kiểm thử, Kiểm toán & Build cục bộ

```bash
npm ci
npm run check:scope      # Cổng chống vượt quyền: kiểm tra thay đổi ở public/data/ hoặc public/config/
npm run validate         # Gates 1–3: CSP, schema JSON, 130+3 mã, 0 từ cấm & Zero-PII
npm run audit:integrity  # Kiểm toán 7 nhóm (SSOT sync, graph, leak prevention, version-lock, lost-in-the-middle)
npm run check            # Chạy toàn bộ: validate + audit:integrity + build + Gate 4 (validate:dist)
npm run build:standalone # Đóng gói tệp offline 133/133 mã + audit:integrity:full (--dist --standalone)
npm run test:e2e         # Kiểm thử Chromium Playwright E2E (20/20: TC-W01..TC-W14 & TC-G01..TC-G06 trên Desktop, Mobile & file://)
npm run test:all         # Quy trình đầy đủ: build:standalone + test:e2e
```

## Tài liệu Kiến trúc, Quy trình & Ranh giới Miền

- [GEMINI.md](./GEMINI.md) — Router tầng 0 gọn nhẹ (chống *lost-in-the-middle*), khóa dòng 1 & checklist bàn giao.
- [docs/ARCHITECTURE_PLAYBOOK.md](./docs/ARCHITECTURE_PLAYBOOK.md) — Cẩm nang Hai Miền (tài liệu Onboarding Gate 0): dòng chảy dữ liệu, bản đồ JSON ↔ UI & quy trình biên dịch `ssot-sync`.
- [skills/web_portal.md](./skills/web_portal.md) — Quy trình kỹ thuật dựng cổng web công khai và hợp đồng dữ liệu JSON (`D-010`–`D-011`).
- [version-lock.json](./version-lock.json) — Manifest khóa phiên bản + SHA-256 cho **5 tệp tài liệu chuẩn** (`GEMINI.md`, `AGENTS.md`, `skills/web_portal.md`, `DECISIONS.md`, `docs/ARCHITECTURE_PLAYBOOK.md`).
- [ARCHITECTURE.md](./ARCHITECTURE.md) — Kiến trúc tổng thể, Stakeholder Matrix, luồng dữ liệu & backlog SSOT.
- [docs/ADR.md](./docs/ADR.md) — Nhật ký Quyết định Kiến trúc (`ADR-001`..`ADR-014`).
- [docs/SAFEGUARDS.md](./docs/SAFEGUARDS.md) — Ma trận phòng vệ đa tầng, ranh giới chống rò rỉ tài liệu nội bộ lên repo public, Scope Gate & Rollback.
- **CI/CD & Chống vượt quyền:** Mọi Pull Request chạy [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) (gồm PR Scope Gate + [`.github/CODEOWNERS`](./.github/CODEOWNERS)), và mọi push lên `main` chạy [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) — yêu cầu vượt qua toàn bộ QA Gates, Integrity Audit (`--dist --standalone --json`), bản Offline Standalone và Chromium E2E (`20/20`) trước khi xuất bản lên GitHub Pages.

