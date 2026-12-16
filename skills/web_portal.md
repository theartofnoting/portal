<!-- version: v1.0.0 | updated: 2026-12-16 | domain: web-portal-public | master: github:theartofnoting/portal -->
# SKILL: Quy trình Vận hành Cổng Web Minh bạch (`theartofnoting/portal`)

Tài liệu kỹ thuật công khai quy định chuẩn dựng giao diện, hợp đồng JSON công khai, bảo toàn ranh giới miền dữ liệu và chuỗi kiểm thử cổng cho **Cổng Giám sát Cư dân The Vista An Phú**.

---

## 1. Ranh giới Miền Dữ liệu & Chống Rò rỉ (Domain-Owned Master)

- **GitHub Master (`theartofnoting/portal`):** Nắm quyền chuẩn đối với mã nguồn React/Vite/CSS, script kiểm toán (`scripts/audit-integrity.mjs`, `scripts/validate-data.mjs`, `scripts/check-scope-gate.mjs`), kiểm thử E2E (`scripts/test-e2e-effectiveness.py`), workflow CI/CD và tài liệu kỹ thuật công khai (`GEMINI.md`, `skills/web_portal.md`, `ARCHITECTURE.md`, `docs/ADR.md`, `docs/SAFEGUARDS.md`).
- **Kho dữ liệu nguồn riêng tư (nằm ngoài repo):** Nắm quyền chuẩn đối với sổ theo dõi gốc, hồ sơ kiểm toán chi tiết chưa ẩn danh và bản thảo kiến nghị hành chính.
- **Quy tắc chống rò rỉ tuyệt đối:** Repo công khai này **không được chứa** tài liệu chiến lược/kiểm toán nội bộ, liên kết hoặc ID kho lưu trữ đám mây riêng, đường dẫn máy cục bộ cá nhân, dữ liệu dự án khác hay tệp nguồn `.docx`/`.xlsx`/`.ipynb`/`.sqlite`/`.csv`.

---

## 2. Kiến trúc & Quy chuẩn Giao diện Cổng Web

- **Ngăn xếp tối giản:** Vite 6 + React 18 + CSS thuần (`src/index.css`), không cài đặt thư viện UI/biểu đồ/Markdown ngoài.
- **Typography tự chủ (`ADR-007`):** Đóng gói cục bộ `@fontsource/be-vietnam-pro` (`vietnamese` + `latin` `.woff2`) trong `src/main.jsx`, `src/index.css`, `src/utils/zaloCardCanvas.js` và `public/favicon.svg`; cấm dùng `Georgia` hoặc `Times New Roman`.
- **4 Hash Routes (`base: './'`):**
  - `#/tong-quan` — Bộ chuyển 3 tầng Stakeholder, 04 lớp số liệu tách bạch, Máy tính quy đổi theo m², 06 mốc timeline, 05 Nhóm quyền lợi & tải ảnh Zalo PNG 4:5.
  - `#/lo-trinh` — Sơ đồ Lộ trình 8 mốc Serpentine S-Curve (ghim `S6 · 12/2026`) và Thẻ theo dõi 06 kênh đơn liên kết sâu tới `#/kiem-chung`.
  - `#/hanh-dong` — 05 Việc cư dân làm ngay (lưu tiến độ cục bộ), Phiếu đồng thuận A4 tách riêng (`PrintableConsentSheet`), 08 FAQ (`RichText`) và Công cụ Việc 5 Zero-PII.
  - `#/kiem-chung` — Bảng tra cứu 130 mã gốc + 3 mã con (`NH04A–C`), lọc 06 đơn + Vai trò `1/2/3` + 20 mã Nội bộ, Hồ sơ 4 phần inline, xuất CSV 14 cột phía trình duyệt và kiểm chứng SHA-256 bằng Web Crypto API.
- **Bản Offline Độc lập (`scripts/build-standalone.mjs`):** Đóng gói đủ `133/133` mã và `.woff2` Base64 thành `dist/thevista-portal-standalone.html` (`connect-src 'none'`).

---

## 3. Hợp đồng Dữ liệu Công khai (`public/data/` & `public/config/`)

1. **Không sửa tay trong tác vụ giao diện (`ADR-006`):** `public/data/*.json` và `public/config/*.json` chỉ cập nhật qua luồng đồng bộ SSOT có xác nhận rõ (`ssot-sync` / `SSOT_SYNC_APPROVED`).
2. **Độ phủ & cô lập `CR-101`:** Đủ `130` mã gốc + `3` mã con (`NH04A–C`) = `133` bản ghi ánh xạ đủ vào `05` Nhóm quyền lợi; `0` mã lịch sử `PB07–PB08`; khớp `1-1` `roles ↔ activePetitions`; tách riêng `20` mã Nội bộ HNNCC (`level === 3`, không phân tuyến vào 06 đơn).
3. **Đồng bộ ngày & cấu hình:** Trường `asOf` phải đồng nhất trên cả `08` tệp JSON; mọi định mức (`households: 750`, `votingBaseSqm: 95422`, `proxyCapPerRep: 3`, `bylawProxyClause`) đọc từ `public/config/site-config.json`.
4. **Cờ tính năng quỹ cộng đồng:** `public/config/community-fund.json` và `public/data/community-fund.json` phải đồng bộ ở trạng thái `"enabled": false` cho tới khi cộng đồng thông qua quy chế minh bạch quỹ.
5. **Danh mục PDF (`documents.json`):** Chỉ trỏ `./docs/...`; khi chuyển từ `pending_release` sang `published`, bắt buộc có tệp PDF thực tế và SHA-256 64 ký tự khớp từng byte.
6. **Zero-PII & Anti-Spin:** `0` tên cá nhân, `0` số CCCD/SĐT/số tài khoản ngân hàng, `0` từ ngữ quy kết sớm, `0` thẻ HTML thô trong JSON, và giữ nguyên văn tiếng Việt ở Explorer 133 dòng khi chuyển `EN` kèm *Documentary Fidelity Notice*.

---

## 4. Quy trình Kiểm chứng Bắt buộc Trước Bàn Giao

```bash
npm ci
npm run check:scope      # Xác nhận không sửa trái phép public/data/ hoặc public/config/
npm run test:all         # Chạy validate + audit:integrity (7 nhóm) + build + validate:dist + build:standalone + audit:integrity:full + Chromium E2E (TC-W01..TC-W14)
```

- Khi cập nhật `GEMINI.md` hoặc `skills/web_portal.md`, luôn kiểm tra dòng 1 đúng chuẩn `<!-- version: vX.Y.Z | updated: YYYY-MM-DD | domain: web-portal-public | master: github:theartofnoting/portal -->` và cập nhật lại `version-lock.json`.
