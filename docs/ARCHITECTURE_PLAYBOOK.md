# ARCHITECTURE_PLAYBOOK.md — Cẩm nang Luồng Dữ liệu Hai Miền & Pipeline Biên dịch (`theartofnoting/portal`)

> **Tài liệu Onboarding Bắt buộc tại Gate 0.** Mọi AI agent hoặc kỹ sư tham gia kho mã công khai `theartofnoting/portal` phải đọc tài liệu này ngay sau [GEMINI.md](../GEMINI.md) và [AGENTS.md](../AGENTS.md) để nắm rõ nguồn gốc dữ liệu từ Kho nguồn riêng tư (Miền A), quy trình biên dịch sang JSON công khai, bản đồ từng thành phần UI và cơ chế kích hoạt CI/Deploy.

---

## 1. Mô hình Hai Miền Làm chủ (Two-Domain Architecture)

Hệ thống tách biệt tuyệt đối giữa **kho dữ liệu nguồn & tác chiến nội bộ (Miền A)** và **kho cổng thông tin công khai (Miền B · `theartofnoting/portal`)**:

```mermaid
flowchart LR
    A1["Miền A · Sổ theo dõi gốc (133 dòng x 48 cột)"] --> C["Bộ biên dịch JSON công khai (Zero-PII, Anti-Spin, D001-D272)"]
    A2["Miền A · Tệp cấu hình nội dung & tham số"] --> C
    A3["Miền A · Kho chứng từ & cơ sở pháp lý"] --> C
    C -->|"Xuất Staging JSON"| P["Nhánh & PR ssot-sync/* (nhãn ssot-sync / SSOT_SYNC_APPROVED)"]
    P -->|"GitHub CI Gate: check:scope + Integrity + E2E"| M["Nhánh main (theartofnoting/portal)"]
    M -->|"GitHub Actions deploy.yml"| G["GitHub Pages (Web tĩnh) + Standalone HTML Offline"]
```

- **Miền A (Kho dữ liệu nguồn riêng tư — nằm hoàn toàn ngoài repo GitHub này):** Làm chủ bảng theo dõi kiểm toán gốc (`133` mã vấn đề), sổ tay pháp lý, danh mục tên tài liệu chuẩn (`D001–D272`), bộ cấu hình nội dung sống ngoài `133` mã và bộ kịch bản biên dịch/kiểm duyệt đơn kiến nghị.
- **Miền B (`github:theartofnoting/portal` — repo công khai):** Làm chủ mã nguồn React/Vite/CSS thuần (`src/`), bảng token thiết kế `D-007` (`DESIGN.md`), hệ thống kiểm toán tĩnh 7 nhóm (`scripts/audit-integrity.mjs`, `scripts/validate-data.mjs`), Cổng phạm vi (`scripts/check-scope-gate.mjs`), kiểm thử Playwright (`scripts/test-e2e-effectiveness.py`), bản đóng gói offline (`scripts/build-standalone.mjs`) và tài liệu kỹ thuật công khai.
- **Ranh giới bảo mật 1 chiều:** Miền A chỉ được phép cung cấp **9 tệp JSON đã ẩn danh 100% (`Zero-PII`)** vào `public/data/` và `public/config/` thông qua Pull Request nhánh `ssot-sync/*`. Ngược lại, **tuyệt đối không** đưa tài liệu nội bộ, liên kết/ID kho lưu trữ riêng tư hay tệp nguồn `.docx`/`.xlsx`/`.ipynb`/`.sqlite`/`.csv` vào `theartofnoting/portal`.

---

## 2. Bản đồ Dữ liệu Đầy đủ (Component / Tuyến ↔ Tệp JSON ↔ Nguồn Biên dịch)

Mọi chữ số, danh sách, cấu hình, mẫu văn bản và mốc sự kiện trên giao diện đều phải đọc từ `public/` — không giữ dữ liệu nghiệp vụ tĩnh trong `src/`:

