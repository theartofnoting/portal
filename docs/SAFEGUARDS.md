# Safeguards & Release Controls — Cổng Giám sát Cư dân The Vista An Phú

Tài liệu này mô tả hệ thống **phòng vệ đa tầng (Defense-in-Depth Safeguards)**, quy trình kiểm thử cổng phát hành (CI/CD Gates), quy trình đồng bộ SSOT an toàn và quy trình xử lý sự cố/hoàn tác cho `theartofnoting/portal`. Xem kèm các quyết định kiến trúc tại [ADR.md](./ADR.md) và kiến trúc tổng thể tại [../ARCHITECTURE.md](../ARCHITECTURE.md).

---

## 1. Ma trận Rủi ro → Biện pháp Bảo vệ → Cổng Kiểm tra Tự động

| Rủi ro / Nhóm nguy cơ | Biện pháp kỹ thuật & Thiết kế (Control) | Nơi thực thi trong mã nguồn | Cổng kiểm tra chặn tự động (Gate) |
| :--- | :--- | :--- | :--- |
| **1. Tấn công XSS / Thực thi mã độc** | Cấm `dangerouslySetInnerHTML`, `.innerHTML`, `eval(`, `new Function(`, `document.write(`; dựng rich-text bằng JSX thuần (`RichText` / `RichInline`); khóa CSP `script-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'none'`. | `index.html`, `src/utils/renderRichText.jsx`, `vite.config.js` | `validate-data.mjs` (Gates 1 & 4), `audit-integrity.mjs` (Groups 3, 5), `TC-W11` |
| **2. Rò rỉ kết nối / CDN bên thứ ba (Zero-CDN)** | 0 liên kết CDN ngoài, 0 tracker/analytics, `<meta name="referrer" content="no-referrer" />`, `X-Content-Type-Options: nosniff`; font `@fontsource/be-vietnam-pro` và `favicon.svg` tự chủ 100%; standalone khóa `connect-src 'none'`. | `index.html`, `src/main.jsx`, `public/favicon.svg`, `scripts/build-standalone.mjs` | `validate-data.mjs` (Gates 1 & 4), `audit-integrity.mjs` (Groups 3, 5, 6), E2E network listener (`0` HTTP ≥ 400) |
| **3. Lộ dữ liệu cá nhân (Zero-PII)** | Kiến trúc tĩnh 100% không lưu CCCD, Sổ hồng, SĐT, số tài khoản; `PrintableConsentSheet` A4 không có ô CCCD/SĐT; Việc 5 mô phỏng bằng mã ẩn danh `T4-8F2A`; Web Crypto SHA-256 chạy cục bộ 100% trên trình duyệt. | `src/components/PrintableConsentSheet.jsx`, `src/components/ActionModal.jsx`, `src/utils/sha256.js` | `validate-data.mjs` (Gate 3), `audit-integrity.mjs` (Groups 3, 6), `TC-W07`, `TC-W10`, `TC-W13` |
| **4. Rủi ro pháp lý / Ngôn từ quy kết sớm (Anti-Spin)** | Rà soát danh sách từ cấm/quy kết (`đấu tranh`, `chiếm đoạt`, `trốn thuế`, `lạm quyền`, `khuất tất`, `giả mạo`, tên thanh tra/dự án khác, cách dùng sai từ `phong tỏa`); tách biệt 2 cột chứng từ vs làm rõ; giữ nguyên tiếng Việt trong Explorer 133 dòng khi xem `EN`. | `public/data/*.json`, `src/components/VerificationHub.jsx`, `src/App.jsx` | `validate-data.mjs` (Gate 3), `audit-integrity.mjs` (Groups 3, 6), `TC-W10` (quét toàn bộ DOM đã render) |
| **5. Sai lệch SSOT & Quy tắc phân tuyến CR-101** | Khóa đủ `130` mã gốc + `3` mã con (`NH04A–C`) = `133` dòng, `0` mã lịch sử `PB07–PB08`, khớp 1-1 `roles` ↔ `activePetitions`, tách bạch `20` mã Nội bộ HNNCC (`level === 3`) khỏi cả 06 bộ đơn, đồng bộ `asOf` và `site-config.json`, kiểm chứng đồ thị liên kết `timeline.json` & `[CODE](#id)`. | `public/config/site-config.json`, `public/data/*.json`, `src/components/RoadmapTab.jsx` | `validate-data.mjs` (Gates 2 & 3), `audit-integrity.mjs` (Groups 1, 2, 4), `TC-W04`, `TC-W05`, `TC-W12` |
| **6. Lỗi font tiếng Việt & Khả năng truy cập / In ấn** | Self-hosted `Be Vietnam Pro` (`vietnamese` + `latin` `.woff2`) trên CSS, Canvas Zalo 4:5 và `favicon.svg`; Modal có `Escape` + khóa cuộn nền + nút đóng chuẩn; Mobile `390px` `0` tràn ngang; `@media print` tách riêng Phiếu đồng thuận A4. | `src/main.jsx`, `src/index.css`, `src/utils/zaloCardCanvas.js`, `src/components/ActionModal.jsx` | `audit-integrity.mjs` (Groups 3, 5, 6), `TC-W09`, `TC-W11`, `TC-W13` |
| **7. Hỏng gói Offline Standalone & Bản Build `dist/`** | Đối chiếu SHA-256 1-1 từng tệp JSON/asset từ `public/` sang `dist/`; `build.sourcemap: false`; kiểm tra parse `window.__PORTAL_BUNDLE__` và nhúng ≥ 12 font Base64 trong `dist/thevista-portal-standalone.html`; chạy Chromium trực tiếp trên `file://`. | `vite.config.js`, `scripts/build-standalone.mjs`, `src/App.jsx` | `audit-integrity.mjs --dist --standalone`, `TC-W14` |
| **8. Phát hành lỗi lên GitHub Pages** | Chặn mọi Pull Request qua `.github/workflows/ci.yml` và chặn deploy trong `.github/workflows/deploy.yml` nếu bất kỳ bước `validate`, `audit-integrity`, `build`, `build-standalone` hoặc Chromium E2E (`TC-W01..TC-W14`, `TC-G01..TC-G06`) thất bại. | `.github/workflows/ci.yml`, `.github/workflows/deploy.yml` | GitHub Actions `verify` / `build` jobs (`needs: build` trước `deploy`) |
| **9. Rò rỉ tài liệu nội bộ lên GitHub public (Leak Prevention)** | Chặn tuyệt đối tệp soạn đơn/kiểm toán nội bộ, liên kết/ID kho đám mây riêng, đường dẫn máy nội bộ, mẫu dự án khác, tệp `.docx`/`.xlsx`/`.ipynb`/`.sqlite`/`.csv` nguồn và tệp trùng tên/archive xuất hiện trong repo public `theartofnoting/portal`. | `GEMINI.md`, `skills/web_portal.md`, `scripts/audit-integrity.mjs` | `audit-integrity.mjs` (Group 7 · Checks 7.1–7.3) chạy trong mọi bước CI |
| **10. Vượt quyền sửa SSOT, `lost-in-the-middle` & trôi phiên bản** | Khóa `public/data/` & `public/config/` trên PR trừ khi có nhãn `ssot-sync` hoặc xác nhận `[x] SSOT_SYNC_APPROVED`; bắt buộc review theo `CODEOWNERS`; giới hạn `GEMINI.md` `<= 120` dòng / `<= 8 KB` (Hard Constraints ở đầu, Checklist ở cuối); khóa SHA-256 & header dòng 1 cho **5 tệp chuẩn** qua `version-lock.json` (`scripts/policy-rules.mjs`). | `GEMINI.md`, `AGENTS.md`, `skills/web_portal.md`, `DECISIONS.md`, `docs/ARCHITECTURE_PLAYBOOK.md`, `version-lock.json`, `.github/CODEOWNERS`, `scripts/check-scope-gate.mjs` | `validate-data.mjs` (Gate 0), `audit-integrity.mjs` (Group 7 · Checks 7.4–7.5), `npm run check:scope`, `VL-01..VL-08`, `ci.yml` |

