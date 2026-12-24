# ARCHITECTURE.md — Cổng Thông tin Giám sát Cư dân The Vista An Phú

> **Nguyên tắc cốt lõi:** Tối giản đủ dùng (Anti-Over-Engineering), một nguồn sự thật duy nhất (SSOT), an toàn bảo mật ngay từ thiết kế (**Zero-Backend / Zero-PII** ở Giai đoạn 1), đặt trải nghiệm đọc mạch lạc của từng nhóm stakeholder làm trục thiết kế và bắt buộc vượt qua **07 Cổng Kiểm thử & Trực quan ([QA_PROCESS.md](./QA_PROCESS.md))** trước khi xuất bản.

---

## 1. Kiến trúc Luồng Dữ liệu Một chiều & Phân tuyến 5 Hash Routes

```text
[Google Sheet audit_issues_master (133 dòng × 48 cột)]
            │
            ▼
[audit_issues_master.csv] ──► [File 2 · Hồ sơ chi tiết] ──► [File 1 · Báo cáo Giám sát của Cư dân]
                                                                       │
                                              (Kiểm duyệt Zero-PII & Anti-Spin)
                                                                       ▼
                                                        [public/data/*.json (06 tệp chính + 01 cờ quỹ)]
                                                      + [public/config/site-config.json]
                                                                       │
                                                                       ▼
                                               [Static SPA (Vite + React 18 + Pure CSS)]
                                                   ├─ #/tong-quan         : Vấn đề đã duyệt · Ô tìm không dấu · Máy tính hộ · 5 chủ đề · Số liệu tổng hợp
                                                   ├─ #/bao-cao(/R1..R5)  : Danh sách vấn đề đã duyệt · /<MÃ> đọc nhanh · Báo cáo R1..R5 2 cột + Lightbox
                                                   ├─ #/lo-trinh          : Diễn biến kiến nghị Serpentine 8 mốc + Thẻ theo dõi 06 Đơn
                                                   ├─ #/hanh-dong         : 05 Việc làm ngay + Phiếu A4 tách riêng + 08 FAQ
                                                   └─ #/kiem-chung        : 08 Chip lọc kênh · Bảng 133 dòng Hồ sơ 4 phần · SHA-256
```

- **Vì sao KHÔNG dựng Backend / Cơ sở dữ liệu ở Giai đoạn 1?**
  - Toàn bộ báo cáo giám sát là dữ liệu **chỉ đọc (read-only)** phục vụ 750 hộ cư dân, kiểm toán viên, luật sư và 06 cơ quan chức năng.
  - Kiến trúc **100% Static SPA + JSON** loại bỏ bề mặt tấn công máy chủ (SQLi, SSRF, chiếm quyền quản trị, lộ khóa API), chịu tải hàng chục nghìn lượt truy cập đồng thời với chi phí **`0 đ`** trên GitHub Pages / Cloudflare Pages, đồng thời hỗ trợ đóng gói offline `window.__PORTAL_BUNDLE__` thành 1 tệp HTML duy nhất qua `scripts/build-standalone.mjs`.
  - Mọi cấu hình định mức (`households: 750`, `votingBaseSqm: 95422`, `proxyCapPerRep: 3`, `bylawProxyClause`) được nạp động từ `public/config/site-config.json`.

### 1.1. Bảng Ánh xạ Component React ↔ Tệp JSON Công khai (Nguyên tắc Anti-Hardcode `D-010`)

Mọi số liệu sống, mốc thời gian, cấu hình máy tính hộ, nội dung tóm tắt, mẫu văn bản và điều khoản in ấn đều nạp 100% từ `public/data/*.json` & `public/config/*.json` (do luồng xuất SSOT bên kho nguồn tạo ra). Tầng React chỉ giữ khung giao diện, không viết cứng số liệu nghiệp vụ:

