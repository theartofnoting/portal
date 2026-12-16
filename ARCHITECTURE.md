# ARCHITECTURE.md — Cổng Thông tin Giám sát Cư dân The Vista An Phú

> **Nguyên tắc cốt lõi:** Tối giản đủ dùng (Anti-Over-Engineering), một nguồn sự thật duy nhất (SSOT), an toàn bảo mật ngay từ thiết kế (**Zero-Backend / Zero-PII** ở Giai đoạn 1), đặt lợi ích thực tế của từng nhóm stakeholder làm trục thiết kế và kiểm thử tự động 4 cổng + E2E trước khi xuất bản.

---

## 1. Kiến trúc Luồng Dữ liệu Một chiều & Phân tuyến 4 Hash Routes

```text
[Google Sheet audit_issues_master (133 dòng × 48 cột)]
            │
            ▼
[audit_issues_master.csv] ──► [File 2 · Hồ sơ chi tiết] ──► [File 1 · Báo cáo Giám sát của Cư dân]
                                                                       │
                                              (Kiểm duyệt Zero-PII & Anti-Spin)
                                                                       ▼
                                                        [public/data/*.json (07 tệp)]
                                                      + [public/config/site-config.json]
                                                                       │
                                                                       ▼
                                              [Static SPA (Vite + React 18 + Pure CSS)]
                                                  ├─ #/tong-quan   : 3-Tier Switcher · 04 lớp tiền + Máy tính hộ · 05 Quyền lợi
                                                  ├─ #/lo-trinh    : Lộ trình 8 mốc Serpentine S-Curve + Thẻ theo dõi 06 Đơn
                                                  ├─ #/hanh-dong   : 05 Việc làm ngay + Phiếu A4 tách riêng + 08 FAQ
                                                  └─ #/kiem-chung  : 06 Kênh lọc động · Hồ sơ 4 phần (133 dòng) · SHA-256
```

- **Vì sao KHÔNG dựng Backend / Cơ sở dữ liệu ở Giai đoạn 1?**
  - Toàn bộ báo cáo giám sát là dữ liệu **chỉ đọc (read-only)** phục vụ 750 hộ cư dân, kiểm toán viên, luật sư và 06 cơ quan chức năng.
  - Kiến trúc **100% Static SPA + JSON** loại bỏ bề mặt tấn công máy chủ (SQLi, SSRF, chiếm quyền quản trị, lộ khóa API), chịu tải hàng chục nghìn lượt truy cập đồng thời với chi phí **`0 đ`** trên GitHub Pages / Cloudflare Pages, đồng thời hỗ trợ đóng gói offline `window.__PORTAL_BUNDLE__` thành 1 tệp HTML duy nhất qua `scripts/build-standalone.mjs`.
  - Mọi cấu hình định mức (`households: 750`, `votingBaseSqm: 95422`, `proxyCapPerRep: 3`, `bylawProxyClause`) được nạp động từ `public/config/site-config.json`.

---

## 2. Bản đồ Stakeholder & Phân tầng Thông tin (Stakeholder-First Architecture)

Thiết kế phân tách rõ nhu cầu, mức độ tin cậy và giới hạn pháp lý của từng nhóm stakeholder:

| Nhóm Stakeholder | Nhu cầu cốt lõi (Job-to-be-Done) | Điểm nghẽn / Rủi ro lớn nhất | Lớp UI & Cơ chế kiến trúc phục vụ |
| :--- | :--- | :--- | :--- |
| **1. Cư dân đọc nhanh qua Zalo trên di động** | Hiểu bản chất vấn đề trong **30–60 giây**, quy đổi tác động tài chính vào chính căn hộ mình và biết việc làm ngay. | Quá tải 130 mã pháp lý, lầm tưởng tổng tiền liên quan là "thiệt hại đã mất", không hình dung tỷ trọng theo diện tích thực tế. | **Bộ chuyển 3 Tầng đối tượng**, **Máy tính quy đổi theo m² & đơn giá** (`21.500` / `22.000 đ/m²`), **06 mốc Timeline bấm nhảy tới mã**, **05 Quyền lợi** + **Thẻ ảnh Zalo PNG 4:5** chạy cục bộ Canvas. |
| **2. Cư dân thận trọng / Ngại rủi ro pháp lý** | Biết rõ ký đồng thuận có phải tố cáo cá nhân không, có bị lộ CCCD/SĐT không, và chứng từ nói gì so với giải trình. | Ngôn từ quy kết sớm dễ bị phản tác dụng, gộp chung *Phiếu đồng thuận* với *Giấy ủy quyền*, hoặc lo ngại lộ dữ liệu cá nhân. | **So sánh 2 cột đặt cạnh nhau**, **Block 4 FAQ** render rich-text chuẩn xác, **Khung Guardrails pháp lý/bảo mật**, **Phiếu đồng thuận A4 tách riêng** (`PrintableConsentSheet`) và **Zero-PII** tuyệt đối. |
| **3. Chủ hộ cho thuê, Cư dân Tháp 4 & Khách thuê** | Biết tư cách tham gia khi đang cho thuê, khuyết đại diện Tháp 4, tiến trình hiện tại ở đâu và tránh vô hiệu phiếu ủy quyền. | Không rõ cả quá trình đã đi tới bước nào, hoặc nhiều hộ ủy quyền dồn cho 1 người vượt trần `≤ 03` chủ sở hữu (`D013 Đ6.4c`). | **Tab `#/lo-trinh` Serpentine 8 mốc** (ghim *"Chúng ta đang ở đây"* tại `S6 · 12/2026`), **FAQ7**, và **Việc 5 (`ActionModal`)** khóa 4 trạng thái + kiểm tra trần `≤ 03` từ `site-config.json` + kiểm đếm 2 mẫu số (`/750 căn` & `/95.422 m²`). |
| **4. Cư dân lớn tuổi / Người chuộng văn bản giấy** | In tóm tắt hoặc Phiếu đồng thuận khổ A4 sạch để đọc, thảo luận tại sảnh tháp và ký trực tiếp. | Bấm In trình duyệt in nhầm cả thanh điều hướng/SVG, thiếu mẫu ký sạch tách riêng Ủy quyền. | **Chế độ In kép (`@media print` A4):** Nút *In A4* in bản tóm tắt gọn sạch; nút trong *Việc 2* kích hoạt `data-print-mode="consent"` chỉ xuất riêng **Phiếu đồng thuận A4 kèm bảng ký 10 hộ Zero-PII**. |
| **5. Kiểm toán viên & Luật sư** | Đối chiếu trọn bộ `130 mã gốc + 3 mã con`, xem đủ 4 phần chứng cứ, trích xuất CSV và kiểm chứng tính toàn vẹn tệp PDF. | Thiếu cột *Đã ghi nhận*, *Căn cứ pháp lý*, *Quỹ*, *Phân tuyến đơn*; tệp PDF lan truyền dễ bị sửa nội dung. | **Tab `#/kiem-chung` (`VerificationHub`)** với **Hồ sơ 4 phần inline** từng dòng, **Cross-ref `[HN09]`** nhảy trực tiếp, **Xuất CSV 14 cột**, **Danh mục 04 PDF** & **SHA-256 Drag-and-Drop** Web Crypto. |
| **6. 06 Cơ quan chức năng đúng thẩm quyền** | Nắm rõ vấn đề, kiến nghị, thời hạn và lọc ngay mã thuộc thẩm quyền đơn vị mình theo đúng vai trò (*Chính / Phụ lục / Phối hợp*). | Nhầm lẫn thẩm quyền giữa UBND Phường, SXD, Thuế, PC03, PC07, UBND TP.HCM hoặc lẫn 20 mã Nội bộ HNNCC. | **Thẻ theo dõi 06 Đơn** tại `#/lo-trinh` liên kết sâu vào `#/kiem-chung` + **06 thẻ Kênh đơn bấm lọc trực tiếp** + **Thanh lọc Vai trò 1/2/3** + **20 mã Nội bộ (CR-101)** + **Documentary Fidelity Notice** khi xem bản `EN`. |