---

## 2. Quy trình Kiểm thử Toàn diện (Local & CI Pipeline)

Mọi thay đổi trước khi merge hoặc xuất bản đều chạy theo chuỗi 8 tầng cổng:

```text
[0] npm run check:scope (và trên PR: check-scope-gate.mjs --pr + CODEOWNERS)
     └─ Anti-Overreach Gate: chặn sửa public/data/ & public/config/ khi chưa có nhãn/xác nhận
        ssot-sync; yêu cầu đồng bộ version-lock.json khi sửa GEMINI.md / skills/*.md
[1] npm run validate
     └─ Gates 1–3 cơ bản: CSP index.html, 0 DOM sinks, 0 CDNs, schema, 130+3 mã, 6 Đơn, Zero-PII
[2] npm run audit:integrity
     └─ Audit nguồn (Groups 1–4 & 7): Config/asOf sync (8 JSON), đồ thị tham chiếu chéo, CR-101,
        0 HTML/Markdown rò rỉ trong JSON, 0 external HTTP URLs, 0 Georgia/Times New Roman,
        kiểm soát ngưỡng hồi quy Backlog SSOT, chống rò rỉ Public Repo, unique name,
        chống lost-in-the-middle (GEMINI.md <= 120L/8KB) & SHA-256 version-lock.json
[3] npm run build
     └─ Đóng gói Vite tĩnh (base: './', sourcemap: false, self-hosted .woff2)
[4] npm run validate:dist
     └─ Gate 4: Xác minh dist/index.html giữ CSP production sạch và không có đường dẫn tuyệt đối /
[5] node scripts/build-standalone.mjs
     └─ Đóng gói 1 tệp offline dist/thevista-portal-standalone.html (connect-src 'none')
[6] node scripts/audit-integrity.mjs --dist --standalone --json .ci-artifacts/integrity-audit-report.json
     └─ Audit toàn phần (Groups 1–7): Xác thực dist/assets/*.woff2, SHA-256 sync public/ ↔ dist/,
        JSON.parse(window.__PORTAL_BUNDLE__), Group 7 leak/version-lock & xuất báo cáo JSON
[7] npm run test:e2e
     └─ Phát lại Chromium thật qua Playwright (TC-W01..TC-W14): Desktop 1440×900, Mobile 390×844,
        file:// Standalone, 0 console/page/HTTP errors, tải PNG Zalo & Web Crypto SHA-256
```

