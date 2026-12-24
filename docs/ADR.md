# Architecture Decision Records (ADRs) — Cổng Giám sát Cư dân The Vista An Phú

Tài liệu này ghi nhận đầy đủ các quyết định kiến trúc cốt lõi của `theartofnoting/portal`, bao gồm bối cảnh, phương án lựa chọn, hệ quả kỹ thuật và cơ chế kiểm chứng tự động cho từng quyết định. Xem thêm bản đồ bảo vệ tại [SAFEGUARDS.md](./SAFEGUARDS.md) và tổng quan kiến trúc tại [../ARCHITECTURE.md](../ARCHITECTURE.md).

---

## Mục lục Quyết định Kiến trúc

| Mã ADR | Tên quyết định | Trạng thái | Ngày chốt | Cơ chế kiểm chứng tự động |
| :--- | :--- | :--- | :--- | :--- |
| **ADR-001** | Static SPA + JSON một chiều + Gói Offline Độc lập | Accepted | 15/12/2026 | `validate-data.mjs`, `audit-integrity.mjs --standalone`, `TC-W14` |
| **ADR-002** | Bộ dựng Rich-Text thuần React (`0` HTML injection & auto-link mã trần) | Accepted | 16/12/2026 | `validate-data.mjs` (Gate 1/3), `audit-integrity.mjs` (Group 3), `TC-W11`, `TC-W12` |
| **ADR-003** | Tách biệt CSP Dev và Production tại `vite.config.js` | Accepted | 15/12/2026 | `validate-data.mjs --dist` (Gate 4), `audit-integrity.mjs --dist` (Group 5) |
| **ADR-004** | Đọc cấu hình định mức từ `site-config.json` & In kép A4 | Accepted | 15/12/2026 | `audit-integrity.mjs` (Group 1), `TC-W06`, `TC-W13` |
| **ADR-005** | Giữ nguyên văn tiếng Việt trong 133 dòng khi chuyển `EN` | Accepted | 15/12/2026 | `VerificationHub.jsx` (Documentary Fidelity Notice), `TC-W08` |
| **ADR-006** | Không sửa tay SSOT (`public/data/*.json`) từ Frontend (`0` cắt chuỗi & `QT01`) | Accepted | 16/12/2026 | `audit-integrity.mjs` (Group 4 — Zero Ellipsis & QT01 Guard), `check-scope-gate.mjs` |
| **ADR-007** | Bộ font tự chủ chuyên tiếng Việt `@fontsource/be-vietnam-pro` | Accepted | 16/12/2026 | `audit-integrity.mjs` (Groups 3, 5, 6), `TC-W11`, `TC-W14` |
| **ADR-008** | Script kiểm toán toàn vẹn đa tầng (`scripts/audit-integrity.mjs`) | Accepted | 16/12/2026 | `npm run audit:integrity` & `npm run audit:integrity:full` |
| **ADR-009** | Cổng CI bắt buộc đa bước trên PR & Deploy (`ci.yml` + `deploy.yml`) | Accepted | 16/12/2026 | GitHub Actions `ci.yml` (`pull_request`) & `deploy.yml` (`main`) |
| **ADR-010** | Kiểm thử phát lại Chromium kép (`dist/` Preview + `file://` Standalone) | Accepted | 16/12/2026 | `scripts/test-e2e-effectiveness.py` (`TC-W01..TC-W14`) |
| **ADR-011** | Miền làm chủ 1 chiều, Chống rò rỉ Public Repo, Anti-Lost-in-the-Middle, Version-Lock & PR Scope Gate | Accepted | 16/12/2026 | `audit-integrity.mjs` (Group 7), `check-scope-gate.mjs`, `CODEOWNERS`, `ci.yml` |
| **ADR-012** | Cẩm nang hai miền và kiểm tra tập trung | Accepted | 16/12/2026 | Group 7 |
| **ADR-013** | Ghép Story với danh mục đích | Proposed | 21/12/2026 | ST-05, ST-15 |
| **ADR-014** | Khóa 5 tệp chuẩn, nguồn quy tắc `version-lock` duy nhất & đồng bộ Gate 0 | Accepted | 23/12/2026 | `validate-data.mjs` (Gate 0), `audit-integrity.mjs` (Group 7.4), `check-scope-gate.mjs`, `VL-01..VL-09` |
| **ADR-015** | Kiểm định ngày lịch & trình tự thời gian trên `storyAdapter.js` (FE-01) | Accepted | 23/12/2026 | `ST-16..ST-19` (`test-story-integration.mjs`) |
| **ADR-016** | Đọc nhanh dựng từ bản đã duyệt & cổng liên kết sâu (FE-02) | Accepted | 24/12/2026 | `FE-U11..FE-U14`, `TC-W15..TC-W18` |

