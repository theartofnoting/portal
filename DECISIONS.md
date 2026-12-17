# DECISIONS.md — Nhật ký Quyết định Thiết kế & Sản phẩm (`theartofnoting/portal`)

> **Nhật ký Quyết định Chính thức (Architectural & Design Decision Log — ADRs).**
> Mọi quyết định về bảng màu, thẩm mỹ, typography, tương tác và quy trình do người dùng phê duyệt hoặc bác bỏ **bắt buộc phải ghi thành một mục đánh số `D-XXX` tại đây** trước hoặc ngay khi chỉnh mã. Không bao giờ ghi đè ngầm các quyết định đang có trạng thái `Active`.

---

## Quy trình Bắt buộc Khi Có Quyết định Mới hoặc Thay đổi (3 Bước)

Mỗi khi người dùng đưa ra yêu cầu chỉnh sửa thiết kế, thay đổi phong cách, hoặc bác bỏ một hướng đề xuất:

1. **Ghi mục mới `D-XXX` vào Nhật ký dưới đây:** ghi rõ ngày, bối cảnh yêu cầu của người dùng, thông số/nguyên tắc cụ thể và trạng thái **`Active`** (hoặc **`Rejected`** nếu là hướng bị bác bỏ).
2. **Đánh dấu mục cũ tương ứng thành `Superseded by D-XXX`:** tuyệt đối không xóa lịch sử để agent sau hiểu rõ *tại sao* phương án trước chưa đạt và tránh lặp lại.
3. **Đồng bộ Chuẩn & Khóa Tự động:** cập nhật đồng thời [DESIGN.md](./DESIGN.md), [AGENTS.md](./AGENTS.md), [.agents/skills/thevista-portal/SKILL.md](./.agents/skills/thevista-portal/SKILL.md) (cùng bản skill toàn cục) và nâng cấp khóa kiểm tra trong [scripts/validate-data.mjs](./scripts/validate-data.mjs) + `TC-G06` của [scripts/test-e2e-effectiveness.py](./scripts/test-e2e-effectiveness.py).

---

## Danh mục Quyết định Theo Thời gian