| Component / Module (`src/`) | Nguồn JSON công khai (`public/`) | Các trường dữ liệu nạp động |
| :--- | :--- | :--- |
| `App.jsx` *(Shell 5 tuyến, `#/tong-quan`, `#/hanh-dong`)* | `data/overview-metrics.json` · `data/timeline.json` · `data/issue-groups.json` · `data/resident-actions.json` · `config/site-config.json` | `hero`, `calculator` (`commonFundTotalM`, `presets`, `feeRates`), `stakeholderTiers`, `exposureTiers`, `avgPerUnit`, `faqs`, `actions`, `stages.length` |
| `ReportsHub.jsx` · `TopicCardFace.jsx` · `reportDeckBuilder.js` | `data/issue-groups.json` · `data/overview-metrics.json` | `categories` (`finance_gov`, `democracy_safety`), `groups[]` (`accent`, `coverFactsVi/En`, `zaloCard`, so sánh 2 cột), `items[]` (`133` dòng) |
| `RoadmapTab.jsx` *(`#/lo-trinh`)* | `data/timeline.json` · `data/accountability.json` · `config/site-config.json` | `horizon`, `legend`, `goal`, `stages[]` (`S1..S8` — gồm `S4` mốc `15/05/2025` & `CV 474` `09/06/2025`), `petitions[]` (`6` kênh) |
| `ActionModal.jsx` · `PrintableConsentSheet.jsx` | `data/resident-actions.json` · `config/site-config.json` · `data/overview-metrics.json` | `modals.zaloTemplate`, `modals.voteText`, `modals.consentSheet` (`clausesVi/En`, `guardrail`, `signRowsCount`), `modals.receiptGuide`, `modals.hnnccSim` |
| `VerificationHub.jsx` *(`#/kiem-chung`)* | `data/issue-groups.json` · `data/accountability.json` · `data/documents.json` | `items[]` (`133` mã), `petitions[]`, `internalOnlyCodes` (`20` mã), `documents[]` (`4` PDF + `sha256` Web Crypto) |
| `zaloCardCanvas.js` · `build-standalone.mjs` | Toàn bộ 08 tệp JSON (`public/data/*` + `public/config/*`) | Sinh ảnh Zalo `1080×1350` cục bộ và đóng gói `window.__PORTAL_BUNDLE__` |

---

## 2. Kiến trúc Trình bày Ngăn nắp & Bản đồ Stakeholder

Thiết kế phân tầng thông tin theo mức độ tiếp nhận (**Lướt nhanh 30 giây → Chồng thẻ 5 trang → Báo cáo 2 cột → Kho tra cứu 133 dòng**):