---

## ADR-001 — Static SPA + JSON một chiều + Gói Offline Độc lập (`build-standalone.mjs`)

- **Status:** Accepted
- **Date:** 2026-12-15 (cập nhật 2026-12-16)
- **Context:** Cổng thông tin phục vụ 750 hộ cư dân, kiểm toán viên, luật sư và 06 cơ quan nhà nước để tra cứu dữ liệu giám sát **chỉ đọc (read-only)**. Nếu dựng backend/CSDL ở Giai đoạn 1 sẽ phát sinh chi phí vận hành, bề mặt tấn công máy chủ (SQLi, SSRF, lộ khóa API), và phụ thuộc kết nối mạng khi mở tệp gửi qua Zalo/email.
- **Decision:**
  - Triển khai 100% Static SPA (Vite + React 18 + CSS thuần) nạp dữ liệu tĩnh một chiều từ `public/data/*.json` và `public/config/*.json` với đường dẫn tương đối (`base: './'`).
  - Duy trì script `scripts/build-standalone.mjs` nhúng JS/CSS, `.woff2` (Base64), `favicon.svg` (Base64) và `window.__PORTAL_BUNDLE__` thành duy nhất 1 tệp `dist/thevista-portal-standalone.html` hoạt động ở chế độ `connect-src 'none'` qua `file://`.
  - Bọc `localStorage.getItem` và `window.history.replaceState` trong `try/catch` tại `src/App.jsx` để tránh lỗi `SecurityError` khi trình duyệt mở trực tiếp tệp cục bộ `file://`.
- **Consequences:**
  - Chi phí hạ tầng bằng `0 đ`, chịu tải cao qua CDN tĩnh (GitHub Pages), và bản offline bảo toàn đủ `133/133` mã không cần Internet.
  - Các tác vụ ghi nhận/đối chiếu cá nhân thật (như Việc 5) chỉ ở trạng thái mô phỏng giao diện cho tới khi kích hoạt Giai đoạn 2 theo thiết kế tách biệt.
- **Automated Verification:** `scripts/validate-data.mjs`, `scripts/audit-integrity.mjs --standalone` (Group 6), và kịch bản E2E `TC-W14` mở `file://.../thevista-portal-standalone.html`.

---

## ADR-002 — Bộ dựng Rich-Text thuần React (`renderRichText.jsx`) thay vì HTML Injection

- **Status:** Accepted
- **Date:** 2026-12-15 (cập nhật 2026-12-16)
- **Context:** Nguồn SSOT JSON chỉ lưu **văn bản thuần** kèm định dạng nhấn mạnh (`**...**`, `*(...)*`, `- `) tại FAQ/Action và **mã vấn đề trần** (như `HN09` tại `HN02`); `scripts/validate-data.mjs` hiện cấm nhúng liên kết Markdown `[...](#...)` vào JSON để giữ sạch dữ liệu nguồn. Nếu dùng `dangerouslySetInnerHTML` hoặc parser Markdown ngoài sẽ tạo rủi ro XSS và tăng kích thước bundle.
- **Decision:** Xây dựng tokenizer JSX thuần React (`RichText` và `RichInline` trong `src/utils/renderRichText.jsx`) chỉ hỗ trợ danh sách dấu `- `, đậm `**`, nghiêng `*`, tự động nhận diện mã vấn đề trần (`ISSUE_CODE_RE`) để tạo nút nhảy tới Explorer khi truyền `onCodeRef` (và vẫn hỗ trợ dự phòng `[CODE](#id)` nếu được truyền ở tầng UI). Cấm tuyệt đối `dangerouslySetInnerHTML`, `.innerHTML`, `eval(`, `new Function(`, `document.write(`.
- **Consequences:** Loại bỏ hoàn toàn bề mặt XSS DOM injection; giữ `public/data/*.json` thuần văn bản sạch 100%, không lẫn cú pháp anchor `[...](#...)` khi đồng bộ đa kênh.
- **Automated Verification:** `validate-data.mjs` (Gates 1 & 3 — chặn mọi `[...](#...)` trong JSON), `audit-integrity.mjs` (Group 3 — raw HTML, unintended Markdown & DOM sink scans), và `TC-W11` + `TC-W12` trong Chromium E2E.

---

## ADR-003 — Tách biệt CSP Dev và Production tại `vite.config.js`