---

## 3. Cấu trúc Thư mục Tối giản

```text
portal/
├── ARCHITECTURE.md                 # Tài liệu kiến trúc tổng thể, Stakeholder Matrix & UI/UX Log
├── README.md                       # Hướng dẫn chạy cục bộ, Audit, Scope Gate, E2E & CI
├── GEMINI.md                       # Router tầng 0 cho repo web (anti-lost-in-the-middle, khóa dòng 1)
├── version-lock.json               # Bảng khóa phiên bản + SHA-256 cho GEMINI.md & skills/web_portal.md
├── skills/
│   └── web_portal.md               # Chuẩn kỹ thuật cổng web công khai (đã làm sạch mọi tham chiếu nội bộ)
├── docs/
│   ├── ADR.md                      # Nhật ký Quyết định Kiến trúc đầy đủ (ADR-001..ADR-011)
│   └── SAFEGUARDS.md               # Ma trận bảo vệ đa tầng, chống rò rỉ, Scope Gate & Rollback
├── index.html                      # CSP khép kín production, no-referrer, SEO meta, ./favicon.svg
├── vite.config.js                  # base: './', sourcemap: false, plugin dev-csp-relax (chỉ serve)
├── scripts/
│   ├── validate-data.mjs           # Bộ 04 cổng QA tự động (Security/0-CDN, Schema, 130/130+Zero-PII, --dist)
│   ├── audit-integrity.mjs         # Kiểm toán toàn vẹn 7 nhóm (SSOT sync, graph, leak, version-lock, --dist, --standalone)
│   ├── check-scope-gate.mjs        # Cổng chống vượt quyền sửa public/data/ & public/config/ trên PR/local
│   ├── build-standalone.mjs        # Đóng gói tệp HTML đơn chạy offline đủ 133/133 mã (npm run build:standalone)
│   └── test-e2e-effectiveness.py   # Kiểm thử E2E Chromium + Playwright (TC-W01..TC-W14, Desktop/Mobile/file://)
├── .github/
│   ├── CODEOWNERS                  # Bắt buộc chủ sở hữu duyệt thay đổi tại SSOT, governance, scripts & CI
│   └── workflows/
│       ├── ci.yml                  # CI Gate trên PR: scope-gate → validate → audit → build → standalone → E2E
│       └── deploy.yml              # CI/CD trên main: toàn bộ cổng kiểm toán + E2E (TC-W01..14) → GitHub Pages
├── public/
│   ├── favicon.svg                 # Biểu tượng nội bộ (Be Vietnam Pro, tránh 404 /favicon.ico, 0 CDN)
│   ├── config/
│   │   ├── site-config.json        # Cấu hình động (750 căn, 95.422 m², trần 03 ủy quyền, D013 Đ6.4c)
│   │   └── community-fund.json     # Cờ bật/tắt quỹ cộng đồng (mặc định enabled: false)
│   └── data/
│       ├── overview-metrics.json   # 04 lớp tiền phơi nhiễm, quy đổi bình quân 1/750, 08 FAQ
│       ├── timeline.json           # legend (3), stages (8 bước S-curve), goal, và 06 milestones
│       ├── issue-groups.json       # 05 Nhóm quyền lợi + đủ 130 mã gốc + 3 mã con (ẩn danh)
│       ├── accountability.json     # Số liệu động Don_01..Don_06 + tracker problem/ask/deadline/status + 20 mã Nội bộ
│       ├── resident-actions.json   # 05 Actionable Items + cấu hình công cụ Việc 5
│       ├── community-fund.json     # Cờ dữ liệu quỹ cộng đồng tùy chọn (default enabled: false)
│       └── documents.json          # Danh mục 04 PDF tóm tắt kèm mã SHA-256 kiểm chứng
└── src/
    ├── main.jsx                    # Điểm vào React 18 & nạp @fontsource/be-vietnam-pro cục bộ
    ├── index.css                   # Hệ thống thiết kế (Ivory/Navy/Teal/Bronze), S-curve, Dark Mode & Print A4 kép
    ├── App.jsx                     # 4 Hash Routes + 3-Tier Switcher + Máy tính căn hộ + Điều phối in A4 kép
    ├── components/
    │   ├── RoadmapTab.jsx          # Tab #/lo-trinh: Serpentine S-Curve 8 bước + Thẻ theo dõi 06 Đơn
    │   ├── ActionModal.jsx         # 05 công cụ tương tác (Zalo, A4 Consent, Vote, Redact, Việc 5)
    │   ├── PrintableConsentSheet.jsx # Mẫu in Phiếu đồng thuận A4 tách riêng (Zero-PII)
    │   └── VerificationHub.jsx     # Tab #/kiem-chung: 06 thẻ đơn lọc động, hồ sơ 4 phần, CSV 14 cột, SHA-256
    └── utils/
        ├── renderRichText.jsx      # Bộ dựng rich-text thuần React (0 injection HTML, hỗ trợ [CODE](#id))
        ├── sha256.js               # Tính SHA-256 hoàn toàn trên trình duyệt (Web Crypto API)
        └── zaloCardCanvas.js       # Xuất ảnh thẻ tóm tắt 4:5 (1080×1350 PNG) co chữ & chống đè dòng
```

