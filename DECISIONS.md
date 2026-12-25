<!-- version: v1.3.0 | updated: 2026-12-24 | domain: web-portal-public | master: github:theartofnoting/portal -->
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
| **D-005** | 2026-12-15 | Kiến trúc 5 Tuyến & Trọn vẹn 09 Luật UI/UX | `Active` (bố cục Tổng quan, trang vào Báo cáo và mốc tiến độ: `Superseded in part by D-028`) | 5 hash routes, thẻ 5 cột Tổng quan, Von Restorff `A2`, Fitts `>= 44px` + bottom bar, Goal-Gradient, Peak-End. |
| **D-006** | 2026-12-15 | Giao diện Light *Mist-Jade Classy* (`#FFFFFF` / `#1B6452`) | `Superseded by D-007` | Sạch sẽ, nhẹ nhàng nhưng nền trắng phẳng chưa đủ chiều sâu và độ sang trọng điêu khắc. |
| **D-007** | 2026-12-16 | Giao diện Light Mặc định: **Architectural Platinum (`#E5E5E5`) & Heritage Emerald-Pine (`#244C38`) + Gradients + Shadow Đa tầng 5–7 lớp** | `Active` | Lấy cảm hứng trực tiếp từ ảnh mẫu người dùng gửi: nền đá bạch kim `#E5E5E5` chuyển sắc studio, thẻ sứ nổi `#FFFFFF → #F0F1EF`, nút Emerald-Pine gradient `#33634B → #244C38 → #193627`, đồng bộ vàng đồng `#8E743D`, và đổ bóng tiến cấp 5–7 lớp nhỏ mịn. |
| **D-008** | 2026-12-16 | Quy trình Nhật ký Quyết định Bắt buộc tại Gate 0 | `Active` | Tạo `DECISIONS.md`, ràng buộc trong `AGENTS.md`, `SKILL.md`, `QA_PROCESS.md` và kiểm tra tự động trong `validate-data.mjs`. |
| **D-009** | 2026-12-16 | Đồng bộ SSOT khôi phục MST công khai `QT01` (`0317883957`), Khóa hồi quy `0` cắt chuỗi & Đồng bộ tài liệu | `Active` | Đồng bộ `issue-groups.json` qua PR `ssot-sync` (`0317883957`), khóa `truncationBaselines = 0/0/0/0/0/0`, nâng kiểm tra `QT01` thành FAIL cứng và chuẩn hóa tài liệu theo `renderRichText.jsx` (không đổi UI `D-007`). |
| **D-010** | 2026-12-16 | Gỡ Hard-code Số liệu Sống React ↔ JSON, Bổ sung Mốc `CV 474 (09/06/2025)` & Khóa Kiểm tra Mốc Pháp lý | `Active` | Chuyển toàn bộ cấu hình Hero, Máy tính hộ, 3 Tầng đối tượng, `coverFacts`/danh mục Báo cáo, và mẫu Modal/Phiếu in A4 sang nạp 100% từ JSON SSOT; bổ sung mốc `CV 474/UBND` (`09/06/2025`), sửa `S3 → QT03`, thêm `'reports'` vào `validTabs` và khóa kiểm tra mốc pháp lý trong `audit-integrity.mjs` (giữ nguyên 100% thẩm mỹ `D-007`). |
| **D-011** | 2026-12-16 | Dọn sạch 100% Hard-code Miền B, Đồng bộ `zaloCardCanvas` về `D-007`, Thống nhất QA Policy Rules & Playbook Hai Miền | `Active` | Xóa sạch fallback viết cứng ở `src/`, đồng bộ `zaloCardCanvas` về bảng màu `D-007`, hợp nhất `scripts/policy-rules.mjs`, kiểm `.woff2` `@fontsource/lora` và xuất bản `docs/ARCHITECTURE_PLAYBOOK.md`. |
| **D-012** | 2026-12-16 | Hợp nhất 01 Nguồn Dòng thời gian (`stages` duy nhất, 0 `milestones`), Đọc Động `requiredTokens` & Đồng bộ 66 Từ cấm CI | `Active` | Bỏ mảng nhân đôi `timeline.milestones` khỏi `public/data/timeline.json`, gỡ khóa cứng `milestones.length === 6` ở `validate-data.mjs`, đọc `timeline.requiredTokens` động ở `audit-integrity.mjs` và đồng bộ đầy đủ 66 từ cấm/SSR/PII trong `scripts/policy-rules.mjs` (chỉ chạy CI, `0` PII vào `public/`/`dist/`). |
| **D-013** | 2026-12-16 | Chuẩn hóa Thuật ngữ Pháp lý Song ngữ (`v2.0.0`), Đối chiếu `TH03` (`11` dòng / `14` số HĐ) & Lưới chặn CI Mở rộng | `Active` | Đồng bộ bộ JSON từ Miền A qua PR `ssot-sync/*` theo quy chuẩn `v2.0.0` và kết quả đối chiếu `TH03` (`11` dòng ghi Có / `14` số hóa đơn / `575 tr đ` trên sao kê Vietcombank), dọn sạch thuật ngữ chưa chuẩn còn sót trong `src/` (`chủ hộ`, `AGM`, `statutory`, `CR-101`, IN HOA) và bổ sung lưới chặn thứ hai (`16` cụm tiếng lóng/thuật ngữ/`&nbsp;`) vào `scripts/policy-rules.mjs` (giữ nguyên `100%` giao diện `D-007`). |
| **D-014** | 2026-12-16 | Đồng bộ Đợt 1 (`33` mã ưu tiên + Thuật ngữ `v2.0.1` + `KL-06` & `TH03 v1.1.0`) | `Active` | Tái biên dịch Đợt 1, cập nhật nhãn UI và bổ sung 8 quy tắc chặn mới vào `scripts/policy-rules.mjs`. |
| **D-015** | 2026-12-16 | Cuốn chiếu Đợt 2A (`16` mã / `18` ô thuật ngữ `v2.0.1`) | `Active` | Làm sạch `133/133` mã về `0` lỗi thuật ngữ `v2.0.1`. |
| **D-016** | 2026-12-16 | Cuốn chiếu Đợt 2B (mở rộng `18` mã `verified < 120` ký tự) | `Active` | Toàn bộ `18/18` mã đạt `verified >= 249` ký tự. |
| **D-017** | 2026-12-16 | Cuốn chiếu Đợt 2C (`8` mã BT ngắn + `9` mã `Don_03_Thue`) | `Active` | `133/133` mã đạt `verified >= 120` ký tự và `21/21` `Don_03_Thue` hoàn chỉnh. |
| **D-018** | 2026-12-16 | Cuốn chiếu Đợt 2D (`PC03`, `PC07`, Mức 1 Phường, `BT06–07`) | `Active` | Hoàn tất `11/11` `Don_04_PC03`, `5/5` `Don_05_PC07`, Mức 1 Phường và `0/133` `col F < 100`. |
| **D-019** | 2026-12-16 | Cuốn chiếu Đợt 2E–2F (`113/113` mã `06` bộ đơn) | `Active` | Hoàn tất `183/183` lượt định tuyến của cả `06/06` bộ đơn. |
| **D-020** | 2026-12-16 | Cuốn chiếu Đợt 2G (`17` mã Nội bộ HNNCC cuối cùng) | `Active` | Đạt `133/133` mã sạch thuật ngữ `v2.0.1` và toàn văn đầy đủ. |
| **D-021** | 2026-12-17 | Hoàn thiện Giai đoạn 1.1 & Phát hành theo phạm vi `6/127` | `Active` | Áp dụng `publish-gate.mjs` fail-closed, duyệt `6` mã, giữ nguyên `127` mã, `sendApproved = 0`. |
| **D-022** | 2026-12-17 | Hậu kiểm sau phát hành & đối chiếu `e8b7165` | `Active` | Sửa thứ tự `R1–R5`, nhãn thuần Việt và thêm `--baseline-ref` vào `publish-gate.mjs`. |
| **D-023** | 2026-12-17 | Hợp nhất quy chuẩn `v3.0.0` & hồi quy `RT-01..RT-14` | `Active` | Nguồn quy tắc duy nhất `policy-rules.mjs`, `checkPhongToaStrict`, `checkEditorialHygieneV3` và bộ test `RT-01..RT-14`. |
| **D-024** | 2026-12-18 | Hậu kiểm độc lập & phạm vi tái sử dụng | `Active` | Phản biện độc lập, ghi lịch sử theo dự án/phiên bản và điều kiện dùng lại kết quả. |
| **D-025** | 2026-12-21 | Nghiệm thu Story B+ theo danh mục đích | `Active` | Tách kiểm thử mẫu, tích hợp riêng và phát hành. Xem ADR-013 và QA_PROCESS. |
| **D-026** | 2026-12-23 | Mở rộng `version-lock` lên 5 tệp chuẩn, đồng bộ Gate 0 & quy tắc giao tiếp (FE-04) | `Active` | Khóa 5 tệp chuẩn theo canonical manifest, hợp nhất kiểm tra + tăng phiên bản fail-closed so với base commit (`VL-01..VL-09`, không fallback `HEAD~1`), tích hợp quy tắc báo cáo 5–10 dòng trực tiếp tại `GEMINI.md` (`AGENTS.md` dẫn chiếu). |
| **D-027** | 2026-12-23 | FE-01: Kiểm định ngày lịch & trình tự thời gian Story B+ (lỗi 1–4), bàn giao lỗi 5–7 cho M03.2 | `Active` | Kiểm theo allowlist `ALLOWED_DATE_FORMATS` (`YYYY-MM-DD`/`DD/MM/YYYY`, mọi biến thể có chữ số ngoài 2 chuẩn đều FAIL) + tách riêng `ALLOWED_NON_DATE_LABELS`; kiểm `SOURCE_AFTER_AS_OF`, `EVENT_AFTER_AS_OF` (chỉ miễn bản ghi riêng cho `scheduled`), `MISSING_QUESTION_DATE`/`ANSWER_DATE`/`DELIVERY_DATE` (`ST-16..ST-19`); bàn giao lỗi 5–7 cho M03.2. |
| **D-028** | 2026-12-24 | FE-02: Cư dân đọc nhanh từ bản đã duyệt, tiến độ thật từ `0%`, liên kết sâu chỉ cho mã đã duyệt | `Active` | Tổng quan mở bằng tối đa 3 vấn đề đã duyệt; `#/bao-cao/<MÃ>` chỉ mở mã qua cổng biên tập; tìm không dấu; trường thiếu hiện trạng thái chờ. Thay một phần `D-005`. |
| **D-029** | 2026-12-24 | FE-05: Nội dung trang Tổng quan chưa duyệt nằm ngoài kho mã | `Active` | Bản công khai không chứa nội dung, mã định danh hay hash của gói chưa duyệt. Trang chủ dùng bố cục mới, chỉ hiện câu đã qua cổng biên tập, không mời ký. Mở đầu bằng `PB02`. Thay một phần `D-028`. |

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