Lệnh chạy một bước toàn bộ chuỗi `[1]..[7]` tại máy phát triển (chạy kèm `npm run check:scope` để kiểm tra phạm vi tệp):

```bash
npm run check:scope && npm run test:all
```

---

## 2A. Ranh giới Miền Dữ liệu (Domain-Owned Master) & Chống Rò rỉ lên GitHub Công khai

1. **Tách bạch 2 miền làm chủ (`ADR-011`):**
   - **GitHub Public Master (`theartofnoting/portal`):** Nắm quyền chuẩn mã nguồn SPA, script kiểm toán/CI, test E2E, 5 tệp tài liệu chuẩn (`GEMINI.md`, `AGENTS.md`, `skills/web_portal.md`, `DECISIONS.md`, `docs/ARCHITECTURE_PLAYBOOK.md`), `version-lock.json` và tài liệu kỹ thuật công khai.
   - **Kho dữ liệu nguồn riêng tư (ngoài GitHub public):** Nắm quyền chuẩn sổ dữ liệu gốc, hồ sơ đối soát chi tiết chưa ẩn danh và bản thảo kiến nghị hành chính. GitHub Actions **không kết nối** API kho riêng tư nhằm tránh rò rỉ token và tránh phụ thuộc chéo.
2. **Danh mục cấm tuyệt đối xuất hiện trong repo public (chặn cứng bởi Group 7):**
   - Tài liệu soạn đơn/kiểm toán/phân loại nội bộ, mẫu dự án khác, đường dẫn máy cục bộ cá nhân, liên kết hoặc File ID đám mây riêng tư.
   - Tệp nguồn/nhị phân ngoài phạm vi web tĩnh (`.docx`, `.doc`, `.xlsx`, `.ipynb`, `.sqlite`, `.db`, `.csv`), cũng như tệp trùng tên, bản sao lưu hoặc bản archive (`*_archive*`, `*_dup*`, `*_old*`, `*_v2.*`).
3. **Khóa phiên bản 5 tệp chuẩn & chống *lost-in-the-middle*:**
   - `GEMINI.md` bắt buộc giữ gọn `<= 120` dòng / `<= 8 KB` (Hard Constraints ở đầu, bảng định tuyến mỏng ở giữa, Checklist bàn giao ở cuối) và không chứa frontmatter YAML chưa đóng.
   - Cả **5 tệp chuẩn** (`GEMINI.md`, `AGENTS.md`, `skills/web_portal.md`, `DECISIONS.md`, `docs/ARCHITECTURE_PLAYBOOK.md`) bắt buộc mang header phiên bản + ngày cập nhật tại dòng 1, khớp 1-1 với SHA-256 trong `version-lock.json` (`scripts/policy-rules.mjs`).