---

## 4. Quyết định Kiến trúc (ADRs) & Phạm vi Loại trừ (Non-Goals)

> Chi tiết bối cảnh, phương án, hệ quả và cơ chế kiểm chứng của từng quyết định được ghi nhận đầy đủ tại [docs/ADR.md](./docs/ADR.md).

- **ADR-001 — Static SPA + JSON một chiều + Gói Offline Độc lập (`build-standalone.mjs`):** Giữ Stage 1 không máy chủ để đạt chi phí `0 đ`, miễn nhiễm lỗi server và cho phép cư dân/kiểm toán viên mở trọn `133/133` mã ngay cả khi ngoại tuyến (`connect-src 'none'`).
- **ADR-002 — Bộ dựng Rich-Text thuần React (`renderRichText.jsx`) thay vì HTML injection:** JSON nguồn chứa ký hiệu nhấn mạnh (`**...**`, `*(...)*`, `- `) và tham chiếu chéo (`[HN09](#hn09)`). Tokenizer JSX thuần giữ nguyên `0 dangerouslySetInnerHTML` và không sửa tay tệp SSOT.
- **ADR-003 — Tách CSP Dev và Production tại `vite.config.js` (`devCspRelaxPlugin`):** `index.html` khóa cứng `script-src 'self'; connect-src 'self'`; plugin `apply: 'serve'` chỉ nới cho HMR khi chạy `npm run dev`, và **Gate 4 (`--dist`)** xác minh `dist/index.html` sạch cấu hình dev.
- **ADR-004 — Nối cấu hình thực tế `site-config.json` & chế độ in kép A4:** Mọi hằng số (`750`, `95.422 m²`, trần `3`, `D013 Điều 6.4(c)`) đọc từ `site-config.json`; nút in trong *Việc 2* kích hoạt `PrintableConsentSheet` khổ A4 thay vì in cả trang web.
- **ADR-005 — Giữ văn bản đối chiếu gốc tiếng Việt trong Explorer 133 dòng khi chuyển `EN`:** Khung UI, Lộ trình, 5 Quyền lợi, 5 Việc và FAQ đều song ngữ `VI/EN`; riêng 133 bản ghi chi tiết giữ nguyên tiếng Việt gốc kèm ghi chú *Documentary Fidelity Notice* để bảo toàn thuật ngữ pháp lý.
- **ADR-006 — Không sửa tay dữ liệu SSOT (`public/data/*.json`) từ tầng Frontend:** Mọi chuỗi cắt `…` từ CSV nguồn được ghi nhận vào **Backlog SSOT** (Mục 8) để xử lý đúng tại nguồn xuất và giám sát hồi quy tự động.
- **ADR-007 — Bộ font tự chủ chuyên tiếng Việt (`@fontsource/be-vietnam-pro`):** Thay thế hoàn toàn `Georgia` / `Times New Roman` trong CSS, Canvas và `favicon.svg`. Nhập trực tiếp tập con `vietnamese` + `latin` (`.woff2`) vào bundle Vite cục bộ (`dist/assets/*.woff2`) giữ nguyên `0` CDN và `font-src 'self'`; bản offline `build-standalone.mjs` nhúng `.woff2` dạng Base64 (`font-src 'self' data:`).
- **ADR-008 — Script kiểm toán toàn vẹn đa tầng (`scripts/audit-integrity.mjs`):** Đối soát đồng bộ `asOf`/config, đồ thị tham chiếu chéo, quy tắc `CR-101`, HTML/Markdown/font hygiene, SHA-256 `public/` ↔ `dist/`, gói offline standalone và xuất báo cáo JSON có checksum.
- **ADR-009 — Cổng CI bắt buộc đa bước trên PR & Deploy (`ci.yml` + `deploy.yml`):** Chặn mọi PR và lần deploy lên GitHub Pages nếu chưa vượt qua đủ QA Gates, Integrity Audit (`--dist --standalone`), Build Standalone và Chromium E2E (`TC-W01..TC-W14`).
- **ADR-010 — Kiểm thử phát lại Chromium kép (`dist/` Preview + `file://` Standalone):** Dò trình duyệt tự động (Chrome/Chromium/Playwright) và kiểm chứng đồng thời bản HTTP preview (Desktop + Mobile) lẫn bản offline standalone `file://`.
- **ADR-011 — Miền làm chủ 1 chiều, Chống rò rỉ Public Repo, Anti-Lost-in-the-Middle, Version-Lock & PR Scope Gate:** Tách ranh giới GitHub public (`GEMINI.md` gọn `<= 120` dòng, `skills/web_portal.md` sạch, khóa `version-lock.json`), quét chặn tài liệu/ID nội bộ (Group 7) và khóa sửa `public/data/` + `public/config/` qua `check-scope-gate.mjs` + `CODEOWNERS`.