### `D-005` — Kiến trúc 5 Tuyến & 09 Luật UI/UX (`Active`, thay một phần bởi `D-028`)
- **Phần đã thay (`D-028`):** thẻ 5 cột Tổng quan, vị trí Máy tính hộ ngay dưới Hero, chồng thẻ làm trang vào `#/bao-cao`, thanh tiến độ khởi đầu sẵn. Các phần còn lại giữ nguyên.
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

### `D-015` — Cuốn chiếu Đợt 2A: Làm sạch Triệt để 16 Mã (`18` ô) Còn Vướng Thuật ngữ `v2.0.1` trên Toàn bộ `133` Dòng (`Active`)
- **Bối cảnh:** Sau khi hợp nhất Đợt 1 (`D-014`, PR `#6`), rà soát phần tồn đọng cho thấy còn `16` mã ngoài Đợt 1 (`HN01`, `HN15`, `BT12`, `BT16`, `DT12`, `DT14`, `PB01`, `VH10`, `VH14`, `VH16`, `NH01`, `NH04`, `NH06`, `NH09`, `NH12`, `TH06` — `18` ô) vẫn còn dùng chữ `"hộ"` thay `"căn hộ"`/`"chủ sở hữu căn hộ"`, động từ nội bộ `"chốt"`/`"ngày chốt"`, hoặc `"mã con"`.
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Đồng bộ bộ JSON tái biên dịch từ Miền A cho **Đợt 2A** trên nhánh PR `ssot-sync/wave2a-terminology-cleanup` (`SSOT-Sync-Approved: true`), đưa toàn bộ `133/133` mã về **`0` lỗi thuật ngữ `v2.0.1`**.
  2. Giữ nguyên `GEMINI.md`, `skills/web_portal.md`, `version-lock.json` và chuyển tiếp `18` mã có ô `verified < 120` ký tự sang **Đợt 2B** sau khi người dùng rà soát mẫu Đợt 2A.