| Mã | Ngày | Chủ đề | Trạng thái | Tóm tắt ngắn |
| :--- | :--- | :--- | :--- | :--- |
| **D-001** | 2026-12-15 | Giao diện Ivory `#FAF9F6` & Navy `#13304A` (`c34b103`) | `Superseded by D-006` | Nền kem `#FAF9F6` chữ Navy, ổn định nhưng nhiều hộp lồng hộp, nút thô. |
| **D-002** | 2026-12-15 | Đề xuất v1: Xanh lá `#0B6B3A` + Logo vuông `VA`/lá | `Rejected` | Bị bác bỏ: màu xanh sáng gắt, logo quê, nút 1 màu cứng và thiếu sang trọng. |
| **D-003** | 2026-12-15 | Dark Mode tùy chọn: *Obsidian & Gold* | `Active` | Nền `#0B0C0F` / Surface `#13151A` / Card `#181B22` + Vàng Kim `#F2C437` khi người dùng bật công tắc tối. |
| **D-004** | 2026-12-15 | Wordmark thuần `Lora 500` & Font tự chủ Zero-CDN | `Active` | Chữ serif thuần `The Vista An Phú` (0 icon), tự nhúng `@fontsource/lora` + `@fontsource/be-vietnam-pro`, cấm `Georgia`. |
| **D-005** | 2026-12-15 | Kiến trúc 5 Tuyến & Trọn vẹn 09 Luật UI/UX | `Active` | 5 hash routes, thẻ 5 cột Tổng quan, Von Restorff `A2`, Fitts `>= 44px` + bottom bar, Goal-Gradient, Peak-End. |
| **D-006** | 2026-12-15 | Giao diện Light *Mist-Jade Classy* (`#FFFFFF` / `#1B6452`) | `Superseded by D-007` | Sạch sẽ, nhẹ nhàng nhưng nền trắng phẳng chưa đủ chiều sâu và độ sang trọng điêu khắc. |
| **D-007** | 2026-12-16 | Giao diện Light Mặc định: **Architectural Platinum (`#E5E5E5`) & Heritage Emerald-Pine (`#244C38`) + Gradients + Shadow Đa tầng 5–7 lớp** | `Active` | Lấy cảm hứng trực tiếp từ ảnh mẫu người dùng gửi: nền đá bạch kim `#E5E5E5` chuyển sắc studio, thẻ sứ nổi `#FFFFFF → #F0F1EF`, nút Emerald-Pine gradient `#33634B → #244C38 → #193627`, đồng bộ vàng đồng `#8E743D`, và đổ bóng tiến cấp 5–7 lớp nhỏ mịn. |
| **D-008** | 2026-12-16 | Quy trình Nhật ký Quyết định Bắt buộc tại Gate 0 | `Active` | Tạo `DECISIONS.md`, ràng buộc trong `AGENTS.md`, `SKILL.md`, `QA_PROCESS.md` và kiểm tra tự động trong `validate-data.mjs`. |
| **D-009** | 2026-12-16 | Đồng bộ SSOT khôi phục MST công khai `QT01` (`0317883957`), Khóa hồi quy `0` cắt chuỗi & Đồng bộ tài liệu | `Active` | Đồng bộ `issue-groups.json` qua PR `ssot-sync` (`0317883957`), khóa `truncationBaselines = 0/0/0/0/0/0`, nâng kiểm tra `QT01` thành FAIL cứng và chuẩn hóa tài liệu theo `renderRichText.jsx` (không đổi UI `D-007`). |
| **D-010** | 2026-12-16 | Gỡ Hard-code Số liệu Sống React ↔ JSON, Bổ sung Mốc `CV 474 (09/06/2025)` & Khóa Kiểm tra Mốc Pháp lý | `Active` | Chuyển toàn bộ cấu hình Hero, Máy tính hộ, 3 Tầng đối tượng, `coverFacts`/danh mục Báo cáo, và mẫu Modal/Phiếu in A4 sang nạp 100% từ JSON SSOT; bổ sung mốc `CV 474/UBND` (`09/06/2025`), sửa `S3 → QT03`, thêm `'reports'` vào `validTabs` và khóa kiểm tra mốc pháp lý trong `audit-integrity.mjs` (giữ nguyên 100% thẩm mỹ `D-007`). |
| **D-011** | 2026-12-16 | Dọn sạch 100% Hard-code Miền B, Đồng bộ `zaloCardCanvas` về `D-007`, Thống nhất QA Policy Rules & Playbook Hai Miền | `Active` | Xóa sạch fallback viết cứng ở `src/`, đồng bộ `zaloCardCanvas` về bảng màu `D-007`, hợp nhất `scripts/policy-rules.mjs`, kiểm `.woff2` `@fontsource/lora` và xuất bản `docs/ARCHITECTURE_PLAYBOOK.md`. |
| **D-012** | 2026-12-16 | Hợp nhất 01 Nguồn Dòng thời gian (`stages` duy nhất, 0 `milestones`), Đọc Động `requiredTokens` & Đồng bộ 66 Từ cấm CI | `Active` | Bỏ mảng nhân đôi `timeline.milestones` khỏi `public/data/timeline.json`, gỡ khóa cứng `milestones.length === 6` ở `validate-data.mjs`, đọc `timeline.requiredTokens` động ở `audit-integrity.mjs` và đồng bộ đầy đủ 66 từ cấm/SSR/PII trong `scripts/policy-rules.mjs` (chỉ chạy CI, `0` PII vào `public/`/`dist/`). |
| **D-013** | 2026-12-16 | Chuẩn hóa Thuật ngữ Pháp lý Song ngữ (`v2.0.0`), Đối chiếu `TH03` (`11` dòng / `14` số HĐ) & Lưới chặn CI Mở rộng | `Active` | Đồng bộ bộ JSON từ Miền A qua PR `ssot-sync/*` theo quy chuẩn `v2.0.0` và kết quả đối chiếu `TH03` (`11` dòng ghi Có / `14` số hóa đơn / `575 tr đ` trên sao kê Vietcombank), dọn sạch thuật ngữ chưa chuẩn còn sót trong `src/` (`chủ hộ`, `AGM`, `statutory`, `CR-101`, IN HOA) và bổ sung lưới chặn thứ hai (`16` cụm tiếng lóng/thuật ngữ/`&nbsp;`) vào `scripts/policy-rules.mjs` (giữ nguyên `100%` giao diện `D-007`). |