- **Status:** Accepted
- **Date:** 2026-12-15
- **Context:** `index.html` khóa cứng Content Security Policy (`script-src 'self'; connect-src 'self'; font-src 'self'; object-src 'none'; form-action 'none';`), nhưng Vite HMR khi chạy `npm run dev` cần WebSocket (`ws:`/`wss:`) và inline module preamble.
- **Decision:** Sử dụng plugin `devCspRelaxPlugin` (`apply: 'serve'`) trong `vite.config.js` để chỉ nới lỏng CSP khi chạy dev server cục bộ; tuyệt đối không sửa đổi `index.html` gốc và khóa `build.sourcemap: false`.
- **Consequences:** Môi trường dev hoạt động mượt mà với HMR trong khi bản build `dist/index.html` luôn giữ nguyên CSP chặt chẽ; bản standalone chỉ nới có kiểm soát cho inline bundle (`script-src 'self' 'unsafe-inline'`, `font-src 'self' data:`, `connect-src 'none'`).
- **Automated Verification:** `validate-data.mjs --dist` (Gate 4) và `audit-integrity.mjs --dist --standalone` (Groups 5–6).

---

## ADR-004 — Nối cấu hình thực tế `site-config.json` & Chế độ in kép A4

- **Status:** Accepted
- **Date:** 2026-12-15 (cập nhật 2026-12-16)
- **Context:** Các định mức quản trị (`households: 750`, `votingBaseSqm: 95422`, `proxyCapPerRep: 3`, `bylawProxyClause: "D013 Điều 6.4(c)"`, `asOf`) cần nhất quán giữa máy tính căn hộ, công cụ Việc 5 và bản in Phiếu đồng thuận A4. Ngoài ra, bấm in trình duyệt thông thường sẽ in cả thanh điều hướng và SVG.
- **Decision:**
  - Nạp động định mức từ `public/config/site-config.json` (bao gồm `votingBaseSqm` trong phép tính `shareOfFundM` tại `src/App.jsx` và các ngưỡng trong `ActionModal.jsx` + `PrintableConsentSheet.jsx`).
  - Thiết lập thuộc tính `data-print-mode="summary" | "consent"` khi in để xuất riêng `PrintableConsentSheet` (bảng ký 10 hộ Zero-PII) sạch sẽ trên khổ A4.
- **Consequences:** Tránh lệch số liệu giữa các màn hình khi cập nhật kỳ báo cáo; giữ tách bạch hoàn toàn *Phiếu đồng thuận tập thể* với *Giấy ủy quyền*.
- **Automated Verification:** `audit-integrity.mjs` (Group 1 — sync `site-config.json` & `asOf` trên toàn bộ 8 tệp JSON), `TC-W02`, `TC-W06`, `TC-W13`.

---

## ADR-005 — Giữ văn bản đối chiếu gốc tiếng Việt trong Explorer 133 dòng khi chuyển `EN`

- **Status:** Accepted
- **Date:** 2026-12-15
- **Context:** Cổng hỗ trợ song ngữ `VI/EN` cho điều hướng, Tổng quan, Lộ trình, 05 Quyền lợi, 05 Việc làm ngay và 08 FAQ. Tuy nhiên, việc dịch máy 133 bản ghi chi tiết và trích dẫn luật/biên bản tiếng Việt dễ gây sai lệch thuật ngữ pháp lý trước cơ quan nhà nước.
- **Decision:** Giữ nguyên văn tiếng Việt chuẩn hóa trong bảng tra cứu 133 mã chi tiết ở chế độ `EN`, đồng thời hiển thị khung **Documentary Fidelity Notice** giải thích rõ lý do bảo toàn nguyên bản chứng từ.
- **Consequences:** Đảm bảo người đọc tiếng Anh hiểu toàn bộ bối cảnh và kết luận tóm tắt mà không làm biến dạng văn bản chứng cứ gốc.
- **Automated Verification:** `TC-W08` xác minh chuyển đổi `VI <-> EN` và `VerificationHub.jsx` kiểm soát hiển thị notice theo `lang !== 'vi'`.

---

## ADR-006 — Không sửa tay dữ liệu SSOT (`public/data/*.json`) từ Frontend