### `D-016` — Cuốn chiếu Đợt 2B: Viết Mở rộng Đầy đủ 18 Mã có Ô `verified` Ngắn (`< 120` ký tự) (`Active`)
- **Bối cảnh:** Sau khi hợp nhất Đợt 2A (`D-015`, PR `#7`), danh mục `100` mã ngoài Đợt 1 còn `18` mã có trường `verified` dưới `120` ký tự (`HN03`, `HN05`, `HN07`, `HS02`, `HS04`, `DT02`, `DT03`, `DT07`, `VH02–05`, `VH15`, `TH01`, `TH02`, `TH05`, `TH06`, `AT03`).
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Đồng bộ [`public/data/issue-groups.json`](./public/data/issue-groups.json) từ Miền A trên nhánh PR `ssot-sync/wave2b-expand-18-short-codes` (`SSOT-Sync-Approved: true`), mở rộng toàn bộ `18/18` mã trên đạt độ dài `verified >= 249` ký tự (`0/18` còn ngắn `< 120` ký tự; toàn bộ `133` mã giữ `0` lỗi thuật ngữ `v2.0.1`, chỉ còn `8` tóm tắt ngắn `BT05`, `BT10–BT16` `52–113` ký tự từ Đợt 1).
  2. Giữ nguyên `GEMINI.md`, `skills/web_portal.md` và `version-lock.json`.

### `D-017` — Cuốn chiếu Đợt 2C: Hoàn tất 8 Mã BT Ngắn Cuối cùng & Toàn bộ 9 Mã Còn lại của `Don_03_Thue` (17 Mã) (`Active`)
- **Bối cảnh:** Sau khi hợp nhất Đợt 2B (`D-016`, PR `#8`), danh mục `133` mã còn `8` mã `BT` tóm tắt ngắn `< 120` ký tự từ Đợt 1 (`BT05`, `BT10–BT16`) và `9` mã dạng điện tín/cần hoàn thiện của nhóm `Don_03_Thue` (`TH04`, `DT09`, `NH06`, `NH14`, `TH07`, `TH08`, `VH01`, `VH08`, `VH10`).
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Đồng bộ [`public/data/issue-groups.json`](./public/data/issue-groups.json) từ Miền A trên nhánh PR `ssot-sync/wave2c-don03-and-bt8` (`SSOT-Sync-Approved: true`), mở rộng trọn vẹn `17/17` mã trên: toàn bộ `133/133` mã đạt `verified >= 120` ký tự (`0/133` còn ngắn), toàn bộ `21/21` mã thuộc `Don_03_Thue` sạch thuật ngữ `v2.0.1` và đầy đủ câu chữ hoàn chỉnh, sẵn sàng soạn thảo `Đơn 03`.
  2. Giữ nguyên `GEMINI.md`, `skills/web_portal.md` và `version-lock.json`.

### `D-018` — Cuốn chiếu Đợt 2D: Hoàn tất 100% Đơn Công an (`PC03`, `PC07`), 100% Mức 1 Đơn Phường & Quét sạch Mã `col F < 100` ký tự (`18` Mã) (`Active`)
- **Bối cảnh:** Sau khi hợp nhất Đợt 2C (`D-017`, PR `#9`), nhóm `Don_03_Thue` đã hoàn thiện `21/21`, còn lại một số mã thuộc `Don_04_PC03`, `Don_05_PC07`, Mức `1` của `Don_01_Phuong` và `02` mã `col F < 100` ký tự trên `Don_02_SXD` (`BT06`, `BT07`).
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Đồng bộ [`public/data/issue-groups.json`](./public/data/issue-groups.json) từ Miền A trên nhánh PR `ssot-sync/wave2d-ca-phuong-sxd` (`SSOT-Sync-Approved: true`), mở rộng trọn vẹn `18` mã (`NH01`, `NH03`, `VH07`, `AT01`, `AT02`, `NS05`, `HN02`, `HN13`, `CQ01`, `CQ03`, `HS06`, `DT01`, `DT11`, `NH07`, `NH08`, `NH09`, `BT06`, `BT07`). Đưa **`Don_04_PC03` (`11/11`)**, **`Don_05_PC07` (`5/5`)**, **Mức `1` của `Don_01_Phuong` (`11/11`)** lên trạng thái sạch `100%` & văn phong đầy đủ, đồng thời đạt `0/133` mã còn `col F < 100` ký tự và `0/133` mã `verified < 120` ký tự.
  2. Giữ nguyên `GEMINI.md`, `skills/web_portal.md` và `version-lock.json`.