| Khu vực UI / Hash Route | Component chính (`src/`) | Tệp JSON tiêu thụ (`public/`) | Trường khóa đọc từ JSON | Vai trò dữ liệu từ Miền A |
| :--- | :--- | :--- | :--- | :--- |
| **Toàn cục (Shell, Header, Footer, Title, Ngưỡng)** | `App.jsx` | `config/site-config.json` | `siteName`, `asOf`, `scope`, `households`, `towers`, `totalAreaSqm`, `votingBaseSqm`, `proxyCapPerRep`, `bylawProxyClause` | Thông số nhận diện khu dân cư, niên hạn và định mức nội quy/pháp lý |
| **`#/tong-quan` (Hero, Máy tính hộ, Thư mục 05 Quyền lợi, 04 Tầng số liệu, 03 Stakeholder)** | `App.jsx` · `TopicCardFace.jsx` | `data/overview-metrics.json` · `data/issue-groups.json` · `data/resident-actions.json` · `data/timeline.json` | `hero`, `calculator` (`commonFundTotalM`, `presets`, `feeRates`, `defaultAreaM2`, `defaultFeeRate`), `exposureTiers`, `stakeholderTiers`, `avgPerUnit`, `notice`, `groups[]`, `items[]` | Số liệu tổng hợp đã kiểm đối chiếu, công thức tỷ trọng quỹ theo m² và danh mục `130+3` mã |
| **`#/bao-cao(/R1..R5)` (Chồng thẻ 5 trang, Lightbox Story, Báo cáo 2 cột, Ảnh Zalo 4:5)** | `ReportsHub.jsx` · `TopicCardFace.jsx` · `CardStackLightbox.jsx` · `reportDeckBuilder.js` · `zaloCardCanvas.js` | `data/issue-groups.json` · `data/overview-metrics.json` · `config/site-config.json` | `categories`, `groups[]` (`accent`, `coverFactsVi/En`, `zaloCard`, `whyCareVi/En`), `items[]`, `siteName`, `scope`, `asOf` | Biên tập tóm tắt 5 quyền lợi (`R1..R5`), 02 nhóm phân loại và thẻ đồ họa Zalo |
| **`#/lo-trinh` (Thanh tiến trình, Sơ đồ Serpentine, Thẻ theo dõi 06 kênh đơn)** | `RoadmapTab.jsx` | `data/timeline.json` · `data/accountability.json` · `config/site-config.json` | `horizon`, `legend`, `goal`, `requiredTokens[]`, `stages[]` (`S1..S8`, gồm `isHere`; **0 mảng nhân đôi `milestones`**), `petitions[]` (`role1`, `role2`, `role3`, `pendingApproval`) | Chuỗi mốc pháp lý xác thực (`QĐ 369`, `QĐ 210`, `15/05/2025`, `CV 474`, `22/11/2026`) & phân công `06` kênh đơn |
| **`#/hanh-dong` (05 Việc làm ngay, Peak-End, 05 Modal, Bản in A4, 08 FAQ)** | `App.jsx` · `ActionModal.jsx` · `PrintableConsentSheet.jsx` | `data/resident-actions.json` · `data/overview-metrics.json` · `config/site-config.json` | `actions[]`, `modals` (`zaloTemplate`, `voteText`, `consentSheet`, `receiptGuide`, `hnnccSim`), `faqs[]` | Nội dung hướng dẫn hành động tập thể Zero-PII, mẫu phiếu đồng thuận A4 & FAQ |
| **`#/kiem-chung` (08 Chip lọc, Kho tra cứu 133 dòng, CSV Client-side, SHA-256)** | `VerificationHub.jsx` | `data/issue-groups.json` · `data/accountability.json` · `data/documents.json` · `config/site-config.json` | `rowTotal`, `rootTotal`, `childTotal`, `groups[]`, `items[]`, `petitions[]`, `internalOnlyCodes`, `documents[].sha256`, `siteName` | Bộ dữ liệu kiểm chứng 4 phần từng mã, quy tắc tách `20` mã Nội bộ HNNCC (`CR-101`) & mã băm PDF |
| **Dự phòng Quỹ cộng đồng (Mặc định tắt)** | `App.jsx` (`build-standalone.mjs`) | `config/community-fund.json` · `data/community-fund.json` | `enabled: false` (khóa an toàn cho tới khi cộng đồng thông qua) | Cờ bật/tắt tính năng công khai tài chính cộng đồng sau khi có nghị quyết |

---

## 3. Quy tắc Chống Viết Cứng (`D-010`, `D-011` & `D-012`) & Thư viện Quy tắc Chung

1. **Zero-Hardcode 100% ở tầng `src/` (`D-010` & `D-011`):**
   - Mọi thành phần React và module Canvas (`App.jsx`, `ReportsHub.jsx`, `TopicCardFace.jsx`, `CardStackLightbox.jsx`, `RoadmapTab.jsx`, `ActionModal.jsx`, `PrintableConsentSheet.jsx`, `VerificationHub.jsx`, `zaloCardCanvas.js`) **chỉ chứa khung trình bày và logic thuần**.
   - **Cấm** đặt giá trị mặc định nghiệp vụ cứng (ví dụ tên khu căn hộ, niên hạn, số căn `750`, số tháp `5`, tổng m² `95422`, diện tích mặc định `101.5`, đơn giá `22000`, `133` dòng, `06` kênh, `08` FAQ, `BT01`/`NH04`/`D013`/`Tháp 4`, hay tiền tố tên tệp PNG/CSV). Mọi giá trị động đều được tính từ dữ liệu JSON nạp song song qua `Promise.all` (hoặc `window.__PORTAL_BUNDLE__` ở bản standalone).
   - Ảnh Zalo PNG (`src/utils/zaloCardCanvas.js`) đọc đồng bộ `siteName`, `scope`, `asOf` và dùng bảng màu chuẩn **`D-007` Architectural Platinum (`#E5E5E5`) & Heritage Emerald (`#244C38`)**.