4. **Cổng chống vượt quyền sửa SSOT (`check-scope-gate.mjs` + `.github/CODEOWNERS`):**
   - Trên Pull Request, mọi chỉnh sửa dưới `public/data/` hoặc `public/config/` bị từ chối mặc định trừ khi PR có nhãn `ssot-sync`, tích `[x] SSOT_SYNC_APPROVED` trong mô tả PR, hoặc commit mang trailer `SSOT-Sync-Approved: true` kèm phê duyệt của chủ sở hữu theo `.github/CODEOWNERS`.

---

## 3. Quy trình Đồng bộ SSOT & Công bố SHA-256 Tài liệu PDF

1. **Không sửa tay `public/data/*.json` đối với nội dung văn bản SSOT (ADR-006 / D-009):** Mọi chỉnh sửa nội dung mã vấn đề phải thực hiện tại nguồn SSOT rồi xuất lại đồng bộ cả 7 tệp JSON trong `public/data/`. Nhóm kiểm tra Group 4 trong `scripts/audit-integrity.mjs` khóa cứng `0` trường cắt chuỗi `…` (`truncationBaselines = 0/0/0/0/0/0`) và bắt buộc `QT01.verified` giữ nguyên mã số doanh nghiệp công khai `0317883957`.
2. **Đồng bộ ngày phát hành (`asOf`):** Khi cập nhật dữ liệu mới, cập nhật đồng nhất trường `asOf` ở `public/config/site-config.json` và toàn bộ 7 tệp trong `public/data/`. `audit-integrity.mjs` sẽ từ chối nếu bất kỳ tệp nào lệch `asOf`.
3. **Công bố 04 tệp PDF chuẩn (`DOC-01..DOC-04`):**
   - Khi chuyển `status` từ `"pending_release"` sang `"published"` trong `public/data/documents.json`, bắt buộc đặt tệp PDF tương ứng vào `public/docs/` đúng trường `path` (`./docs/...`) và điền đủ chuỗi hex 64 ký tự `sha256` thật.
   - `audit-integrity.mjs` (Group 2) sẽ tự động băm lại tệp PDF trên đĩa để xác nhận khớp 100% với `documents.json` trước khi cho phép build.

---

## 4. Ranh giới An toàn cho Chức năng Mở rộng

- **Cờ `community-fund.json` mặc định `enabled: false`:** Cả `public/config/community-fund.json` và `public/data/community-fund.json` phải đồng bộ ở trạng thái `false` cho tới khi cộng đồng cư dân thông qua quy chế minh bạch quỹ. `audit-integrity.mjs` kiểm tra đồng bộ hai tệp này và phát cảnh báo nếu cờ đang bật.
- **Kích hoạt Giai đoạn 2 (Backend cho Việc 5 — Kiểm đếm HNNCC):** Tuyệt đối không gắn thêm backend trực tiếp vào cổng tĩnh hiện tại nếu chưa hoàn tất đủ 5 kiểm soát trong Mục 7 của [ARCHITECTURE.md](../ARCHITECTURE.md#7-b%E1%BA%A3n-thi%E1%BA%BFt-k%E1%BA%BF-b%E1%BA%A3o-m%E1%BA%ADt-backend-ch%E1%BB%89-k%C3%ADch-ho%E1%BA%A1t-%E1%BB%9F-giai-%C4%91o%E1%BA%A1n-2-khi-b%E1%BA%ADt-th%E1%BA%ADt-vi%E1%BB%87c-5--ki%E1%BB%83m-%C4%91%E1%BA%BFm-hnncc): `Zero-ID-Storage`, `UNIQUE(unit_hash)`, khóa transaction trần `< 3` ủy quyền phía máy chủ, `HMAC-SHA256` receipt code và append-only audit log.

---

## 5. Quy trình Xử lý Sự cố & Hoàn tác (Incident & Rollback)

1. Nếu GitHub Actions CI/Deploy báo đỏ ở bất kỳ bước nào (`validate`, `audit:integrity`, `build-standalone`, `test:e2e`), pipeline tự động **dừng xuất bản** (`deploy` phụ thuộc `needs: build`) nên phiên bản GitHub Pages đang chạy không bị ảnh hưởng.
2. Tải artifact `.ci-artifacts/` (`integrity-audit-report.json` và ảnh chụp màn hình Playwright từ `e2e/`) trong GitHub Actions run để chẩn đoán lỗi.
3. Nếu cần hoàn tác nhanh một commit đã lên `main`:
   ```bash
   git revert <commit-sha>
   git push origin main
   ```
   Workflow `deploy.yml` sẽ tự động chạy lại toàn bộ 7 tầng kiểm tra trước khi đưa bản ổn định trở lại GitHub Pages.