- **Status:** Accepted
- **Date:** 2026-12-15 (cập nhật 2026-12-16)
- **Context:** Trước đây quá trình trích xuất từ nguồn SSOT còn tồn đọng một số trường kết thúc bằng dấu cắt chuỗi `…` (`19 / 5 / 23 / 30 / 7`) và `QT01.verified` từng bị regex số tài khoản che nhầm mã số doanh nghiệp công khai thành `[TK đã ẩn]`.
- **Decision:** Nghiêm cấm vá tay dữ liệu trong JSON tại tầng Frontend để tránh phân kỳ với nguồn sự thật duy nhất (SSOT); mọi cập nhật phải đi qua PR có nhãn `ssot-sync` hoặc `SSOT-Sync-Approved: true` (`check-scope-gate.mjs`). Sau khi hoàn tất làm sạch `0` dấu `…` và khôi phục `0317883957` cho `QT01` (`D-009`), khóa cứng `truncationBaselines = 0/0/0/0/0/0` và nâng kiểm tra `QT01` giữ `0317883957` thành lỗi **FAIL** bắt buộc trong Group 4.
- **Consequences:** Bảo toàn truy xuất nguồn gốc 1-1 với sổ theo dõi gốc; bất kỳ lần đồng bộ nào phát sinh dù chỉ `1` trường cắt `…` hoặc che nhầm `QT01` đều bị chặn ngay tại CI.
- **Automated Verification:** `audit-integrity.mjs` (Group 4 — Zero Truncation & QT01 Guard) và `check-scope-gate.mjs`.

---

## ADR-007 — Bộ font tự chủ chuyên tiếng Việt (`@fontsource/be-vietnam-pro`)

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** Font hệ thống `Georgia` / `Times New Roman` thiếu tập ký tự tiếng Việt mở rộng (`ệ`, `ộ`, `ử`, `ỹ`, `đ`), khiến trình duyệt tự fallback giữa từ và làm vỡ chữ trên tiêu đề, thẻ Zalo PNG cũng như `public/favicon.svg`. Việc gọi Google Fonts CDN lại vi phạm nguyên tắc `Zero-CDN` và `font-src 'self'`.
- **Decision:** Đóng gói cục bộ `@fontsource/be-vietnam-pro` (đầy đủ tập con `vietnamese` + `latin` `.woff2`) vào Vite bundle (`src/main.jsx`), cập nhật `src/index.css`, `src/utils/zaloCardCanvas.js`, và `public/favicon.svg` dùng cùng stack `'Be Vietnam Pro'` thay thế hoàn toàn `Georgia`/`Times New Roman`. Nhúng trực tiếp `.woff2` dạng Base64 (`data:font/woff2;base64,...`) trong bản offline standalone.
- **Consequences:** Hiển thị dấu tiếng Việt đồng nhất trên mọi hệ điều hành và trong cả bản offline `file://`, không phát sinh kết nối mạng ngoài.
- **Automated Verification:** `audit-integrity.mjs` (Groups 3, 5, 6 — phát hiện mọi hồi quy `Georgia`/`Times New Roman` và kiểm đếm tối thiểu 6 tệp `vietnamese` + 6 tệp `latin` `.woff2`), `TC-W11`, `TC-W14`.

---

## ADR-008 — Script kiểm toán toàn vẹn đa tầng (`scripts/audit-integrity.mjs`)

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** `scripts/validate-data.mjs` (4 cổng QA) kiểm tra tốt CSP cơ bản, tổng số `130 + 3` mã, đồng bộ số đếm 6 đơn và từ cấm; tuy nhiên chưa kiểm tra tính đồng nhất `asOf` trên cả 8 tệp JSON, đồ thị tham chiếu chéo (`timeline.json` stages/milestones/pills -> `issueId`/`petId`/`rightId`/`actionId`, `[CODE](#id)` inline), tính đối xứng 1-1 giữa `roles` và `activePetitions`, quy tắc tách 20 mã Nội bộ `CR-101`, HTML/Markdown rò rỉ trong JSON, SHA-256 đồng bộ 1-1 giữa `public/` và `dist/`, cũng như tính toàn vẹn của gói offline `thevista-portal-standalone.html`.
- **Decision:** Bổ sung `scripts/audit-integrity.mjs` (Node ESM thuần, 0 dependency ngoài) chạy 6 nhóm kiểm toán độc lập với các cờ `--dist`, `--standalone`, và `--json <path>` xuất báo cáo kiểm toán có chữ ký SHA-256 của toàn bộ tệp nguồn và bản build.
- **Consequences:** Mọi sai lệch cấu hình, đứt gãy liên kết chéo, rò rỉ PII/từ cấm/HTML/CDN/legacy font hoặc sai khác bản build đều bị phát hiện trước khi phát hành và lưu vết thành artifact JSON có checksum.
- **Automated Verification:** `npm run audit:integrity` (Groups 1–4 trong `npm run check`) và `npm run audit:integrity:full` (Groups 1–6 trong `npm run build:standalone` và CI).

---