| Nhóm Stakeholder | Nhu cầu cốt lõi (Job-to-be-Done) | Lớp UI & Cơ chế kiến trúc phục vụ |
| :--- | :--- | :--- |
| **1. Cư dân đọc nhanh qua Zalo trên di động** | Hiểu bản chất vấn đề trong **30–60 giây**, quy đổi tác động tài chính vào chính căn hộ mình và biết việc làm ngay. | **Trục Editorial 01–04** gọn sạch, **Bộ chuyển 3 Tầng**, **Máy tính quy đổi theo m² & đơn giá** (`21.500` / `22.000 đ/m²`), **05 Chồng thẻ tóm tắt (`TopicStackGrid` + `CardStackLightbox`)**, **Menu di động không cắt chữ** và **Thẻ ảnh Zalo PNG 4:5** chạy cục bộ Canvas. |
| **2. Cư dân thận trọng / Ngại rủi ro pháp lý** | Biết rõ ký đồng thuận có phải tố cáo cá nhân không, có bị lộ CCCD/SĐT không, và chứng từ nói gì so với giải trình. | **Báo cáo đầy đủ `#/bao-cao/:rightId`** với so sánh 2 cột đặt cạnh nhau, **08 FAQ** render rich-text chuẩn xác, **Khung Guardrails pháp lý/bảo mật**, **Phiếu đồng thuận A4 tách riêng** (`PrintableConsentSheet`) và **Zero-PII** tuyệt đối. |
| **3. Chủ hộ cho thuê, Cư dân Tháp 4 & Khách thuê** | Biết tư cách tham gia khi đang cho thuê, khuyết đại diện Tháp 4, tiến trình hiện tại ở đâu và tránh vô hiệu phiếu ủy quyền. | **Diễn biến kiến nghị Serpentine 8 mốc** (ghim *"Chúng ta đang ở đây"* phía trên mốc `S6 · 12/2026`), **FAQ7**, và **Việc 5 (`ActionModal`)** khóa 4 trạng thái + kiểm tra trần `≤ 03` từ `site-config.json` + kiểm đếm 2 mẫu số (`/750 căn` & `/95.422 m²`). |
| **4. Cư dân lớn tuổi / Người chuộng văn bản giấy** | In tóm tắt hoặc Phiếu đồng thuận khổ A4 sạch để đọc, thảo luận tại sảnh tháp và ký trực tiếp. | **Chế độ In kép (`@media print` A4):** Tự động ép bảng màu sáng `#FFFFFF` / chữ đen kể cả khi người dùng đang bật Dark Mode; nút trong *Việc 2* kích hoạt `data-print-mode="consent"` chỉ xuất riêng **Phiếu đồng thuận A4 kèm bảng ký 10 hộ Zero-PII**. |
| **5. Kiểm toán viên & Luật sư** | Đối chiếu trọn bộ `130 mã gốc + 3 mã con`, xem đủ 4 phần chứng cứ, trích xuất CSV và kiểm chứng tính toàn vẹn tệp PDF. | **Tab `#/kiem-chung` (`VerificationHub`)** mở sẵn không bọc `<details>`, **Thanh chip lọc 06 Đơn + Nội bộ**, **Hồ sơ 4 phần inline** từng dòng, **Cross-ref `[HN09]`** nhảy trực tiếp, **Xuất CSV 14 cột**, **Danh mục 04 PDF** & **SHA-256 Drag-and-Drop** Web Crypto. |
| **6. 06 Cơ quan chức năng đúng thẩm quyền** | Nắm rõ vấn đề, kiến nghị, thời hạn và lọc ngay mã thuộc thẩm quyền đơn vị mình theo đúng vai trò (*Chính / Phụ lục / Phối hợp*). | **Thẻ theo dõi 06 Đơn** tại `#/lo-trinh` liên kết sâu vào `#/kiem-chung` + **Thanh chip Kênh đơn** + **Thanh lọc Vai trò 1/2/3** + **20 mã Nội bộ (CR-101)** + **Documentary Fidelity Notice** khi xem bản `EN`. |

---

## 3. Cấu trúc Thư mục Tối giản