**Phạm vi cố ý KHÔNG làm (Anti-Over-Engineering Non-Goals):**
- Không cài đặt thư viện UI/biểu đồ/Markdown ngoài; không nhúng Google Fonts hay bất kỳ CDN/tracker bên thứ ba nào (`Zero-CDN`).
- Không mở biểu mẫu thu thập ảnh CCCD hay biên nhận trực tiếp trên cổng tĩnh trước khi kích hoạt Stage 2.

---

## 5. Nhật ký Đánh giá UI/UX của Principal Engineer (Trước → Sau)

| Hạng mục | Phát hiện trên bản gốc | Tối ưu đã triển khai & Kiểm chứng |
| :--- | :--- | :--- |
| **1. Rò rỉ cú pháp Markdown thô** | Các câu `FAQ2`, `FAQ3`, `FAQ5–8`, `R4.actionNowVi` hiện nguyên ký tự `**`, `*(i)*`, `- `; mã `HN02` hiện chuỗi thô `[HN09](#hn09)`. | Triển khai `RichText` & `RichInline` thuần React: render `<strong>`, `<em>`, `<ul><li>`, và biến `[HN09](#hn09)` thành nút nhảy trực tiếp tới mã `HN09`. |
| **2. Lộ trình trực quan & 3 tầng Stakeholder** | Thiếu bức tranh trực quan xem cư dân đang ở đâu trong tiến trình và thiếu công cụ quy đổi riêng theo diện tích căn hộ. | Tích hợp **4 Hash Routes**, **3-Tier Switcher**, **Máy tính căn hộ**, và **Tab `#/lo-trinh` (Serpentine S-Curve 8 mốc + Thẻ theo dõi 06 Đơn)**. |
| **3. Khuyết 4 cột dữ liệu trong Explorer** | Các trường `verified`, `legalBasis`, `fund`, `agency`, `activePetitions` có sẵn trong JSON nhưng chưa lên UI hay CSV. | Mở rộng từng dòng thành **Hồ sơ chứng từ 4 phần inline** + Quỹ, Cơ quan, Phân tuyến đơn, xuất **CSV 14 cột**, và biến **6 mốc Timeline** trên Tổng quan thành nút nhảy thẳng tới mã gốc. |
| **4. Thẻ Đơn, Danh mục PDF & SHA-256** | 6 thẻ Đơn tĩnh, thiếu lọc theo Vai trò 1/2/3, chưa hiện 04 PDF trong `documents.json` và chưa hỗ trợ kéo-thả. | Biến **6 thẻ Đơn** + thanh **20 mã Nội bộ** thành bộ lọc nhanh kèm lọc **Vai trò 1/2/3**; hiển thị đủ **Danh mục 04 PDF** và hỗ trợ **Drag-and-Drop SHA-256**. |
| **5. In Phiếu đồng thuận, Modal & Clipboard** | Nút in Action 2 in cả trang web; Modal chưa đóng bằng `Escape` / chưa khóa cuộn nền; Action 5 thiếu dòng giải thích `+1`/`+0`; copy không có fallback. | Tách **`PrintableConsentSheet` A4**; thêm `Escape` + lock scroll + nút hoàn thành trong Modal; thêm giải thích live ở Bước 3 Action 5; nâng cấp `handleCopy` với fallback trung thực. |
| **6. Thẻ Zalo PNG 4:5 & Độ tương phản** | Header Zalo luôn tiếng Việt ở mode `EN`; số rộng (`R2`, `R5`) dễ tràn lề; đoạn dài có nguy cơ đè hộp dưới đáy; màu `--bronze` và dấu `✓` Dark Mode hơi nhạt. | Bản địa hóa `VI/EN`, tự động co cỡ chữ (`104px → 56px`), cắt `…` an toàn trước `y=1030`, dùng `asOf` động; nâng `--bronze: #7C5217`, dùng `--navy-ink` cho `✓` Dark Mode, thêm thanh tiến độ & bảo toàn lề ngang `.main-stack`. |
| **7. Dev HMR & Favicon** | `npm run dev` bị meta CSP chặn HMR; icon chỉ dùng placeholder `data:,`. | Thêm `public/favicon.svg` + `devCspRelaxPlugin` (`apply: 'serve'`) kèm **Gate 4 (`--dist`)** bảo vệ bản build tĩnh. |
| **8. Lỗi nhảy font tiếng Việt (Georgia)** | `--font-serif` dùng `Georgia` thiếu dấu tiếng Việt mở rộng (`ỹ`, `ệ`, `ộ`, `ử`, `đ`), gây vỡ chữ & nhảy sang font hệ thống trên tiêu đề, số liệu và thẻ Zalo. | Cài đặt self-hosted `@fontsource/be-vietnam-pro` (`vietnamese` + `latin` `.woff2`), xóa sạch `Georgia`/`Times New Roman` khỏi CSS, Canvas và `favicon.svg`, chỉnh line-height/letter-spacing cho dấu tiếng Việt. |