## ADR-009 — Cổng CI bắt buộc đa bước trên PR & Deploy (`ci.yml` + `deploy.yml`)

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** Workflow `.github/workflows/deploy.yml` ban đầu chỉ chạy khi `push` lên `main` và chỉ dừng ở `validate` → `build` → `validate:dist` (chưa chạy trên Pull Request, chưa đóng gói/kiểm toán standalone, chưa chạy Chromium E2E playback).
- **Decision:**
  - Tạo `.github/workflows/ci.yml` chạy tự động trên `pull_request` nhắm vào `main` (và `workflow_dispatch`).
  - Nâng cấp job `build` trong `.github/workflows/deploy.yml` trước bước `upload-pages-artifact` (chỉ xuất `./dist`) và job `deploy` (`needs: build`).
  - Cả hai workflow bắt buộc vượt qua tuần tự: `npm ci` → `npm run validate` → `npm run audit:integrity` → `npm run build` → `npm run validate:dist` → `node scripts/build-standalone.mjs` → `node scripts/audit-integrity.mjs --dist --standalone --json .ci-artifacts/integrity-audit-report.json` → Playwright Chromium E2E (`TC-W01..TC-W14`) → tải lên CI artifacts (`.ci-artifacts/`, giữ tách biệt khỏi `./dist`).
- **Consequences:** Mọi bản thay đổi đều phải chứng minh vượt qua cả kiểm toán tĩnh, kiểm toán gói build/standalone và phát lại trình duyệt thật trước khi được merge hoặc xuất bản lên GitHub Pages.
- **Automated Verification:** Trạng thái xanh của workflow `CI Gate` trên PR và `Validate, Build & Deploy Resident Portal` trên `main`.

---

## ADR-010 — Kiểm thử phát lại Chromium kép (`dist/` Preview + `file://` Standalone)

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** Bộ kiểm thử E2E ban đầu (`TC-W01..TC-W10`) chỉ trỏ cứng `/usr/bin/google-chrome`, chưa kiểm tra tải font `Be Vietnam Pro`, render rich-text FAQ/Rights, hồ sơ 4 phần & cross-ref `[HN09]`, thoát Modal bằng `Escape`, tải ảnh Zalo 4:5 PNG, bản in A4 DOM và khả năng chạy offline của `thevista-portal-standalone.html` qua giao thức `file://`.
- **Decision:** Mở rộng `scripts/test-e2e-effectiveness.py` với hàm dò tìm trình duyệt di động (`CHROME_PATH` env → `/usr/bin/google-chrome` → `chromium` → Playwright bundled Chromium) và bổ sung 4 kịch bản `TC-W11..TC-W14` bao phủ toàn bộ luồng tương tác Desktop (`1440x900`), Mobile (`390x844`) và Standalone HTML (`file://`).
- **Consequences:** Đảm bảo 0 lỗi console, 0 lỗi JS runtime, 0 lỗi HTTP ≥ 400 trên cả bản web phục vụ qua HTTP và bản offline gửi qua Zalo/email.
- **Automated Verification:** `npm run test:e2e` và `npm run test:all` (yêu cầu `14/14 PASSED`).

---