### `D-019` — Cuốn chiếu Đợt 2E–2F: Hoàn tất 100% Toàn bộ 06 Bộ Đơn (`113/113` Mã Kiến nghị / `183/183` Lượt Định tuyến — `31` Mã) (`Active`)
- **Bối cảnh:** Sau khi hợp nhất Đợt 2D (`D-018`, PR `#10`), còn lại `31` mã nằm trong nhóm đơn gửi cơ quan (`Don_01_Phuong` Mức 2, `Don_02_SXD` nhóm `NS`/hợp đồng/bảo trì còn lại, `Don_06_UBNDTP` `CQ05`) ở dạng câu chữ tóm tắt ngắn/điện tín.
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Đồng bộ [`public/data/issue-groups.json`](./public/data/issue-groups.json) từ Miền A trên nhánh PR `ssot-sync/wave2ef-all-6-petitions` (`SSOT-Sync-Approved: true`), hoàn tất trọn vẹn `31` mã (`QT06`, `QT07`, `HN04`, `HN06`, `HN08`, `HN11`, `HN12`, `HN15`, `CQ05`, `CQ06`, `BT17–19`, `BT23`, `DT04–06`, `DT10`, `DT14`, `VH06`, `NH11`, `NH12`, `AT05`, `NS01–04`, `NS06–09`). Đưa toàn bộ **`06/06` bộ đơn chính thức (`113/113` mã kiến nghị / `183/183` lượt định tuyến: `Don_01_Phuong` `44/44`, `Don_02_SXD` `93/93`, `Don_03_Thue` `21/21`, `Don_04_PC03` `11/11`, `Don_05_PC07` `5/5`, `Don_06_UBNDTP` `9/9`)** đạt **`100%` sạch thuật ngữ `v2.0.1` & toàn văn đầy đủ**; toàn kho `133` mã chỉ còn `17` mã Nội bộ HNNCC Mức `3` (chờ Đợt 2G tùy chọn).
  2. Giữ nguyên `GEMINI.md`, `skills/web_portal.md` và `version-lock.json`.

### `D-020` — Cuốn chiếu Đợt 2G (Đợt Cuối): Hoàn tất 17 Mã Nội bộ HNNCC Mức 3 — Đạt 100% Toàn kho `133/133` Mã Sạch & Toàn văn (`Active`)
- **Bối cảnh:** Sau khi hoàn tất `113/113` mã thuộc `06/06` bộ đơn ở Đợt 2E–2F (`D-019`), trong kho `133` mã chỉ còn `17` mã Nội bộ HNNCC Mức `3` cuối cùng chưa chuyển sang toàn văn đầy đủ (`HN09`, `HN10`, `HN14`, `BT20`, `BT21`, `BT22`, `DT08`, `DT12`, `DT13`, `VH09`, `VH11`, `VH12`, `VH13`, `VH14`, `VH16`, `NH10`, `AT04`).
- **Quyết định (giữ nguyên 100% giao diện & hành vi `D-007`):**
  1. Đồng bộ [`public/data/issue-groups.json`](./public/data/issue-groups.json) từ Miền A trên cùng nhánh PR `ssot-sync/wave2ef-all-6-petitions` (PR `#11`, gộp trọn Đợt `2E–2G` = `48` mã, `SSOT-Sync-Approved: true`), mở rộng trọn vẹn `17` mã Nội bộ cuối cùng này. Toàn kho **`133/133` mã (`130` gốc + `3` con; gồm `113/113` mã `06` đơn + `20/20` mã Nội bộ)** đạt **`100%` sạch thuật ngữ `v2.0.1` (`0` lỗi), `0/133` mã cột F `< 170` ký tự và `0/133` mã `verified < 171` ký tự**.
  2. Giữ nguyên `GEMINI.md`, `skills/web_portal.md` và `version-lock.json`.

### `D-021` — Hoàn thiện Giai đoạn 1.1 & Phát hành Website Có Điều kiện theo Phạm vi (`Active`)
- **Bối cảnh:** Sau khi nghiệm thu Giai đoạn 1.1 và tái kiểm chứng độc lập 28 sao kê HSBC (`74/50/4/3/18/6`), chủ sở hữu phê duyệt có điều kiện việc phát hành lên Website production (`main` → GitHub Pages) đúng trong phạm vi đã nghiệm thu: (1) cải tiến UI, responsive mobile `320–768 px` và thẻ Zalo; (2) 03 nhãn phân loại công khai mới; (3) 06 mã mẫu `PB02`, `BT08`, `NH04`, `TH01`, `TH03`, `TH05`; (4) dữ kiện HSBC `74/50/4/3` & `NH04A–C`/`NH05`; và (5) cổng kiểm soát phát hành fail-closed [`scripts/publish-gate.mjs`](./scripts/publish-gate.mjs) tách biệt hoàn toàn với phê duyệt gửi đơn (`Trang_thai_duyet_gui`: `0/133`, `--mode final` khóa cứng).
- **Quyết định (bảo toàn 100% `D-007`, font tự chủ, `community-fund.json` tắt & 127 mã còn lại):**
  1. Phát hành theo phạm vi đã duyệt trong `public/data/issue-groups.json`: 06 mã mẫu mang `editorialStatus: "approved"`, `publishApproved: true`, `allowPublish: true` (khớp `sourceHash` & `approvedContentHash`, `sendApproved: false`), còn **127/133 mã còn lại** giữ nguyên trạng thái chưa duyệt mới (`editorialStatus: "pending_editorial_migration"`, `publishApproved: false`, `allowPublish: false`, `releaseDisposition: "legacy_production_retained"`, khóa toàn vẹn bằng `legacyRetainedHash` so với nền `e8b7165`).
  2. Chuẩn hóa **03 nhãn công khai thống nhất** trên `VerificationHub.jsx`, `ReportsHub.jsx`, `RoadmapTab.jsx` và `reportDeckBuilder.js` (*Nội dung kiến nghị chính*, *Chứng cứ và thông tin bổ sung*, *Nội dung cần phối hợp xác minh*), hỗ trợ hiển thị bản tiếng Anh (`*En`) cho 06 mã mẫu mà không fallback sang chuỗi nội bộ; tự động co cỡ chữ trên `zaloCardCanvas.js` tránh cắt chữ thẻ Zalo VI/EN.
  3. Ghim `.dossier-panel` theo độ rộng khung nhìn (`container-type: inline-size` + `position: sticky; left: 0`) ở `<= 768px` (chỉ bảng dữ liệu cuộn ngang), chuyển `.mobile-bottom-bar` sang lưới 4 cột ở `<= 480px` (`min-height: 44px`), và chống tràn `.hero-search-pill` tại `320 px` VI/EN.
  4. Áp dụng cổng khóa phát hành fail-closed [`scripts/publish-gate.mjs`](./scripts/publish-gate.mjs) + 08 kịch bản kiểm thử [`scripts/test-publish-gate.mjs`](./scripts/test-publish-gate.mjs) vào [`scripts/validate-data.mjs`](./scripts/validate-data.mjs), [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs), [`.github/workflows/ci.yml`](./.github/workflows/ci.yml) và [`.github/workflows/deploy.yml`](./.github/workflows/deploy.yml) (cờ `--release` chặn cứng mọi bản nháp chưa duyệt, sửa lén sau duyệt hoặc rò rỉ nhãn/PII).

