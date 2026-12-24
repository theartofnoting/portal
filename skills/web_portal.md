<!-- version: v1.4.1 | updated: 2026-12-24 | domain: web-portal-public | master: github:theartofnoting/portal -->
# SKILL: Quy trình Vận hành Cổng Web Minh bạch (`theartofnoting/portal`)

Tài liệu kỹ thuật công khai quy định chuẩn dựng giao diện, hợp đồng JSON công khai, nguyên tắc **Zero-Hardcode 100% (`D-010`–`D-011`)**, bản đồ hai miền tại [docs/ARCHITECTURE_PLAYBOOK.md](../docs/ARCHITECTURE_PLAYBOOK.md) và chuỗi kiểm thử thống nhất (`scripts/policy-rules.mjs`) cho **Cổng Giám sát Cư dân The Vista An Phú**.

---

## 1. Ranh giới Miền Dữ liệu & Chống Rò rỉ (Domain-Owned Master)

- **GitHub Master (`theartofnoting/portal`):** Nắm quyền chuẩn đối với mã nguồn React/Vite/CSS, bộ kiểm toán (`scripts/policy-rules.mjs`, `scripts/audit-integrity.mjs`, `scripts/validate-data.mjs`, `scripts/check-scope-gate.mjs`), kiểm thử E2E (`scripts/test-e2e-effectiveness.py`), workflow CI/CD và tài liệu kỹ thuật công khai (`GEMINI.md`, `AGENTS.md`, `docs/ARCHITECTURE_PLAYBOOK.md`, `skills/web_portal.md`, `ARCHITECTURE.md`, `DECISIONS.md`, `DESIGN.md`, `docs/ADR.md`, `docs/SAFEGUARDS.md`).
- **Kho dữ liệu nguồn riêng tư (nằm ngoài repo):** Nắm quyền chuẩn đối với sổ theo dõi gốc, cấu hình nội dung ngoài 133 mã và bản thảo kiến nghị hành chính.
- **Quy tắc chống rò rỉ tuyệt đối:** Repo công khai này **không được chứa** tài liệu chiến lược/kiểm toán nội bộ, liên kết hoặc ID kho lưu trữ đám mây riêng, đường dẫn máy cục bộ cá nhân, dữ liệu dự án khác hay tệp nguồn `.docx`/`.xlsx`/`.ipynb`/`.sqlite`/`.csv`.

---

## 2. Kiến trúc & Quy chuẩn Giao diện Cổng Web

- **Ngăn xếp tối giản:** Vite 6 + React 18 + CSS thuần (`src/index.css`), không cài đặt thư viện UI/biểu đồ/Markdown ngoài.
- **Typography tự chủ (`ADR-007` · `D-004`):** Đóng gói cục bộ `@fontsource/lora` (wordmark thuần `Lora 500`) + `@fontsource/be-vietnam-pro` (`vietnamese` + `latin` `.woff2`) trong `src/main.jsx`, `src/index.css`, `src/utils/zaloCardCanvas.js` và `public/favicon.svg`; cấm `Georgia` hoặc `Times New Roman`.
- **5 Hash Routes (`base: './'`):**
  - `#/tong-quan` — Tối đa 3 vấn đề đã duyệt (`selectFeatured`, thứ tự ưu tiên ở `src/homeOrder.js`), việc cần làm, ô tìm không dấu, Máy tính phí quản lý theo m², 5 chủ đề (`D-028`). Chỉ hiện câu đã qua cổng biên tập; 04 lớp số liệu và 3 tầng Stakeholder chưa duyệt nên không hiện ở bản công khai (`D-029`).
  - `#/bao-cao(/R1..R5)` — Danh sách vấn đề đã duyệt lọc theo chủ đề; `#/bao-cao/<MÃ>` chỉ mở mã qua cổng biên tập (`getQuickRead`), mã khác về danh sách và không nhắc lại mã (`D-028`). Báo cáo đầy đủ `R1..R5` + Lightbox story, so sánh 2 cột & tải ảnh Zalo PNG 4:5 theo bảng màu `D-007` (*Architectural Platinum `#E5E5E5` & Heritage Emerald `#244C38`*).
  - `#/lo-trinh` — Thanh tiến độ Goal-Gradient, Sơ đồ Lộ trình 8 mốc Serpentine S-Curve (ghim `S6 · 12/2026`, mốc `S4` gồm `15/05/2025` & `CV 474` `09/06/2025`) và Thẻ theo dõi các kênh đơn liên kết sâu tới `#/kiem-chung`.
  - `#/hanh-dong` — Các việc cư dân làm ngay (lưu tiến độ cục bộ, `A2` Von Restorff), 05 Modal mẫu văn bản/công cụ Việc 5 Zero-PII, Phiếu đồng thuận A4 tách riêng (`PrintableConsentSheet`) và FAQ (`RichText`).
  - `#/kiem-chung` — Bộ chip lọc gọn, bảng tra cứu `130` mã gốc + `3` mã con (`NH04A–C`), lọc Vai trò `1/2/3` + `20` mã Nội bộ, Hồ sơ 4 phần inline, xuất CSV 14 cột phía trình duyệt (tiền tố tên tệp từ `siteName`) và kiểm chứng SHA-256 bằng Web Crypto API.