## ADR-011 — Miền làm chủ 1 chiều, Chống rò rỉ Public Repo, Anti-Lost-in-the-Middle, Version-Lock & PR Scope Gate

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** Repo `theartofnoting/portal` là repo **công khai (`public`)** phục vụ GitHub Pages cho 750 hộ cư dân. Nếu đưa nguyên bộ tài liệu điều hướng nội bộ, mẫu khiếu nại, hướng dẫn phân loại nội bộ hay liên kết/ID kho lưu trữ riêng tư lên repo này để khóa phiên bản chung sẽ gây rò rỉ sổ tay tác chiến nội bộ ra công khai và tạo rủi ro đa nguồn sự thật (Dual-SSOT). Đồng thời, các tệp hướng dẫn quá dài (> 20 KB) dễ gây suy giảm chú ý giữa ngữ cảnh (*lost-in-the-middle*), và PR giao diện cần bị chặn nếu vô tình sửa `public/data/` hoặc `public/config/`.
- **Decision:**
  - **Miền làm chủ 1 chiều (Domain-Owned Master):** GitHub `theartofnoting/portal` chỉ làm chủ mã nguồn web công khai, cổng kiểm toán tĩnh, kiểm thử E2E và tài liệu kỹ thuật công khai; dữ liệu nguồn và hồ sơ tác chiến nội bộ giữ hoàn toàn trong kho lưu trữ riêng tư.
  - **`GEMINI.md` chống *lost-in-the-middle* & `skills/web_portal.md` sạch:** Đặt `GEMINI.md` gọn (`<= 120` dòng, `<= 8 KB`), khóa giới hạn cứng ở đầu tệp (*Primacy Zone*), bảng định tuyến mỏng ở giữa và checklist bàn giao ở cuối (*Recency Zone*); tách `skills/web_portal.md` sạch 100% tham chiếu nội bộ.
  - **Khóa phiên bản & dòng 1 chuẩn (`version-lock.json`):** Bắt buộc dòng 1 của tài liệu khóa mang comment chuẩn `version` + `updated` + `domain` + `master`, khớp 1-1 với mã SHA-256 trong `version-lock.json` (từ `D-026` / [ADR-014](#adr-014), mở rộng lên đủ 5 tệp chuẩn).
  - **Cổng chống rò rỉ Public Repo (Group 7 trong `scripts/audit-integrity.mjs`):** Quét toàn bộ repo chặn tệp chiến lược nội bộ, tệp `.docx`/`.xlsx`/`.ipynb`/`.sqlite`/`.csv`, tên tệp trùng/archive/bản sao và mọi URL/ID/dấu hiệu kho riêng tư.
  - **Cổng chống vượt quyền trên PR (`scripts/check-scope-gate.mjs` + `.github/CODEOWNERS` + `ci.yml`):** Chặn PR chỉnh sửa `public/data/` hoặc `public/config/` trừ khi được xác nhận tường minh (`ssot-sync` label, `[x] SSOT_SYNC_APPROVED`, hoặc commit trailer `SSOT-Sync-Approved: true`), và yêu cầu cập nhật `version-lock.json` đồng bộ khi sửa `GEMINI.md`/`skills/*.md`.
- **Consequences:** Không bao giờ lộ tài liệu nội bộ lên GitHub công khai, không thể quên cập nhật `version-lock.json` hay sửa nhầm dữ liệu SSOT trên PR UI, và vẫn giữ `GEMINI.md` gọn nhẹ, tối ưu ngữ cảnh.
- **Automated Verification:** `npm run audit:integrity` (Group 7), `npm run check:scope`, `.github/CODEOWNERS`, và `.github/workflows/ci.yml`.

---

## ADR-012 — Cẩm nang Kiến trúc Hai Miền (Two-Layer Playbook), Zero-Hardcode 100% (`D-011`) & Thống nhất QA Policy Rules

- **Status:** Accepted
- **Date:** 2026-12-16
- **Context:** Dù `D-010` đã chuyển hầu hết nội dung sống sang JSON, tầng `src/` vẫn còn một số fallback tĩnh (`95422`, `101.5`, `22000`, `750`, `133`, `05`, `06`, `08`, mã mẫu tìm kiếm, nhãn nhánh `Tháp 4`, bảng màu `D-001` trong `zaloCardCanvas.js`), quy tắc từ cấm & CDN cấm bị lặp lại ở hai file kiểm toán (`scripts/validate-data.mjs` và `scripts/audit-integrity.mjs`), và thiếu một tài liệu Playbook tổng quan bắt buộc tại Gate 0 để mọi agent mới hiểu ngay dòng chảy dữ liệu giữa Kho nguồn riêng tư (Miền A) và Cổng web công khai (Miền B).
- **Decision:**
  - Tạo [`docs/ARCHITECTURE_PLAYBOOK.md`](./ARCHITECTURE_PLAYBOOK.md) làm tài liệu Playbook lớp công khai (không chứa liên kết, ID hay marker nội bộ thuộc Miền A), khóa bắt buộc đọc tại Gate 0 trong `AGENTS.md`, `GEMINI.md` và `SKILL.md`, đồng bộ cặp tài liệu Playbook nội bộ phía Miền A.
  - Xóa 100% fallback/chuỗi nghiệp vụ viết cứng còn sót trong toàn bộ tầng `src/`, nạp `site-config.json` & `community-fund.json` đồng thời qua `Promise.all`, và đồng bộ `src/utils/zaloCardCanvas.js` sang hệ màu `D-007` (*Architectural Platinum `#E5E5E5` & Heritage Emerald `#244C38`*).
  - Tạo [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs) làm nguồn chân lý duy nhất cho danh sách từ cấm, regex tài khoản ngân hàng, `FORBIDDEN_CDNS` và `MANDATORY_GOVERNANCE_FILES`; mở rộng kiểm toán `.woff2` của `@fontsource/lora` trong `scripts/audit-integrity.mjs`.
- **Consequences:** Mọi agent mới vào dự án nắm ngay bản đồ Component ↔ JSON ↔ nguồn biên dịch và quy trình `ssot-sync`; giao diện React không còn phụ thuộc hằng số dự án cứng; và bảo trì quy tắc kiểm toán chỉ cần sửa tại một tệp duy nhất.
- **Automated Verification:** `npm run check:scope`, `npm run validate`, `npm run audit:integrity:full` (Group 5/6/7 kiểm cả `@fontsource/lora` + `docs/ARCHITECTURE_PLAYBOOK.md` + zero-leak) và `npm run test:e2e` (`20/20`).

<a id="adr-013"></a>
## ADR-013 — Ràng buộc Story B+ với phiên bản danh mục

**Đề xuất ngày 21/12/2026 · D-025.** Mã nhóm ổn định nhưng tên nhóm có thể đổi. Công cụ trước đây luôn đọc danh mục trong kho. Một lần kiểm thành công có thể dùng nhầm phiên bản.

1. Bên xuất lấy mã vấn đề từ `items[].code`, nối `rightId` với `groups[].id` của **danh mục đích**. Sinh `portalRightId` có tiền tố `portal.right.` và `portalRightLabel` từ `shortVi` sau khi bỏ số thứ tự theo `stripGroupOrderPrefix`. Chặn mã thiếu, lặp hoặc liên kết không duy nhất. Mã nhóm quyền lợi và mã quy tắc nghiệp vụ thuộc hai hệ độc lập.
2. Trước khi xuất, bên quản lý nguồn xác nhận dữ kiện, ngày, quyền xem và chứng cứ. Tách câu hỏi, phản hồi và giao tài liệu. Dữ liệu hiển thị công khai và Story riêng dùng chung căn cứ, có phạm vi và quyền khác nhau. Không suy ra câu hỏi khi thiếu chứng cứ.
3. Người được phép kiểm đối chiếu từng tập với danh sách dự kiến riêng. Gói thử công khai và tập Story có thể giao nhau một phần. Không lấy danh sách kỳ vọng từ chính đầu ra đang chấm. Kiểm mã băm danh mục trước khi gọi cùng bộ kiểm hợp đồng với trình đọc.
4. FE dừng khi lệch nhãn. Tự đổi tên, thêm bí danh hoặc bỏ qua lỗi sẽ che mất sai phiên bản. Trả lỗi theo trường, sửa ở bên xuất rồi kiểm lại. Không đưa hồ sơ thật, biên nhận hoặc báo cáo riêng vào Git và CI.

**Hệ quả.** Có thể đổi tên nhóm mà giữ nguyên mã. Gói cũ phải được kiểm lại nếu danh mục đổi. Cờ kiểm danh mục chỉ áp dụng cho CLI. Trình duyệt và ST-14 vẫn dùng danh mục của bản đang chạy. Xem [cách kiểm cùng phiên bản](../QA_PROCESS.md#story-integration).

<a id="adr-014"></a>
## ADR-014 — Mở rộng `version-lock.json` lên 5 tệp chuẩn & đồng bộ Gate 0 (`D-026`)

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** `ADR-011` ban đầu chỉ khóa `GEMINI.md` và `skills/web_portal.md` trong `version-lock.json`, trong khi `AGENTS.md`, `DECISIONS.md` và `docs/ARCHITECTURE_PLAYBOOK.md` không được kiểm SHA-256 hay header phiên bản. Bộ lọc khóa bị nhân bản giữa `audit-integrity.mjs` và `check-scope-gate.mjs`, còn Gate 0 trong `validate-data.mjs` chưa gọi kiểm tra `version-lock`.
- **Decision:**
  - Chốt nguồn quy tắc duy nhất (`VERSION_LOCK_META`, `VERSION_LOCK_FILES`, `VERSION_LOCK_HEADER_RE`, `verifyVersionLock()`, `compareSemver()`, `verifyVersionBumpAgainstBase()`) tại [`scripts/policy-rules.mjs`](../scripts/policy-rules.mjs) cho đúng **5 tệp chuẩn**: `GEMINI.md`, `AGENTS.md`, `skills/web_portal.md`, `DECISIONS.md`, `docs/ARCHITECTURE_PLAYBOOK.md`.
  - Đồng bộ Gate 0 (`scripts/validate-data.mjs`), Group 7.4 (`scripts/audit-integrity.mjs`) và `scripts/check-scope-gate.mjs` (`--pr` bỏ fallback `HEAD~1`, bắt buộc tăng phiên bản so với base commit; fail-closed khi thiếu base ref hoặc base/HEAD `version-lock.json` thiếu, JSON lỗi, sai cấu trúc) cùng đọc từ `scripts/policy-rules.mjs`.
  - Kiểm chặt metadata, tập khóa chính xác, path safety (chặn `..`, absolute path, symlink, tệp lạ), header semver/date hợp lệ và SHA-256 parity.
- **Automated Verification:** `npm run validate`, `npm run audit:integrity`, `npm run check:scope`, và bộ kiểm thử `VL-01..VL-09` trong `scripts/test-policy-regression.mjs`.

<a id="adr-015"></a>
## ADR-015 — Kiểm định ngày lịch & trình tự thời gian Story B+ không đổi schema (`D-027`)

- **Status:** Accepted
- **Date:** 2026-12-23
- **Context:** Schema `bplus.private.1` lưu `sources[].docDate` và `records[].dateLabel` dưới dạng chuỗi tự do; bộ kiểm cũ chỉ kiểm `root.asOf` (`YYYY-MM-DD`), bỏ lọt ngày lịch sai `31/02/2026`, phản hồi sau `asOf`, phản hồi trước ngày hỏi và trùng `asOf` ở dạng `DD/MM/YYYY`.
- **Decision:**
  - Chuyển `parseFullCalendarDate()` sang **allowlist**: chỉ chấp nhận `ALLOWED_DATE_FORMATS` (`YYYY-MM-DD`, `DD/MM/YYYY`); tách riêng nhãn văn bản hợp đồng `ALLOWED_NON_DATE_LABELS`; mọi chuỗi chứa chữ số ngoài 2 chuẩn đều trả `invalid` (`INVALID_CALENDAR_DATE`).
  - Bắt buộc ngày cụ thể hợp lệ cho câu hỏi/phản hồi/giao thực tế (`MISSING_QUESTION_DATE`, `MISSING_ANSWER_DATE`, `MISSING_DELIVERY_DATE`) kể cả khi dùng nhãn trong `ALLOWED_NON_DATE_LABELS`.
  - Chỉ miễn `EVENT_AFTER_AS_OF` và `DELIVERY_AFTER_AS_OF` khi bản ghi được dùng **riêng** cho `delivery === 'scheduled'` (không dùng chung với `events[]`, `explained[]`, `follow[]`, `figures[]`, câu hỏi, phản hồi hay giao thực tế); kiểm luôn `SOURCE_AFTER_AS_OF`.
  - Lỗi 5–7 (giá trị số, bản chất VAT/kỳ, mâu thuẫn ngữ nghĩa nội dung `result`) được bàn giao sang M03.2 / Miền A qua trường dữ liệu cấu trúc, không giả lập bằng regex tại FE.
- **Automated Verification:** `ST-16..ST-19` trong `scripts/test-story-integration.mjs`.

---

<a id="adr-016"></a>
## ADR-016 — Đọc nhanh dựng từ bản đã duyệt & cổng liên kết sâu (`D-028`)

- **Status:** Accepted
- **Date:** 2026-12-24
- **Context:** Trang đọc nhanh cần nội dung ngắn cho từng vấn đề, trong khi chỉ một phần danh mục đã qua cổng biên tập. Viết nội dung vào giao diện hoặc lấy trường chưa duyệt để lấp chỗ trống sẽ vượt quyền công bố.
- **Decision:**
  - `src/utils/quickRead.js` là nơi duy nhất tạo bản đọc nhanh. Hàm trả `null` nếu thiếu một trong ba điều kiện của cổng biên tập hoặc thiếu bản đã duyệt. Trường không có nguồn duyệt trả `null` và giao diện hiện trạng thái chờ.
  - `App.jsx` thay địa chỉ không hợp lệ bằng `#/bao-cao` qua `history.replaceState`. Thông báo giống nhau cho mã chưa duyệt và mã không tồn tại.
  - Mở một vấn đề chỉ tạo một mục lịch sử, nên nút Quay lại của trình duyệt trả đúng thẻ, vị trí cuộn và tiêu điểm.
  - `src/utils/residentSearch.js` bỏ dấu cả câu tìm lẫn nội dung, dùng chung cho đọc nhanh và tra cứu chuyên sâu.
- **Consequences:** Danh mục 133 dòng vẫn tra cứu đủ tại `#/kiem-chung`. Khi Miền A duyệt thêm mã, trang đọc nhanh tự nhận mà không sửa mã nguồn.
- **Automated Verification:** `FE-U11..FE-U14`, `TC-W15..TC-W18`. Kỳ vọng lấy từ cổng biên tập trong JSON, dữ liệu giả của bài đơn vị nằm ngoài gói chạy.