---

## Chi tiết Từng Quyết định

### `D-001` — Nền tảng Ban đầu Ivory `#FAF9F6` & Navy `#13304A` (`Superseded by D-006`)
- **Bối cảnh:** Phiên bản khởi điểm sau khi sửa hồi quy Dark-mode mặc định (`L-001`).
- **Quyết định:** Khóa `vista_theme` mặc định là `'light'`, giữ giọng văn trung lập và Serpentine từng hàng (`L-002`).
- **Lý do thay thế:** Giao diện còn nặng hộp lồng hộp, nút `font-weight: 800` gắt và chưa áp dụng đủ 09 Luật UX.

### `D-002` — Đề xuất Sửa v1 Xanh lá `#0B6B3A` & Logo Vuông `VA` (`Rejected`)
- **Bối cảnh:** Thử nghiệm đổi màu theo cảm quan dự án trước khi chốt bộ quy chuẩn.
- **Lý do bác bỏ:** Người dùng nhận xét trực tiếp logo rất quê, không sang trọng, bảng màu sáng gắt và nút bấm quá cứng một màu. **Cấm lặp lại trong mọi phiên làm việc.**

### `D-003` — Giao diện Tối Tùy chọn: *Obsidian & Gold* (`Active`)
- **Bối cảnh:** Người dùng xác nhận bảng màu tối Obsidian & Vàng kim ổn và đề nghị giữ nguyên cho nút chuyển Dark Mode.
- **Quy cách khóa:** `[data-theme="dark"]` dùng `--bg: #0B0C0F`, `--surface: #13151A`, `--card: #181B22`, `--accent: #F2C437` (chữ nút `#14120A`), kết hợp gradient dịu nhẹ và bóng tối 4–6 lớp. Không bao giờ đặt làm mặc định.

### `D-004` — Wordmark Thuần túy & Typography Tự chủ (`Active`)
- **Quy cách khóa:** Header chỉ dùng chữ **`The Vista An Phú`** bằng **`Lora` `500`** (`22px`, `-0.025em`) — không gắn icon lá hay ô vuông `VA`. Toàn bộ font là `@fontsource/lora` + `@fontsource/be-vietnam-pro` (`vietnamese` + `latin`), 0 CDN, 0 `Georgia`.

### `D-005` — Kiến trúc 5 Tuyến & 09 Luật UI/UX (`Active`)
- **Quy cách khóa:** Bảo toàn 5 tuyến (`#/tong-quan`, `#/bao-cao(/R1..R5)`, `#/lo-trinh`, `#/hanh-dong`, `#/kiem-chung`), thẻ 5 cột Tổng quan, thanh tìm kiếm 50px + Máy tính hộ, Chồng thẻ 4:5 + Lightbox 5 đoạn, Lộ trình 75% + Serpentine 0 đè chữ, duy nhất 1 CTA chính `A2` (Von Restorff), ô tích `>= 44×44px` + bottom bar di động (Fitts), lọc 8 chip (Hick), Peak-End `5/5` & SHA-256 cục bộ, Zero-PII và 100% Static SPA.

### `D-006` — Giao diện Light *Mist-Jade Classy* (`Superseded by D-007`)
- **Bối cảnh:** Thiết kế lấy cảm hứng từ sự tinh giản của `theartofnoting.com` trên nền trắng `#FFFFFF` + `#F4F8F6` + `#1B6452`.
- **Lý do nâng cấp:** Dù bố cục sạch và đạt đủ 09 Luật UX, người dùng đánh giá nền trắng `#FFFFFF` vẫn chưa đủ sang trọng ("vẫn chưa sang"), thiếu độ nổi khối điêu khắc và bóng đổ đa tầng rõ nét như bảng màu tham chiếu `#E5E5E5`.