### `D-022` — Hậu kiểm Sau Phát hành: Sửa Thứ tự `R1–R5`, Nhãn UI Thuần Việt & Đối chiếu Thực tế `e8b7165` (`Active`)
- **Bối cảnh:** Hậu kiểm production tại `a8e29ea` cho thấy một số lỗi kỹ thuật hiển thị ở tầng `src/` (thẻ Tổng quan xếp `01–02–04–03–05` theo `reportCategories` thay vì `01–02–03–04–05`; nhãn `LỚP 01–04`, `QLVH`, `HNNCC`, `Mức 1–3`, `&` và nhãn ngày `phiên bản 15/12/2026` dễ gây nhầm ngày chốt chứng từ với ngày phát hành `17/12/2026`) và thiếu hàm đối chiếu thực tế `127` mã so với `e8b7165` trong `scripts/publish-gate.mjs`.
- **Quyết định (giữ nguyên 100% `D-007`, giữ nguyên `public/data/*.json` & chưa duyệt thêm `127` mã):**
  1. Sửa `src/App.jsx` sắp xếp `allReportDecks` đúng thứ tự `issueGroups.groups` (`R1..R5`), đổi `LỚP 01..04` thành `NHÓM 01..04` (`GROUP 01..04`), khai triển `QLVH` thành `phí quản lý vận hành`, đổi `&` sang `và` ở các chuỗi tiếng Việt trong `src/App.jsx`, và ghi rõ `dữ liệu chốt chứng từ 15/12/2026`.
  2. Sửa `src/components/VerificationHub.jsx` bỏ nhãn nội bộ `Mức 1..3 ·`, `HNNCC`, `phân tuyến đơn` sang ngôn ngữ cư dân thuần Việt.
  3. Bổ sung `auditAgainstBaseline` & cờ `--baseline-ref` vào [`scripts/publish-gate.mjs`](./scripts/publish-gate.mjs) và kịch bản thứ 9 vào [`scripts/test-publish-gate.mjs`](./scripts/test-publish-gate.mjs) xác nhận thực tế `123/127` mã giữ nguyên nội dung chính và `4/127` mã (`NH04A`, `NH04B`, `NH04C`, `NH05`) thay đổi chứng cứ Priority 0 so với `e8b7165`.