```text
portal/
├── AGENTS.md                       # Quy tắc luôn bật: Khóa quyết định đã chốt, DECISIONS.md, giao tiếp & Gate 0
├── DECISIONS.md                    # Nhật ký Quyết định Chính thức (D-001..D-026 & quy trình log 3 bước)
├── DESIGN.md                       # Design SSOT: Architectural Platinum #E5E5E5 & Heritage Emerald, Obsidian/Gold, Đổ bóng 4–7 lớp & 9 Luật UX
├── LEARN.md                        # Nhật ký bài học L-001..L-009 & cơ chế phòng ngừa tái diễn
├── QA_PROCESS.md                   # Quy trình phát hành & kiểm thử tự động 7 cổng (Gate 0 -> Visual Sign-off)
├── ARCHITECTURE.md                 # Tài liệu kiến trúc tổng thể, Stakeholder Matrix, ADRs & UI/UX Log
├── README.md                       # Hướng dẫn chạy cục bộ, Audit, Scope Gate, E2E & CI
├── GEMINI.md                       # Router tầng 0 cho repo web (anti-lost-in-the-middle, khóa dòng 1)
├── version-lock.json               # Bảng khóa phiên bản + SHA-256 cho 5 tệp chuẩn (GEMINI, AGENTS, web_portal, DECISIONS, PLAYBOOK)
├── skills/
│   └── web_portal.md               # Chuẩn kỹ thuật cổng web công khai (đã làm sạch mọi tham chiếu nội bộ)
├── .agents/skills/thevista-portal/
│   └── SKILL.md                    # Skill chuyên biệt vận hành cổng thông tin theo Gate 0 -> Gate 6
├── docs/
│   ├── ADR.md                      # Nhật ký Quyết định Kiến trúc đầy đủ (ADR-001..ADR-014)
│   └── SAFEGUARDS.md               # Ma trận bảo vệ đa tầng, chống rò rỉ, Scope Gate & Rollback
├── index.html                      # CSP khép kín production, no-referrer, SEO meta, ./favicon.svg
├── vite.config.js                  # base: './', sourcemap: false, plugin dev-csp-relax (chỉ serve)
├── scripts/
│   ├── validate-data.mjs           # Bộ cổng QA tự động (Gate 0-4: Governance+version-lock 5 tệp, Security/0-CDN, Schema, 130/130+Zero-PII, --dist)
│   ├── audit-integrity.mjs         # Kiểm toán toàn vẹn 7 nhóm (SSOT sync, graph, leak, version-lock, --dist, --standalone)
│   ├── check-scope-gate.mjs        # Cổng chống vượt quyền sửa public/data/ & public/config/ trên PR/local
│   ├── build-standalone.mjs        # Đóng gói tệp HTML đơn chạy offline đủ 133/133 mã (npm run build:standalone)
│   └── test-e2e-effectiveness.py   # Kiểm thử E2E Chromium + Playwright (TC-W01..TC-W14, TC-G01..TC-G06, Desktop/Mobile/file://)
├── .github/
│   ├── CODEOWNERS                  # Bắt buộc chủ sở hữu duyệt thay đổi tại SSOT, governance, scripts & CI
│   └── workflows/
│       ├── ci.yml                  # CI Gate trên PR: scope-gate → validate → audit → build → standalone → E2E
│       └── deploy.yml              # CI/CD trên main: toàn bộ cổng kiểm toán + E2E → GitHub Pages
├── public/
│   ├── favicon.svg                 # Biểu tượng nội bộ Heritage Emerald #244C38 (tránh 404 /favicon.ico, 0 CDN)
│   ├── config/
│   │   ├── site-config.json        # Cấu hình động (750 căn, 95.422 m², trần 03 ủy quyền, D013 Đ6.4c)
│   │   └── community-fund.json     # Cờ bật/tắt quỹ cộng đồng (mặc định enabled: false)
│   └── data/
│       ├── overview-metrics.json   # 04 lớp tiền phơi nhiễm, quy đổi bình quân 1/750, 08 FAQ
│       ├── timeline.json           # legend (3), stages (8 bước S-curve), goal, requiredTokens (0 milestones)
│       ├── issue-groups.json       # 05 Nhóm quyền lợi + đủ 130 mã gốc + 3 mã con (ẩn danh)
│       ├── accountability.json     # Số liệu động Don_01..Don_06 + tracker problem/ask/deadline/status + 20 mã Nội bộ
│       ├── resident-actions.json   # 05 Actionable Items + cấu hình công cụ Việc 5
│       ├── community-fund.json     # Cờ dữ liệu quỹ cộng đồng tùy chọn (default enabled: false)
│       └── documents.json          # Danh mục 04 PDF tóm tắt kèm mã SHA-256 kiểm chứng
└── src/
    ├── main.jsx                    # Điểm vào React 18 & nạp @fontsource/lora + @fontsource/be-vietnam-pro cục bộ
    ├── index.css                   # Hệ thống thiết kế Architectural Platinum #E5E5E5 Light + Dark Obsidian/Gold + Đổ bóng 4–7 lớp + Gradients + In A4
    ├── App.jsx                     # 5 Hash Routes, Wordmark Lora, Bottom Bar di động, Tổng quan 09 Luật UX & Điều phối Lightbox/In A4
    ├── components/
    │   ├── ReportsHub.jsx          # Tab #/bao-cao(/R1..R5): 02 Danh mục chồng thẻ & Báo cáo phân tích đầy đủ
    │   ├── TopicCardFace.jsx       # Mặt thẻ 4:5 cân đối (Sứ gradient ở Light / Obsidian Gold ở Dark) & 5 trang Lightbox
    │   ├── CardStackLightbox.jsx   # Modal lật thẻ xem nhanh kèm thanh tiến độ 5 đoạn kiểu story
    │   ├── RoadmapTab.jsx          # Tab #/lo-trinh: Thanh tiến trình 75% (Goal-Gradient) + SerpentineTimeline + 06 Đơn
    │   ├── ActionModal.jsx         # 05 công cụ tương tác (Zalo, A4 Consent, Vote, Redact, Việc 5)
    │   ├── PrintableConsentSheet.jsx # Mẫu in Phiếu đồng thuận A4 tách riêng (Zero-PII)
    │   └── VerificationHub.jsx     # Tab #/kiem-chung: 8 Chip lọc kênh gọn (Hick's Law), bảng 133 dòng, CSV 14 cột, SHA-256
    └── utils/
        ├── reportDeckBuilder.js    # Chuyển đổi SSOT issue-groups.json thành 02 danh mục & bộ thẻ 5 trang cho R1..R5
        ├── renderRichText.jsx      # Bộ dựng rich-text thuần React (0 injection HTML, auto-link mã trần như HN09)
        ├── sha256.js               # Tính SHA-256 hoàn toàn trên trình duyệt (Web Crypto API)
        └── zaloCardCanvas.js       # Xuất ảnh thẻ tóm tắt 4:5 (1080×1350 PNG) co chữ & chống đè dòng
```