- **Bản Offline Độc lập (`scripts/build-standalone.mjs`):** Đóng gói đủ `133/133` mã và `.woff2` Base64 (`Be Vietnam Pro` + `Lora`) thành `dist/thevista-portal-standalone.html` (`connect-src 'none'`).

---

## 3. Hợp đồng Dữ liệu Công khai & Zero-Hardcode (`D-010` & `D-011`)

1. **Không sửa tay trong tác vụ giao diện (`ADR-006`):** `public/data/*.json` và `public/config/*.json` chỉ cập nhật qua luồng đồng bộ SSOT có xác nhận rõ (`ssot-sync` / `SSOT_SYNC_APPROVED`).
2. **Nạp 100% số liệu & văn bản nghiệp vụ từ JSON (`D-010` · `D-011`):** Tầng `src/` không viết cứng tên khu dân cư, niên hạn, `750`, `5`, `95422`, `101.5`, `22000`, `133`, `06`, `08`, mã ví dụ (`BT01`/`NH04`/`D013`/`Tháp 4`), mẫu `modals`/`consentSheet`, bảng màu Zalo `D-001` hay tiền tố tệp PNG/CSV; mọi cấu hình & nội dung đọc động qua `Promise.all` từ `overview-metrics.json`, `issue-groups.json`, `resident-actions.json`, `timeline.json`, `accountability.json`, `documents.json` và `site-config.json`.
3. **Độ phủ, mốc pháp lý & cô lập mã nội bộ:** Đủ `130` mã gốc + `3` mã con (`NH04A–C`) = `133` bản ghi ánh xạ đủ vào `05` Nhóm quyền lợi; `0` mã lịch sử `PB07–PB08`; khớp `1-1` `roles ↔ activePetitions`; tách riêng `20` mã Nội bộ (`level === 3`); `timeline.json` bắt buộc có đủ 06 mốc cốt lõi (`QĐ 369`, `QĐ 210`, `15/05/2025`, `474`, `09/06/2025`, `22/11/2026`) và `S3.issueId === "QT03"`.
4. **Đồng bộ ngày, cấu hình & cờ quỹ:** Trường `asOf` phải đồng nhất trên cả `08` tệp JSON; mọi định mức đọc từ `public/config/site-config.json`; `community-fund.json` giữ `"enabled": false` tới khi cộng đồng phê duyệt quy chế quỹ.
5. **Danh mục PDF (`documents.json`), Zero-PII & Anti-Spin:** `documents[].path` chỉ trỏ `./docs/...`; `0` tên cá nhân, `0` số TK ngân hàng, `0` từ quy kết sớm, `0` thẻ HTML thô trong JSON, và giữ nguyên văn tiếng Việt ở Explorer 133 dòng khi chuyển `EN` kèm *Documentary Fidelity Notice*.

---

## 4. Quy trình Kiểm chứng Bắt buộc Trước Bàn Giao

```bash
npm ci
npm run check:scope      # Xác nhận không sửa trái phép public/data/ hoặc public/config/
npm run test:all         # policy-regression + publish-gate + validate + audit:integrity (dùng chung scripts/policy-rules.mjs) + build + standalone + Chromium E2E (TC-W01..TC-W14 & TC-G01..TC-G06)
```

- Khi cập nhật bất kỳ tệp nào trong **5 tệp chuẩn** (`GEMINI.md`, `AGENTS.md`, `skills/web_portal.md`, `DECISIONS.md`, `docs/ARCHITECTURE_PLAYBOOK.md`), luôn kiểm tra dòng 1 đúng chuẩn `<!-- version: vX.Y.Z | updated: YYYY-MM-DD | domain: web-portal-public | master: github:theartofnoting/portal -->` và cập nhật lại `version-lock.json`.