### `D-023` — Hợp nhất Quy chuẩn Biên tập `v3.0.0`, Khắc phục Regex `phong tỏa`, Bộ Kiểm thử Hồi quy `RT-01..RT-14` & Làm sạch Nhãn UI (`Active`)
- **Bối cảnh:** Rà soát gốc `G0.1` xác nhận hai nguyên nhân gây tái diễn lỗi văn phong: (1) biểu thức `PHONG_TOA_RE` vừa miễn trừ tiền tố `(?<!không dùng từ )` vừa bắt buộc hậu tố `tài khoản|quỹ|chi tiêu`, làm lọt câu tự nhắc `(không dùng từ phong tỏa)` tại `accountability.json`, `R3.actionNowVi` và `CQ03.action`, đồng thời lọt biến thể chèn từ đệm; (2) danh sách cấm bị nhân bản cục bộ ở `publish-gate.mjs` và `test-e2e-effectiveness.py`, trong khi `src/` còn dùng `&` tiếng Việt và nhãn kỹ thuật (`Verification Hub`, `kênh đơn`, `Khóa chống ủy quyền khống`, `Ranh giới chứng cứ`).
- **Quyết định (giữ nguyên `100%` giao diện `D-007`, giữ nguyên `public/data/*.json` và `public/config/*.json` theo khóa phạm vi chờ duyệt staging `G0.4`):**
  1. Nâng cấp [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs) làm nguồn chuẩn duy nhất Miền B: tách `checkPhongToaStrict` (`SELF_REMINDER_META_RE` quét trước trên bản thô + `SAFE_PHONG_TOA_BANK_STATE_RE` + `PHONG_TOA_DEMAND_RE` quét phần còn lại — chặn cả `RT-13` mixed-context và bảo toàn `NH01`), bổ sung `checkEditorialHygieneV3` (`L1` độ dài câu `55/80` từ, `L4` chống lặp `>= 12` từ, `SB01` câu khuôn mẫu rỗng, `L2` từ vựng công khai `v3.0.0`, `CL01` ký hiệu `&` tiếng Việt) và `GATE_FORBIDDEN_INTERNAL_LABELS`.
  2. Nâng cấp [`scripts/publish-gate.mjs`](./scripts/publish-gate.mjs), [`scripts/validate-data.mjs`](./scripts/validate-data.mjs), [`scripts/audit-integrity.mjs`](./scripts/audit-integrity.mjs) và [`scripts/test-e2e-effectiveness.py`](./scripts/test-e2e-effectiveness.py) đọc động toàn bộ quy tắc từ `policy-rules.mjs`, hỗ trợ `--data-dir` và `--strict-v3` để kiểm tra bản staging `G0.4`, giữ HARD FAIL tuyệt đối với PII, tài khoản thô, sai số liệu, toàn vẹn hash và yêu cầu phong tỏa trái quy chuẩn.
  3. Bổ sung bộ kiểm thử hồi quy `RT-01..RT-14` tại [`scripts/test-policy-regression.mjs`](./scripts/test-policy-regression.mjs) và gắn vào `npm run test:all` trong [`package.json`](./package.json).
  4. Chuẩn hóa nhãn thuần Việt (thay `&` bằng `và`, đổi `kênh đơn` → `nhóm kiến nghị`, `Verification Hub` → `Verification Archive`, `Khóa chống ủy quyền khống` → `Giới hạn đại diện khi vắng mặt và không ủy quyền`, `Ranh giới chứng cứ` → `Phạm vi chứng từ và nội dung cần làm rõ`, bỏ chữ IN HOA toàn câu ở `App.jsx L846`) trên 07 tệp `src/`, bổ sung `data-testid` cho E2E.


### `D-024` — Hậu kiểm độc lập và phạm vi tái sử dụng (`Active`)

Ngày 18/12/2026, chủ dự án cho phép Audit Manager phản biện cả đề xuất của chủ dự án. Áp dụng cùng tiêu chuẩn chứng cứ cho mọi người đề xuất. Khi bất đồng, ghi căn cứ, tác động và phương án kiểm chứng trong phần đánh giá của PR. Việc phê duyệt không tự xác nhận một nhận định thực tế.

Ghi lịch sử theo dự án, phiên bản và phép kiểm. Chỉ dùng lại kết quả có căn cứ còn hiệu lực trong cùng dự án. Không bỏ qua các cổng CI và duyệt phát hành bắt buộc. Quy trình chi tiết nằm tại [QA_PROCESS.md](./QA_PROCESS.md). Quyết định này bổ sung các quy tắc hiện hành, giữ nguyên quyền phê duyệt và phạm vi dữ liệu công khai.

### `D-025` — Ghi quyết định và nghiệm thu đúng phiên bản (21/12/2026)