---

## 4. Quyết định Kiến trúc (ADRs) & Phạm vi Loại trừ (Non-Goals)

> Chi tiết bối cảnh, phương án, hệ quả và cơ chế kiểm chứng của từng quyết định được ghi nhận đầy đủ tại [docs/ADR.md](./docs/ADR.md) và [DECISIONS.md](./DECISIONS.md).

- **ADR-001 — Static SPA + JSON một chiều + Gói Offline Độc lập (`build-standalone.mjs`):** Giữ Stage 1 không máy chủ để đạt chi phí `0 đ`, miễn nhiễm lỗi server và cho phép cư dân/kiểm toán viên mở trọn `133/133` mã ngay cả khi ngoại tuyến (`connect-src 'none'`).
- **ADR-002 — Bộ dựng Rich-Text thuần React (`renderRichText.jsx`) thay vì HTML injection:** JSON nguồn chỉ chứa **văn bản thuần** kèm nhấn mạnh (`**...**`, `*(...)*`, `- `) và mã vấn đề trần (`validate-data.mjs` chặn liên kết `[...](#...)` trong JSON); `RichInline` tự động nhận diện mã trần (như `HN09`) để tạo nút nhảy tới Explorer với `0 dangerouslySetInnerHTML`.
- **ADR-003 — Tách CSP Dev và Production tại `vite.config.js` (`devCspRelaxPlugin`):** `index.html` khóa cứng `script-src 'self'; connect-src 'self'`; plugin `apply: 'serve'` chỉ nới cho HMR khi chạy `npm run dev`, và **Gate 4 (`--dist`)** xác minh `dist/index.html` sạch cấu hình dev.
- **ADR-004 — Nối cấu hình thực tế `site-config.json` & chế độ in kép A4:** Mọi hằng số (`750`, `95.422 m²`, trần `3`, `D013 Điều 6.4(c)`) đọc từ `site-config.json`; `@media print` ép bảng màu sáng bất kể người dùng đang chọn Dark/Light Mode; nút in trong *Việc 2* kích hoạt `PrintableConsentSheet` khổ A4.
- **ADR-005 — Giữ văn bản đối chiếu gốc tiếng Việt trong Explorer 133 dòng khi chuyển `EN`:** Khung UI, Lộ trình, 5 Quyền lợi, 5 Việc và FAQ đều song ngữ `VI/EN`; riêng 133 bản ghi chi tiết giữ nguyên tiếng Việt gốc kèm ghi chú *Documentary Fidelity Notice* để bảo toàn thuật ngữ pháp lý.
- **ADR-006 — Không sửa tay dữ liệu SSOT (`public/data/*.json`) từ tầng Frontend (`D-009`):** Bộ thẻ 5 trang (`reportDeckBuilder.js`) và toàn bộ giao diện đọc động 100% từ SSOT JSON hiện hữu; `scripts/audit-integrity.mjs` khóa cứng `truncationBaselines = 0/0/0/0/0/0` và bắt buộc `QT01` giữ mã số doanh nghiệp công khai `0317883957`.
- **ADR-007 — Bộ font tự chủ kép chuyên tiếng Việt (`@fontsource/lora` + `@fontsource/be-vietnam-pro`):** Thay thế hoàn toàn `Georgia` / `Times New Roman` trong CSS, Canvas và `favicon.svg`. Nhập trực tiếp `.woff2` cục bộ (`0` CDN, `font-src 'self'`).
- **ADR-008 — Script kiểm toán toàn vẹn đa tầng (`scripts/audit-integrity.mjs`) & Lộ trình Serpentine theo hàng CSS Grid:** Đối soát đồng bộ `asOf`/config, đồ thị tham chiếu chéo, `CR-101`, hygiene, SHA-256 `public/` ↔ `dist/` và gói standalone; đồng thời đặt đường nối Serpentine trong rãnh `40px` phía trên chữ với U-turn ngoài lề `36px` (triệt tiêu đường kẻ đè chữ).
- **ADR-009 — Phân tầng Phản ánh theo Chồng thẻ (`ReportsHub` + `CardStackLightbox`) & Cổng CI đa bước (`ci.yml` + `deploy.yml`):** Chặn PR/deploy nếu chưa qua QA Gates, Integrity Audit, Standalone Build và Playwright E2E; nâng cấp trải nghiệm đọc nhanh 15 giây với chồng thẻ 4:5 trước khi vào báo cáo 2 cột.
- **ADR-010 — Thẩm mỹ *Architectural Platinum `#E5E5E5` & Heritage Emerald (Light Mặc định)*, *Obsidian & Gold (Dark Tùy chọn)*, Gradients, Bóng 4–7 lớp & 09 Luật UI/UX ([DESIGN.md](./DESIGN.md), [DECISIONS.md](./DECISIONS.md)):** Nền đá kiến trúc `#E5E5E5` + thẻ sứ nổi gradient `#FFFFFF → #F0F1EF` + Emerald-Pine `#244C38` + Đồng thau `#8E743D` cùng wordmark thuần `Lora 500`, bóng 4–7 lớp nhỏ mịn và đủ 09 Luật UX (`Jakob`, `Hick`, `Fitts >= 44px`, `Von Restorff`, `Doherty`, `Miller`, `Goal-Gradient`, `Aesthetic`, `Peak-End`).
- **ADR-011 — Miền làm chủ 1 chiều, Chống rò rỉ Public Repo, Version-Lock & PR Scope Gate:** Tách ranh giới GitHub public (`GEMINI.md`, `skills/web_portal.md`, `version-lock.json`), quét chặn tài liệu/ID nội bộ (`Group 7`) và khóa sửa `public/data/` + `public/config/` qua `check-scope-gate.mjs` + `CODEOWNERS`.