### `D-007` — Giao diện Light Mặc định: **Architectural Platinum `#E5E5E5` & Heritage Emerald-Pine (`Active`)**
- **Bối cảnh:** Người dùng gửi ảnh tham khảo trực quan với thẻ màu nền `#E5E5E5`, ghế da xanh ngọc trầm sâu, chi tiết đồng thau, khối tối xanh rêu đậm và ánh sáng studio dịu trên bề mặt xám bạch kim.
- **Thông số chính thức:**
  1. **Canvas kiến trúc (`#E5E5E5` + studio gradients):** `--bg: #E5E5E5`, kết hợp `radial-gradient` ánh sáng nhẹ phía đỉnh & ánh đồng/lục phảng phất dọc nền `#EBEBEA → #E5E5E5 → #DDDDDB`.
  2. **Thẻ sứ nổi có gradient bề mặt:** `--card: #F8F8F7`, `--card-bg: linear-gradient(180deg, #FFFFFF 0%, #F7F7F5 58%, #F0F1EF 100%)` với viền ánh sáng trên (`inset 0 1px 0 rgba(255,255,255,0.92)`), tách bạch tinh tế trên nền `#E5E5E5`.
  3. **Màu nhấn & chuyển sắc đồng bộ:** Xanh lục ngọc trầm **Heritage Emerald-Pine** `--accent: #244C38` (`#33634B → #244C38 → #193627` trên `.btn-primary`), rêu than `--navy: #2B3B32`, mực chữ `--ink: #1C211E` / `--secondary: #4C534F` / `--muted: #6C7470`, đồng thau dịu `--bronze: #8E743D`, đất nung `--terracotta: #96433A`, thanh tiến trình chuyển sắc `--progress-gradient: linear-gradient(90deg, #1E3E2E 0%, #2E6047 68%, #9B8249 100%)`.
  4. **Đổ bóng Đa tầng Chuyên sâu (5–7 lớp nhỏ mịn):** Tuyệt đối không dùng một bóng mờ cỡ lớn duy nhất; tách thành các lớp `1px / 2px / 4px / 10px / 20px / 36–44px` với độ mờ nhỏ `0.035–0.052` pha sắc than lục `rgba(24, 30, 27, ...)` kèm đường sáng mép trên `inset` và bóng lõm `--shadow-inset` cho input/track.
  5. **In A4 (`@media print`):** Luôn ép nền trắng `#FFFFFF`, ẩn `background-image` và giữ điểm nhấn `#244C38`.

### `D-008` — Bắt buộc Ghi Nhật ký Quyết định tại Gate 0 (`Active`)
- **Bối cảnh:** Người dùng hỏi quy trình ghi log quyết định thiết kế hiện có để tránh sót/mất ngữ cảnh giữa các phiên làm việc.
- **Quyết định:** Chính thức hóa tệp `DECISIONS.md` làm **bước bắt buộc trong Gate 0**, liệt kê trong [AGENTS.md](./AGENTS.md), [QA_PROCESS.md](./QA_PROCESS.md), [SKILL.md](./.agents/skills/thevista-portal/SKILL.md) và kiểm tra tồn tại tự động trong [scripts/validate-data.mjs](./scripts/validate-data.mjs).

### `D-009` — Đồng bộ SSOT khôi phục MST công khai `QT01` (`0317883957`), Khóa hồi quy `0` cắt chuỗi & Đồng bộ tài liệu (`Active`)
- **Bối cảnh:** Sau khi giao diện *Architectural Platinum `#E5E5E5` & Heritage Emerald (`D-007`)* ổn định trên `main`, vẫn còn 03 sai lệch tồn đọng từ các đợt trước: (1) `QT01.verified` trong `public/data/issue-groups.json` bị regex số tài khoản che nhầm mã số doanh nghiệp công khai thành `[TK đã ẩn]`; (2) `truncationBaselines` trong `scripts/audit-integrity.mjs` còn mức trần cũ `0 / 19 / 5 / 23 / 30 / 7` dù số dấu cắt `…` trong `issue-groups.json` thực tế đã về `0`; (3) `docs/ADR.md` (`ADR-002`, `ADR-006`), `ARCHITECTURE.md` (Mục 3, 4, 8) và `docs/SAFEGUARDS.md` (Mục 3.1) vẫn mô tả cơ chế cũ `[HN09](#hn09)` và backlog cũ.
- **Quyết định (giữ nguyên 100% giao diện `D-007`):**
  1. Tái xuất từ bộ xuất SSOT chuẩn đã miễn trừ MST công khai, mở PR nhánh `ssot-sync/fix-qt01-mst` (kèm nhãn `ssot-sync`, `[x] SSOT_SYNC_APPROVED` và trailer `SSOT-Sync-Approved: true` theo `ADR-006` / `ADR-011`) để khôi phục đúng `mã số doanh nghiệp 0317883957` tại `QT01.verified`.
  2. Hạ toàn bộ `truncationBaselines` trong Group 4 của [scripts/audit-integrity.mjs](./scripts/audit-integrity.mjs) xuống `0 / 0 / 0 / 0 / 0 / 0`, đồng thời nâng kiểm tra `QT01` giữ `0317883957` thành lỗi chặn cứng (**FAIL** thay vì warning).
  3. Cập nhật [docs/ADR.md](./docs/ADR.md), [ARCHITECTURE.md](./ARCHITECTURE.md) và [docs/SAFEGUARDS.md](./docs/SAFEGUARDS.md) phản ánh đúng thực tế hiện hành (`public/data/*.json` thuần văn bản, `validate-data.mjs` chặn `[...](#...)`, `renderRichText.jsx` tự động tạo liên kết mã vấn đề trần, và chỉ còn 02 backlog thực sự là `sha256` 04 PDF + cờ `community-fund.json`).