**Bối cảnh.** Sau [PR #17](https://github.com/theartofnoting/portal/pull/17), kết quả thử cùng số lượng hồ sơ bị dùng để suy ra khả năng tích hợp. Hai bộ tám mã chỉ trùng ba mã. Cùng một gói Story qua kiểm tra với danh mục trong kho nhưng gặp ba lỗi nhãn khi đổi danh mục đích.

**Quy trình có hiệu lực.** Manager ghi mục tiêu, bằng chứng trái chiều, nguyên nhân, người xử lý, phép thử và điều kiện dừng trong kho trước khi bàn giao. Mỗi kết luận phải chỉ rõ phiên bản và phạm vi đã kiểm. Quyết định này bổ sung D-024, giữ nguyên các khóa D-021–023.

**Lựa chọn kỹ thuật trình duyệt.** [ADR-013](docs/ADR.md#adr-013) yêu cầu kiểm hai tập mã độc lập và ghép Story với đúng danh mục. Giữ kiểm tra nhãn nghiêm ngặt. Giao bên xuất xử lý sai lệch tại nguồn. [Quy trình nghiệm thu](QA_PROCESS.md#story-integration) quy định người nhận việc và bằng chứng cần trả.

**Giới hạn.** Trạng thái Active chỉ áp dụng cho việc ghi và kiểm chứng quyết định. Chưa cấp quyền đồng bộ dữ liệu, thay phạm vi công khai, mở chế độ xem riêng trên website hoặc phát hành. Nếu đổi danh mục, dữ liệu, quyền xem hay mã chuyển đổi, mở lại phần kiểm tra bị ảnh hưởng.

### `D-026` — Mở rộng `version-lock` lên 5 tệp chuẩn, đồng bộ Gate 0 & quy tắc giao tiếp (23/12/2026)

- **Bối cảnh.** Kiểm tra FE-04 tại `8370ac5` phát hiện `version-lock.json` mới khóa 2 tệp (`GEMINI.md`, `skills/web_portal.md`), danh sách khóa bị phân tán giữa `audit-integrity.mjs` và `check-scope-gate.mjs`, Gate 0 trong `validate-data.mjs` chưa kiểm `version-lock.json`, và các tài liệu quản trị còn lệch tham chiếu (`D-001..D-011`, `L-001..L-007`, `ADR-001..ADR-012`, `TC-W01..TC-W10/13`, `milestones`).
- **Quyết định (`Active`):**
  1. Mở rộng `version-lock.json` lên đúng **5 tệp chuẩn** theo canonical manifest: `GEMINI.md`, `AGENTS.md`, `skills/web_portal.md`, `DECISIONS.md`, `docs/ARCHITECTURE_PLAYBOOK.md` (`QA_PROCESS.md` cập nhật đồng bộ quy trình nhưng không thay thế `DECISIONS.md`).
  2. Hợp nhất `VERSION_LOCK_META`, `VERSION_LOCK_FILES`, `VERSION_LOCK_HEADER_RE`, `verifyVersionLock()` và kiểm tra tăng phiên bản so với base commit (`compareSemver()`, `verifyVersionBumpAgainstBase()`) vào [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs) làm nguồn duy nhất cho Gate 0 (`validate-data.mjs`), Group 7.4 (`audit-integrity.mjs`) và `check-scope-gate.mjs` (`--pr`, bỏ fallback `HEAD~1`, fail-closed khi thiếu base ref hoặc base/HEAD `version-lock.json` thiếu, JSON lỗi, sai cấu trúc).
  3. Bổ sung bộ kiểm thử âm và dương (`VL-01..VL-09`) trong [`scripts/test-policy-regression.mjs`](./scripts/test-policy-regression.mjs) bao phủ hash, version/date header, thiếu tệp, đường dẫn sai/`..`/tệp lạ, sai metadata/nguồn quy tắc, bắt buộc tăng phiên bản, fail-closed base lock, PR nhiều commit và thiếu base ref.
  4. Tích hợp quy tắc giao tiếp bắt buộc (báo cáo tối đa 5–10 dòng) trực tiếp vào [`GEMINI.md`](./GEMINI.md) (Mục 1.7), [`AGENTS.md`](./AGENTS.md) dẫn chiếu để tránh trùng lặp. Ghi nhận kiến trúc tại [`ADR-014`](./docs/ADR.md#adr-014) và bài học [`L-009`](./LEARN.md).
- **Giới hạn.** Không thay đổi `public/data/`, `public/config/`, quyền preview/publish/send hay schema Story B+. Phạm vi công khai giữ nguyên `6/127`, `sendApproved = 0`.

### `D-027` — FE-01: Kiểm định ngày lịch & trình tự thời gian Story B+ (23/12/2026)

- **Bối cảnh.** Kiểm toán `src/utils/storyAdapter.js` phát hiện `sources[].docDate` và `records[].dateLabel` chưa kiểm ngày lịch tồn tại, chưa so thứ tự ngày phản hồi/giao hồ sơ với `root.asOf` và ngày hỏi, và mới chỉ so `asOf` theo chuỗi `YYYY-MM-DD`.
- **Quyết định (`Active`, giữ nguyên schema `bplus.private.1`):**
  1. Chuyển `parseFullCalendarDate()` sang **kiểm tra theo allowlist**: chỉ chấp nhận 2 định dạng chuẩn `ALLOWED_DATE_FORMATS` (`YYYY-MM-DD`, `DD/MM/YYYY`); tách riêng nhãn văn bản hợp đồng `ALLOWED_NON_DATE_LABELS` (`Chưa rõ`, `Chưa xác định`, `Không ghi ngày`, `Không rõ ngày`, `Đang cập nhật`, `Không áp dụng`); mọi chuỗi có chữ số ngoài 2 chuẩn đều FAIL (`INVALID_CALENDAR_DATE`). Kết hợp kiểm `SOURCE_AFTER_AS_OF`, `EVENT_AFTER_AS_OF` (**chỉ miễn cho bản ghi dùng riêng cho `delivery === 'scheduled'`**), `MISSING_QUESTION_DATE`, `MISSING_ANSWER_DATE`, `MISSING_DELIVERY_DATE` (miễn `scheduled`), `ANSWER_AFTER_AS_OF`, `DELIVERY_AFTER_AS_OF` (miễn `scheduled`), `ANSWER_BEFORE_QUESTION`, `DELIVERY_BEFORE_QUESTION`, và chặn trùng `asOf` ở cả `YYYY-MM-DD` lẫn `DD/MM/YYYY`.
  2. Bổ sung `ST-16..ST-19` trong [`scripts/test-story-integration.mjs`](./scripts/test-story-integration.mjs) bao gồm kiểm thử tổ hợp tự sinh các biến thể dấu phân cách, độ dài chữ số, ngày không đầy đủ, timestamp, ngày lịch không tồn tại và nhãn văn bản hợp đồng.
  3. **Bàn giao M03.2 / Miền A cho lỗi 5–7 (`REQUIRES_DOMAIN_A_CONTRACT`, chưa sửa schema):**
     - **Lỗi 5 (15 triệu vs 150 triệu):** cần trường cấu trúc trên `figures[]` như `numericValue`, `unit`, `currency`, `sourceExcerptId` để đối chiếu giá trị với chứng cứ gốc.
     - **Lỗi 6 (dự toán trước VAT → đã thanh toán sau VAT):** cần trường cấu trúc trên `figures[]` như `amountStage` (`estimate`/`invoiced`/`paid`), `taxBasis` (`pre_vat`/`post_vat`/`vat_exempt`), `period`.
     - **Lỗi 7 (đã trả lời nhưng nội dung ghi chưa nhận):** cần trường cờ cấu trúc trên `requests[]` như `responseReceiptStatus` (`received`/`not_received`/`unconfirmed`) hoặc chuẩn hóa song ánh giữa `answer`/`delivery` và mã kết quả thay vì regex trên `result`.
- **Giới hạn.** Chưa đổi schema `bplus.private.1`, chưa sửa `public/data/`, `public/config/`, giữ nguyên `6/127` và `sendApproved = 0`.

### `D-028` — FE-02: Hành trình đọc nhanh cho cư dân (24/12/2026)

- **Bối cảnh.** Trang Tổng quan mở bằng số liệu tổng hợp và thư mục chủ đề. Người đọc phải biết mã hồ sơ hoặc qua nhiều lớp mới tới một vấn đề cụ thể. Thanh tiến độ báo sẵn `12%` khi người dùng chưa làm việc nào.
- **Quyết định (`Active`, Master duyệt hướng bố cục ngày 24/12/2026):**
  1. **Tổng quan** mở bằng tối đa 3 vấn đề đã duyệt, mỗi chủ đề một vấn đề trước, theo thứ tự danh mục. Tiếp theo là ô tìm, việc cần làm, Máy tính hộ và 5 chủ đề. Bốn lớp số liệu cùng ba góc nhìn nằm trong khối mở rộng, giữ nguyên câu chữ.
  2. **Báo cáo** có trang vào là danh sách vấn đề đã duyệt, lọc theo chủ đề. Báo cáo `R1..R5`, Lightbox 5 trang và ảnh Zalo giữ nguyên.
  3. **Trang vấn đề** `#/bao-cao/<MÃ>` nêu điều cần làm rõ, đề nghị và ảnh hưởng. Chứng cứ, phản hồi và theo dõi kiến nghị mở khi bấm. Từ Tổng quan tới chứng cứ là 2 lần bấm.
  4. **Nguồn nội dung** chỉ là trường đã duyệt trong `issue-groups.json`. Mã phải đạt đủ `editorialStatus = approved`, `allowPublish` và `publishApproved`. Trường chưa có nội dung duyệt hiện "Chưa có nội dung được duyệt." Không viết mã, câu chuyện hay ảnh hưởng vào React.
  5. **Liên kết sâu** tới mã chưa duyệt hoặc không tồn tại trả về danh sách với cùng một thông báo chung, xóa mã khỏi địa chỉ và không cho biết mã có tồn tại hay không. Phiên xem riêng không dùng tuyến đọc nhanh.
  6. **Tiến độ** bắt đầu ở `0%` và chỉ tăng theo việc người dùng đánh dấu.
  7. **Tìm kiếm** không phân biệt dấu ở cả hai chế độ đọc. Thông báo nổi không chặn thao tác.
- **Thay thế.** Thay phần bố cục Tổng quan, trang vào Báo cáo và tiến độ khởi đầu sẵn của `D-005`. Giữ 5 tuyến, `D-007`, `D-003`, `D-004` và các luật còn lại.
- **Giới hạn.** Không sửa `public/`. Giữ phạm vi `6/127` và `sendApproved = 0`. Trường "Ảnh hưởng đến cư dân" và "Phản hồi" chờ Miền A giao nội dung đã duyệt.
- **Kiểm chứng.** `FE-U11..FE-U14`, `TC-W01`, `TC-W03`, `TC-W15..TC-W18`. Xem [ADR-016](./docs/ADR.md#adr-016).

### `D-029` — FE-05: Tách nội dung chưa duyệt khỏi bản công khai (24/12/2026)

- **Bối cảnh.** Một bản nháp đã đặt nội dung chưa duyệt trong `public/data` rồi ẩn bằng cờ dựng. Tệp tĩnh vẫn chứa nguyên văn. Hash của hồ sơ gốc cũng không chứng minh câu chữ đúng.
- **Quyết định (`Active`, Master duyệt ngày 25/12/2026 06:09 giờ Việt Nam):**
  1. Gói nội dung và trang xem riêng nằm ngoài kho mã. `vite.config.js` chỉ có gói rỗng. Chỉ `scripts/build-private-overview.mjs` nhận gói thật.
  2. Mỗi câu, kể cả nhãn và nút, có vị trí, loại, phiên bản, hash câu chữ, quyền kênh và nguồn riêng. Thiếu một câu thì không dựng trang.
  3. Mọi con số phải khớp dữ kiện có kiểu, và dữ kiện phải có trong đoạn trích nguồn.
  4. Gói không được mang trạng thái duyệt. Chủ nguồn, AM và người duyệt phát hành xác nhận ở tệp riêng, ba người khác nhau, đúng phiên bản. Kết quả chỉ để báo cáo.
  5. Trang chủ không mời ký phiếu và không suy ra phần sở hữu quỹ của từng căn hộ.
  6. Khi không có gói riêng, trang chủ vẫn dùng bố cục mới (`PublicOverview.jsx`). Mọi câu về tòa nhà lấy từ `getQuickRead`, tối đa 3 mã theo `D-028`. Khối số liệu tổng hợp, ba góc nhìn và số liệu chủ đề chưa có trạng thái duyệt nên không hiện ở trang chủ công khai. Điểm này thay câu "Bốn lớp số liệu cùng ba góc nhìn nằm trong khối mở rộng" của `D-028`. Thứ tự ưu tiên ở `src/homeOrder.js`, hiện là `PB02`, chỉ chứa mã. Mã mất quyền biên tập thì mã đã duyệt kế tiếp lên thay. Dữ liệu gốc giữ nguyên.
  7. Lệnh dựng riêng chỉ ghi vào thư mục mới hoặc rỗng và không xóa gì.
  8. Cổng phát hành không dựa vào dấu hiệu gói riêng. Tệp và trường JSON lạ bị từ chối theo `scripts/public-assets.snapshot.json`, và mọi tệp dựng phải trùng từng byte với bản dựng lại sạch. Đổi ảnh chụp cấu trúc phải được duyệt cùng dữ liệu.
- **Giới hạn.** Quyết định này không duyệt câu nào trong gói riêng và không mở quyền gửi. Kiểm máy không chứng minh ý nghĩa câu văn. Tệp xác nhận JSON không chứng minh danh tính người ký. Không sửa `public/`. Giữ phạm vi `6/127`, `sendApproved = 0`, 5 tuyến và `D-007`.
- **Kiểm chứng.** `OP-01` đến `OP-10`, `FE-U03`, `FE-U12`, `TC-W01`, `TC-W02`, `TC-W14`, `scripts/check-dist-isolation.mjs`, `scripts/test-overview-isolation.py`. Quy ước phát hành và lệnh chạy lại ở [QA_PROCESS.md](./QA_PROCESS.md).