2. **Hợp nhất Dòng thời gian & Thư viện Quy tắc Kiểm toán `scripts/policy-rules.mjs` (`ADR-012` & `D-012`):**
   - `public/data/timeline.json` sử dụng **duy nhất mảng `stages[]`** cùng danh sách mốc bắt buộc `requiredTokens[]` (cấm nhân đôi mảng `milestones[]` hay khóa cứng số lượng `=== 6` / `=== 8` trong validator).
   - Toàn bộ danh sách từ cấm (`FORBIDDEN_PHRASES` — đồng bộ `66` cụm từ cấm/Anti-Spin/SSR/PII kèm `SCAN_EXEMPTIONS`), mẫu số tài khoản ngân hàng (`BANK_ACCOUNT_PATTERNS`), quy tắc ngữ cảnh từ nhạy cảm (`PHONG_TOA_RE`), danh sách CDN cấm (`FORBIDDEN_CDNS`) và danh mục tệp quản trị bắt buộc (`MANDATORY_GOVERNANCE_FILES`) được quản lý tại một nơi duy nhất là `scripts/policy-rules.mjs` (chỉ chạy ở tầng CI/build, tuyệt đối không bundle PII vào `public/` hay `dist/`) và được import bởi cả `scripts/validate-data.mjs` lẫn `scripts/audit-integrity.mjs`.

---

## 4. Quy trình Cập nhật Nguồn & Kích hoạt Pipeline Lên Frontend

Khi chủ sở hữu cập nhật số liệu trên nguồn gốc ở **Miền A**, luồng biên dịch và phát hành diễn ra theo đúng trình tự sau:

1. **Biên dịch tự động ở Miền A:** Chạy kịch bản biên dịch phía kho nguồn ở chế độ Staging (`--portal-out <staging_dir>`) để tái tạo đủ các tệp JSON vào thư mục tạm, kiểm tra Zero-PII, `0` dấu cắt chuỗi `…`, đầy đủ mốc pháp lý và đồng bộ `asOf`.
2. **Mở Pull Request `ssot-sync/*` sang `theartofnoting/portal` (`ADR-006`):**
   - Tạo nhánh dạng `ssot-sync/<mo-ta>`, sao chép các tệp JSON đã kiểm định vào `public/data/` hoặc `public/config/`.
   - **Vì sao có cổng PR thay vì tự đẩy thẳng lên `main`?** Để ngăn chặn lỗi định dạng, lộ thông tin cá nhân hoặc thay đổi nhầm cấu trúc phá vỡ giao diện công khai. Cổng [`scripts/check-scope-gate.mjs`](../scripts/check-scope-gate.mjs) yêu cầu PR có nhãn `ssot-sync`, tích `[x] SSOT_SYNC_APPROVED` trong mô tả PR hoặc trailer `SSOT-Sync-Approved: true` trong commit.
3. **CI Gate kiểm chứng tự động (`.github/workflows/ci.yml`):**
   - Chạy tuần tự: `npm ci` → `npm run check:scope` → `npm run validate` → `npm run audit:integrity` → `npm run build` → `npm run validate:dist` → `node scripts/build-standalone.mjs` → `node scripts/audit-integrity.mjs --dist --standalone` → Playwright Chromium E2E (`TC-W01..TC-W14` & `TC-G01..TC-G06`).
4. **Xuất bản lên Web & Standalone (`.github/workflows/deploy.yml`):**
   - Sau khi chủ sở hữu phê duyệt (`CODEOWNERS`) và hợp nhất PR vào `main`, GitHub Actions tự động build lại, chạy lại toàn bộ kiểm định và triển khai lên **GitHub Pages**, đồng thời lưu bản offline `dist/thevista-portal-standalone.html` trong CI artifacts.

---

## 5. Trình tự Đọc Bắt buộc cho Mọi Agent Mới (Gate 0)

Trước khi đọc hoặc sửa bất kỳ dòng mã nào trong `theartofnoting/portal`, agent mới phải đọc theo đúng thứ tự:

1. [GEMINI.md](../GEMINI.md) — Ràng buộc cứng, ranh giới 2 miền & checklist bàn giao.
2. [AGENTS.md](../AGENTS.md) — Khóa quyết định hiện hành (`D-001`..`D-011`) & quy trình Gate 0.
3. **`docs/ARCHITECTURE_PLAYBOOK.md`** *(tài liệu này)* — Hiểu luồng dữ liệu hai miền, bản đồ JSON & pipeline CI/Deploy.
4. [DECISIONS.md](../DECISIONS.md) — Nhật ký mọi quyết định đã chốt, thay thế hoặc từ chối.
5. [DESIGN.md](../DESIGN.md) & [LEARN.md](../LEARN.md) — Bảng màu `D-007` Platinum/Emerald, Obsidian/Gold Dark, đổ bóng 4–7 lớp, 9 Luật UX & các bài học tránh tái phạm.
6. [ARCHITECTURE.md](../ARCHITECTURE.md), [skills/web_portal.md](../skills/web_portal.md) & [QA_PROCESS.md](../QA_PROCESS.md) — Chi tiết kỹ thuật, hợp đồng kiểm thử và đủ 07 Cổng QA (`Gate 0 → Gate 6`).