### `D-010` — Gỡ Hard-code Số liệu Sống React ↔ JSON, Bổ sung Mốc `CV 474 (09/06/2025)` & Khóa Kiểm tra Mốc Pháp lý (`Active`)
- **Bối cảnh:** Kiểm toán nguồn đầu vào phát hiện timeline và số liệu ngoài 133 mã từng bị viết cứng (hard-code) trong bộ xuất và các component React (`App.jsx`, `reportDeckBuilder.js`, `ActionModal.jsx`, `PrintableConsentSheet.jsx`, `RoadmapTab.jsx`), dẫn tới thiếu mốc phản hồi `CV 474/UBND` ngày `09/06/2025` (cùng các buổi làm việc `22/05`, `03/06/2025`) tại bước `S4` và gán nhầm `S3 -> CQ02`.
- **Quyết định (giữ nguyên 100% giao diện `D-007`):**
  1. Mở rộng hợp đồng JSON từ nguồn duy nhất bên kho dữ liệu nguồn để nạp động 100% dữ liệu sống vào giao diện: `overview-metrics.json` (`hero`, `calculator`, `stakeholderTiers`), `issue-groups.json` (`categories`, `groups[].accent`, `groups[].coverFactsVi/En`), `resident-actions.json` (`modals`: `zaloTemplate`, `voteText`, `consentSheet`, `receiptGuide`, `hnnccSim`), và `timeline.json` (`horizon`).
  2. Cập nhật mốc `S4` (`05–06/2025`), `milestones[2]` (`03–06/2025`), `R3` và `FAQ1` bổ sung đầy đủ chuỗi tiếp nhận & trả lời một phần qua `CV 474/UBND` ngày `09/06/2025`, đồng thời sửa liên kết `S3` từ `CQ02` về `QT03`.
  3. Vá [scripts/audit-integrity.mjs](./scripts/audit-integrity.mjs): bổ sung `'reports'` vào `validTabs` và khóa kiểm tra tự động bắt buộc đủ 06 mốc pháp lý cốt lõi (`QĐ 369`, `QĐ 210`, `15/05/2025`, `474`, `09/06/2025`, `22/11/2026`) cùng `S3.issueId === 'QT03'`. Đồng bộ [ARCHITECTURE.md](./ARCHITECTURE.md), [GEMINI.md](./GEMINI.md), [skills/web_portal.md](./skills/web_portal.md) và [version-lock.json](./version-lock.json).