---

## 6. Bảo mật Frontend, Kiểm toán Toàn vẹn & Cổng CI/CD + Chromium E2E

> Ma trận kiểm soát bảo mật và quy trình phát hành chi tiết xem tại [docs/SAFEGUARDS.md](./docs/SAFEGUARDS.md).

1. **Content Security Policy (CSP) khép kín (`index.html` & `dist/index.html`):**
   - `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none';`
   - **0 CDN bên thứ ba**, `referrer-policy: no-referrer`, `X-Content-Type-Options: nosniff`.
2. **Chống XSS & Xử lý cục bộ:** **0 `dangerouslySetInnerHTML`**, **0 `.innerHTML`**, **0 `eval()`**, **0 `new Function(`**, **0 `document.write(`** trong toàn bộ `src/`.
3. **Chuỗi Kiểm tra Toàn diện (`npm run test:all`) & Cổng CI GitHub Actions (`ci.yml` / `deploy.yml`):**
   - **Scope Gate (`scripts/check-scope-gate.mjs` + `.github/CODEOWNERS`):** Chặn PR chỉnh sửa `public/data/` hoặc `public/config/` khi chưa có nhãn `ssot-sync` hoặc xác nhận `[x] SSOT_SYNC_APPROVED`, đồng thời bắt buộc cập nhật `version-lock.json` khi chỉnh sửa `GEMINI.md`/`skills/*.md`.
   - **Gates 1–4 (`validate-data.mjs`):** Security/0-CDN, Schema 6 JSON, `130` gốc + `3` con (`NH04A–C`), `0` `PB07–08`, đồng bộ 06 Đơn, `0` từ cấm/PII, và xác thực CSP production trong `dist/index.html`.
   - **Integrity Audit (`scripts/audit-integrity.mjs --dist --standalone --json`):** Kiểm toán **7 nhóm**: đồng bộ `asOf`/config cả 8 tệp JSON, đồ thị tham chiếu chéo `timeline.json` & `[CODE](#id)`, đối xứng 1-1 `roles ↔ activePetitions`, tách bạch 20 mã Nội bộ `CR-101`, kiểm chứng PDF SHA-256, 0 HTML/Markdown rò rỉ trong JSON, 0 URL ngoài, 0 `Georgia`, ngưỡng hồi quy SSOT backlog, xác minh `.woff2` Vietnamese+Latin, SHA-256 đồng nhất `public/ ↔ dist/`, bóc tách kiểm tra `window.__PORTAL_BUNDLE__` trong `thevista-portal-standalone.html`, và **Group 7** (chống rò rỉ tài liệu/URL/ID nội bộ lên GitHub public, quy tắc tên duy nhất, giới hạn `GEMINI.md` chống *lost-in-the-middle* & khớp SHA-256 `version-lock.json`).
   - **Chromium Playback (`scripts/test-e2e-effectiveness.py` — `TC-W01..TC-W14`):** Kiểm tra 4 route hash, S-curve SVG, máy tính hộ, Action 5, SHA-256, VI/EN, Dark/Light, Mobile `390px` 0 tràn ngang, quét DOM đã render, font `Be Vietnam Pro` & clean rich-text (`TC-W11`), hồ sơ 4 phần + `[HN09]` + role pills + 20 Nội bộ (`TC-W12`), `Escape` lock + bảng ký A4 + tải ảnh Zalo 4:5 PNG (`TC-W13`), và mở trực tiếp bản offline standalone qua `file://` (`TC-W14`).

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

1. **Xử lý dấu cắt chuỗi (`…`) khi xuất JSON từ `audit_issues_master.csv`:** Hiện có `19` trường `verified`, `5` `verification`, `23` `action` và `30` `legalBasis` trong `issue-groups.json` đang kết thúc bằng `…` — cần xuất nguyên văn đầy đủ ở lần đồng bộ tiếp theo.
2. **Rà soát ẩn danh mã số công khai (`QT01`):** Trường `QT01.verified` đang hiển thị `mã số doanh nghiệp [TK đã ẩn]` do regex số tài khoản khớp nhầm mã số doanh nghiệp công khai.
3. **Chốt phát hành 04 PDF tóm tắt & điền `sha256` thật vào `public/data/documents.json`** để kích hoạt đối chiếu 100% qua Web Crypto.
4. **Cấu hình `community-fund.json`:** Giữ `enabled: false` cho đến khi cư dân thông qua quy chế công khai quỹ minh bạch.