---

## 5. Nhật ký Nâng cấp Kiến trúc & UI/UX

| Hạng mục | Hiện trạng trước đây | Nâng cấp đã triển khai & Kiểm chứng |
| :--- | :--- | :--- |
| **1. Tổng quan & Thẩm mỹ (`#/tong-quan`)** | Nền trắng phẳng, hộp lồng hộp, nút thô 1 màu, logo `VA` vuông, Máy tính căn hộ bị chôn dưới sâu. | Thiết kế lại theo **Architectural Platinum `#E5E5E5` & Heritage Emerald** ([DESIGN.md](./DESIGN.md)): nền kiến trúc gradient, **Wordmark `Lora 500`** thuần túy, **Máy tính hộ sứ nổi** ngay dưới Hero, **Lưới 5 thẻ `01`–`05`** và khối `index-list` bóng đa tầng 5–7 lớp. |
| **2. Báo cáo phản ánh (`#/bao-cao`)** | Mặt thẻ 4:5 hở khoảng trống giữa và chấm tròn đen góc phải. | Thẻ sứ gradient `#FFFFFF → #EEEFED` + hộp số liệu `#ECEEEA → #E3E6E2`, thẻ `5 trang`, Lightbox bổ sung **thanh story 5 đoạn**, và giới hạn 15 dòng đầu ở Báo cáo chi tiết. |
| **3. Sửa lỗi đồ họa & Tiến độ Lộ trình (`#/lo-trinh`)** | Thiếu thước đo tiến độ tổng tới HNNCC; SVG cũ từng đè chữ. | Giữ **Serpentine CSS từng hàng** (`TC-G03` đạt chuẩn) + **Thanh tiến độ 75% gradient Emerald→Brass (Goal-Gradient)** ngay đầu lộ trình. |
| **4. 05 Việc làm ngay & Di động `390px` (`#/hanh-dong`)** | Cả 5 nút đều đặc màu gắt; ô tích `26px` dưới chuẩn Fitts; di động thiếu thanh chạm ngón cái. | Khối danh sách sứ nổi (`Von Restorff`: chỉ `A2` dùng `.btn-primary`; `Fitts`: `.check-box-hit >= 44×44px` + `.mobile-bottom-bar`; `Peak-End`: thẻ ghi nhận hoàn tất `5/5`). |
| **5. Kho tra cứu 133 mã (`#/kiem-chung`)** | Dropdown kênh đơn bị lặp với 8 chip phía trên; thiếu thẻ xác nhận tin cậy sau SHA-256. | Loại bỏ dropdown trùng (Hick's Law), gom lọc phụ vào nút mở rộng, auto-link mã trần và bổ sung thẻ xác nhận toàn vẹn SHA-256 nổi bật. |
| **6. Khóa Quyết định & Quy trình Nhật ký** | Thiếu sổ quyết định `D-XXX` riêng biệt tại Gate 0. | Ban hành **[DECISIONS.md](./DECISIONS.md)** (`D-001`..`D-008`), cập nhật **[DESIGN.md](./DESIGN.md)**, **[AGENTS.md](./AGENTS.md)**, **[LEARN.md](./LEARN.md)** (`L-007`), **[SKILL.md](./.agents/skills/thevista-portal/SKILL.md)** và **[QA_PROCESS.md](./QA_PROCESS.md)** (`TC-G01..TC-G06`). |

---

## 6. Bảo mật Frontend, Kiểm toán Toàn vẹn & Cổng CI/CD + Chromium E2E

> Ma trận kiểm soát bảo mật và quy trình phát hành chi tiết xem tại [docs/SAFEGUARDS.md](./docs/SAFEGUARDS.md) và [QA_PROCESS.md](./QA_PROCESS.md).

1. **Content Security Policy (CSP) khép kín (`index.html` & `dist/index.html`):**
   - `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none';`
   - **0 CDN bên thứ ba**, `referrer-policy: no-referrer`, `X-Content-Type-Options: nosniff`.
2. **Chống XSS & Xử lý cục bộ:** **0 `dangerouslySetInnerHTML`**, **0 `.innerHTML`**, **0 `eval()`**, **0 `new Function(`**, **0 `document.write(`** trong toàn bộ `src/`.
3. **Chuỗi Kiểm tra Toàn diện (`npm run test:all`) & Cổng CI GitHub Actions (`ci.yml` / `deploy.yml`):**
   - **Scope Gate (`scripts/check-scope-gate.mjs` + `.github/CODEOWNERS`):** Chặn PR chỉnh sửa `public/data/` hoặc `public/config/` khi chưa có nhãn `ssot-sync` hoặc xác nhận `[x] SSOT_SYNC_APPROVED`, đồng thời bắt buộc cập nhật `version-lock.json` khi chỉnh sửa `GEMINI.md`/`skills/*.md`.
   - **Gates 0–4 (`validate-data.mjs`):** Đủ 06 tệp quản trị (`DECISIONS.md`, `DESIGN.md`, `AGENTS.md`, `LEARN.md`, `QA_PROCESS.md`, `SKILL.md`), Security/0-CDN, Schema 6 JSON, `130` gốc + `3` con (`NH04A–C`), `0` `PB07–08`, đồng bộ 06 Đơn, `0` từ cấm/PII/rò rỉ nội bộ, và xác thực CSP production trong `dist/index.html`.
   - **Integrity Audit (`scripts/audit-integrity.mjs --dist --standalone --json`):** Kiểm toán **7 nhóm** (SSOT sync, tham chiếu chéo, `CR-101`, hygiene, `.woff2` cục bộ, SHA-256 `public/ ↔ dist/`, gói `window.__PORTAL_BUNDLE__` và chống rò rỉ Group 7).
   - **Chromium Playback (`scripts/test-e2e-effectiveness.py` — `TC-W01..TC-W14` + `TC-G01..TC-G06`):** Kiểm tra 5 tuyến hash, Serpentine geometry, máy tính hộ, Action 5, SHA-256, rich-text hygiene, hồ sơ 4 phần + `[HN09]` + role pills + 20 Nội bộ, Modal `Escape` + Zalo PNG, VI/EN, Dark/Light (`#E5E5E5` & `#244C38` + 4–7 layer shadows), Mobile `390px` + bottom bar, dual `Lora` + `Be Vietnam Pro` fonts và bản offline standalone `file://`.

---

## 7. Bản thiết kế Bảo mật Backend (Chỉ kích hoạt ở Giai đoạn 2 khi bật thật Việc 5 — Kiểm đếm HNNCC)

Hiện tại **Việc 5** trên cổng tĩnh là **mô phỏng trải nghiệm Zero-PII** để cư dân và Tổ 5 Tháp thống nhất quy trình trước ngày HNNCC. Khi triển khai thật cho kỳ họp bầu BQT mới, áp dụng kiến trúc tối giản & bảo mật sau:

1. **Nguyên tắc Zero-ID-Storage:** Chủ hộ đối chiếu `01` lần với **Tổ xác thực 5 Tháp**; hệ thống **xóa ngay ảnh đối chiếu** và chỉ lưu `{ unit_hash, tower_id, area_sqm, role_type, attendance_status, proxy_rep_hash, updated_at }`.
2. **Khóa toàn vẹn `01 Căn hộ = 01 Bản ghi duy nhất`:** Ràng buộc `UNIQUE(unit_hash)` tại tầng CSDL (PostgreSQL / Supabase với RLS); trùng `unit_hash` khóa ở trạng thái `CONFLICT_PENDING`.
3. **Kiểm soát trần ủy quyền phía máy chủ:** Transaction phía máy chủ khóa cứng `COUNT(proxy_rep_hash) < 3` (theo `site-config.json` / `D013 Điều 6.4(c)`).
4. **Ẩn danh bảng Kiểm đếm Song song:** Mỗi căn nhận mã `receipt_code` (`HMAC-SHA256(unit_id, server_secret)`); công khai tổng cộng theo **02 mẫu số** (`/750 căn` và `/95.422 m²`).
5. **Phòng vệ hạ tầng Backend:** HTTPS bắt buộc, CORS đúng origin chính thức, rate limiting, append-only audit log và hủy dữ liệu tạm sau khi chốt biên bản HNNCC.

---

## 8. Backlog Xử lý Tại Nguồn SSOT (Upstream Data Pipeline)

> **Đã hoàn tất & khóa tự động (`D-009` — `16/12/2026`):** *(1)* Toàn bộ `6` trường trong `issue-groups.json` đã về `0` dấu cắt chuỗi `…` và được khóa cứng `truncationBaselines = 0/0/0/0/0/0` trong `scripts/audit-integrity.mjs`; *(2)* `QT01.verified` đã khôi phục đúng `mã số doanh nghiệp 0317883957` qua nhánh PR `ssot-sync` kèm cổng chặn FAIL cứng nếu bị che nhầm thành `[TK đã ẩn]`.

**Hai hạng mục còn mở:**

1. **Chốt phát hành 04 PDF tóm tắt & điền `sha256` thật vào `public/data/documents.json`** để kích hoạt đối chiếu 100% qua Web Crypto.
2. **Cấu hình `community-fund.json`:** Giữ `enabled: false` cho đến khi cư dân thông qua quy chế công khai quỹ minh bạch.