### `D-011` — Dọn sạch 100% Hard-code Miền B, Đồng bộ `zaloCardCanvas` về `D-007`, Thống nhất QA Policy Rules & Playbook Hai Miền (`Active`)
- **Bối cảnh:** Sau khi hợp nhất `D-010`, kiểm tra rà soát sâu Miền B (`src/`) cho thấy vẫn còn các fallback và chuỗi viết cứng rải rác (`101.5`, `22000`, `95422`, `750`, `133`, `05`, `06`, `08`, `20`, `BT01`/`BT04`/`NH04`/`CQ01`, `Tháp 4`, `D013`, `Don_04_PC03`, `TheVista_Verification...csv`, nạp `site-config.json` sau `Promise.all` và bảng màu `zaloCardCanvas.js` còn dùng sắc xanh navy/teal cũ từ `D-001`), quy tắc kiểm duyệt từ cấm còn nhân bản giữa `validate-data.mjs` và `audit-integrity.mjs`, đồng thời thiếu tài liệu Cẩm nang Playbook Hai Miền bắt buộc đọc từ Gate 0.
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Dọn sạch 100% hard-code còn sót trong `src/App.jsx`, `src/utils/zaloCardCanvas.js`, `src/components/ReportsHub.jsx`, `src/components/TopicCardFace.jsx`, `src/components/CardStackLightbox.jsx`, `src/components/VerificationHub.jsx`, `src/components/RoadmapTab.jsx`, `src/components/ActionModal.jsx` và `src/components/PrintableConsentSheet.jsx`; nạp song song `site-config.json` & `community-fund.json` ngay trong `Promise.all` của `loadAll()`; chuyển bảng màu ảnh Zalo 4:5 (`zaloCardCanvas.js`) sang hệ **Architectural Platinum `#E5E5E5` + Heritage Emerald `#244C38` (`D-007`)** với tên tệp PNG/CSV suy diễn động từ `siteName`.
  2. Hợp nhất toàn bộ quy tắc kiểm toán tĩnh (`FORBIDDEN_PHRASES`, `BANK_ACCOUNT_PATTERNS`, `PHONG_TOA_RE`, `FORBIDDEN_CDNS`, `MANDATORY_GOVERNANCE_FILES`) vào [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs) cho cả [`scripts/validate-data.mjs`](./scripts/validate-data.mjs) lẫn [`scripts/audit-integrity.mjs`](./scripts/audit-integrity.mjs`), đồng thời bổ sung kiểm tra tự động tệp `.woff2` của **`@fontsource/lora`** (`vietnamese` + `latin`) ở Group 5 & bản Standalone ở Group 6.
  3. Xuất bản Cẩm nang Playbook Hai Miền công khai tại [`docs/ARCHITECTURE_PLAYBOOK.md`](./docs/ARCHITECTURE_PLAYBOOK.md) (tuân thủ 100% hàng rào chống rò rỉ Group 7) và khóa bắt buộc đọc tại Gate 0 qua `AGENTS.md`, `GEMINI.md` (`v1.2.0`), `skills/web_portal.md` (`v1.2.0`), `version-lock.json`, `SKILL.md` và `docs/ADR.md` (`ADR-012`).

### `D-012` — Hợp nhất 01 Nguồn Dòng thời gian (`stages` duy nhất, 0 `milestones`), Đọc Động `requiredTokens` & Đồng bộ 66 Từ cấm CI (`Active`)
- **Bối cảnh:** Sau khi Miền A hoàn tất dọn hard-code pipeline (`0` tệp mới) và hợp nhất dòng thời gian về duy nhất `timeline.stages` (khắc phục dứt điểm lỗi nhân đôi `milestones` 6 mục ở báo cáo cư dân), validator phía Miền B vẫn còn khóa cứng `milestones.length === 6` tại `validate-data.mjs`, viết cứng 6 token mốc pháp lý tại `audit-integrity.mjs`, và `policy-rules.mjs` mới chỉ có 31/66 cụm từ cấm/SSR/PII chuẩn hóa.
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Đồng bộ [`public/data/timeline.json`](./public/data/timeline.json) từ bộ biên dịch Miền A (xóa mảng dư thừa `milestones`, bổ sung `requiredTokens` và hoàn thiện ngày chi tiết tại `S1`, `S3`, `S5`) qua PR `ssot-sync/*` (`SSOT-Sync-Approved: true`).
  2. Cập nhật [`scripts/validate-data.mjs`](./scripts/validate-data.mjs) và [`scripts/audit-integrity.mjs`](./scripts/audit-integrity.mjs): cấm tái xuất hiện khóa nhân đôi `timeline.milestones`, gỡ khóa cứng số lượng `=== 6` / `=== 8`, đọc động `timeline.requiredTokens` đối chiếu trực tiếp lên `timeline.stages` (chống tự khớp vòng tròn), và kiểm số lượng `stages` bản standalone động theo `timeline.json`.
  3. Đồng bộ đầy đủ `66` cụm từ cấm/Anti-Spin/SSR/PII cùng `SCAN_EXEMPTIONS` vào [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs) (chỉ chạy ở tầng CI/build, tuyệt đối không xuất PII vào `public/` hay `dist/`) và cập nhật [`docs/ARCHITECTURE_PLAYBOOK.md`](./docs/ARCHITECTURE_PLAYBOOK.md).

### `D-013` — Chuẩn hóa Thuật ngữ Pháp lý Song ngữ (`v2.0.0`), Đối chiếu `TH03` & Lưới chặn CI Mở rộng (`Active`)
- **Bối cảnh:** Kiểm toán thuật ngữ hai miền phát hiện nhiều cụm tiếng lóng tác chiến (`khóa 2 lớp`, `mũi nhọn`, `kéo dữ liệu`), thuật ngữ lệch Luật Nhà ở 2023 (`chủ hộ`, ngưỡng `30%` gắn nhầm cho HNNCC bất thường, `extraordinary AGM`, `Statutory Agencies`, `Financial Charter`, `commercial exploitation`), mã nội bộ (`CR-101`, `Zero-PII`), lỗi HTML (`&nbsp;`), và sai lệch nguồn `TH03` (`23 dòng ghi Có` vs thực tế `11` dòng ghi Có dẫn chiếu `14` số hóa đơn / `575 triệu đồng` trên sao kê Vietcombank).
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Đồng bộ bộ JSON công khai từ Miền A (`public/data/*.json`, `public/config/site-config.json`) qua PR `ssot-sync/terminology-v2-th03` (`SSOT-Sync-Approved: true`).
  2. Làm sạch thuật ngữ còn sót ở tầng UI (`src/App.jsx`, `src/components/ActionModal.jsx`, `src/components/RoadmapTab.jsx`, `src/components/VerificationHub.jsx`, `src/utils/reportDeckBuilder.js`) và cập nhật kiểm tra `TC-W13` trong `scripts/test-e2e-effectiveness.py` theo câu chữ tiếng Việt dễ hiểu thay cho `Zero-PII`.
  3. Bổ sung `16` quy tắc chặn cứng mới (`chủ hộ`, `kéo sao kê`, `kéo dữ liệu`, `mũi nhọn`, `khóa 2 lớp`, `chặn kẽ hở`, `đất lành chim đậu`, `extraordinary agm`, `dual-layer lock`, `dual lock`, `commercial exploitation`, `financial charter`, `open quotes`, `cr-101`, `cr-301`, `&nbsp;`) vào [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs) làm lưới chặn thứ hai tại CI Miền B.

### `D-014` — Đồng bộ Đợt 1 (`33` mã ưu tiên + Thuật ngữ `v2.0.1` + `KL-06` & `TH03 v1.1.0`) (`Active`)
- **Bối cảnh:** Rà soát thực địa phát hiện pipeline trích xuất từ nguồn từng bỏ sót các cột phụ lục giải thích (`J`, `K`, `L`, `AL`, `AQ`, `AT`, `AU`, `AV`), bộ lọc từ cấm có quy tắc biến `"xác nhận ngân hàng"` thành `"đối chiếu kiểm toán độc lập từ cư dân"`, hồ sơ `TH03` cần diễn giải chính xác `14 lượt tham chiếu số hóa đơn / 13 chuỗi số` và chênh lệch làm tròn `0,044%` (`1.005.564 đ`), đồng thời giao diện mô phỏng ủy quyền (`ActionModal.jsx`) cần giữ bảo lưu `KL-06` theo Điều `6.4(c)` Nội quy và thay các nhãn kỹ thuật nội bộ (`Zero-PII`, `MÃ GỐC / MÃ CON`, `Kiểm đếm song song`, `mẫu số`) bằng ngôn ngữ cư dân chuẩn `v2.0.1`.
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Đồng bộ 9 tệp JSON đã tái biên dịch từ Miền A cho **Đợt 1 (`33` mã ưu tiên: `HS03`, `BT01–BT23`, `PB01–PB06`, `NH02`, `NH05`, `TH03`)**, `Don_04_PC03` dùng câu chữ trung tính theo Bộ luật Tố tụng hình sự (không viết cứng số điều), trên nhánh PR `ssot-sync/wave1-terminology-v201-pb-bt` (trình duyệt mẫu trước Đợt 2).
  2. Cập nhật tầng UI (`src/components/ActionModal.jsx`, `src/components/PrintableConsentSheet.jsx`, `src/components/VerificationHub.jsx`, `src/App.jsx`, `src/components/ReportsHub.jsx`, `src/utils/reportDeckBuilder.js`) theo chuẩn `KL-06`, `R-09`, `R-10`, `R-11`, `R-14`, `E-18`, `E-31` và cập nhật `scripts/test-e2e-effectiveness.py` dòng 518 khớp thông báo rà soát Đ.6.4(c).
  3. Bổ sung 8 quy tắc chặn mới vào [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs) (`kiểm toán độc lập từ cư dân`, `đối chiếu kiểm toán độc lập từ cư dân`, `14 số hóa đơn`, `referencing 14 invoices`, `.; đơn`, `chốt ranh giới`, `trần ủy quyền`, `kiểm đếm song song`).

### `D-015` — Hoàn thiện Giai đoạn 1.1: Tái kiểm chứng HSBC Priority 0, 03 Nhãn Công khai, Responsive Mobile 320px & Cổng Khóa Phát hành Miền B (`Active`)
- **Bối cảnh:** Nghiệm thu Giai đoạn 1 và 1.1 chỉ ra 04 điểm cần xử lý triệt để ngay tại cả hai miền: (1) tái kiểm chứng độc lập 28 sao kê HSBC (`74/50/4/3/18/6`, không suy diễn `NONREF Transfer` / `NONREF Deposit`, bổ sung `D111 trang 44–45`, `D129 trang 29`, `D146 trang 73` và `BT08` `38%/53%` bỏ `Emergency Repair`); (2) xóa hoàn toàn nhãn nội bộ (`Vai trò 1/2/3`, `Mức 1/2/3` phân tuyến, `CQ01`, `CQ06`, `D146` ở tiêu đề cư dân, `Định tuyến xử lý:`, `Đầu mối liên quan:`, `Tầng 1/2/3`, `04 trụ cột`, `06 bước`) khỏi giao diện Web, Zalo card và CSV xuất ra; (3) sửa dứt điểm lỗi khuất nút `Actions` ở `320px` và khuất hộp `.dossier-panel` trên di động; và (4) áp dụng cổng khóa phát hành fail-closed trực tiếp tại Miền B (`scripts/publish-gate.mjs`) kèm khóa `--release` chặn deploy production khi chưa duyệt.
- **Quyết định (bảo toàn 100% thiết kế `D-007`, font tự chủ & `community-fund.json` mặc định tắt):**
  1. Đồng bộ bộ JSON công khai tái biên dịch từ Miền A theo Phương án A (`publicCopy` + `editorialGate` cho `133/133` mã, giữ nguyên `allowPublish: false` cho mọi mục chưa duyệt) trên nhánh tách biệt `fix/vista-editorial-20261217`.
  2. Chuẩn hóa **03 nhãn công khai thống nhất** trên `VerificationHub.jsx`, `ReportsHub.jsx`, `RoadmapTab.jsx` và `reportDeckBuilder.js` (*Nội dung kiến nghị chính*, *Chứng cứ và thông tin bổ sung*, *Nội dung cần phối hợp xác minh*), hỗ trợ hiển thị bản tiếng Anh (`*En`) cho 06 mã mẫu mà không fallback sang chuỗi nội bộ; tự động co cỡ chữ trên `zaloCardCanvas.js` tránh cắt chữ thẻ Zalo VI/EN.
  3. Ghim `.dossier-panel` theo độ rộng khung nhìn (`container-type: inline-size` + `position: sticky; left: 0`) ở `<= 768px` (chỉ bảng dữ liệu cuộn ngang) và chuyển `.mobile-bottom-bar` sang lưới 4 cột ở `<= 480px` để mọi nút và hộp hồ sơ hiển thị đầy đủ trên `320/360/390/430 px`.
  4. Triển khai [`scripts/publish-gate.mjs`](./scripts/publish-gate.mjs) và [`scripts/test-publish-gate.mjs`](./scripts/test-publish-gate.mjs) (khớp thuật toán SHA-256 `approvedContentHash` của Miền A + 03 regression tests + khóa `--release`), tích hợp vào [`scripts/validate-data.mjs`](./scripts/validate-data.mjs), [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs), [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) và [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml).
