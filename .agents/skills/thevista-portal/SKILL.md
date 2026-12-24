---
name: thevista-portal
description: >-
  Use this skill whenever inspecting, modifying, styling, or releasing the The Vista An Phu resident portal
  in theartofnoting/portal. Enforces Gate 0 (read & log design/product decisions in DECISIONS.md; ask before overriding locked Architectural Platinum #E5E5E5 & Heritage Emerald Light default, Obsidian/Gold Dark option, DESIGN.md tokens, or SSOT JSON),
  reads AGENTS.md, DECISIONS.md, DESIGN.md and LEARN.md, enforces 9 UX Laws, gradients and 4-7 layer progressive shadows, and executes all 7 QA gates through visual sign-off.
---

# Quy trình Vận hành Chuẩn — `thevista-portal`

## Bước 1 · Đọc & Ghi Nhật ký Quyết định Trước khi Sửa (Gate 0)

1. Đọc [AGENTS.md](../../../AGENTS.md), [docs/ARCHITECTURE_PLAYBOOK.md](../../../docs/ARCHITECTURE_PLAYBOOK.md), [DECISIONS.md](../../../DECISIONS.md), [DESIGN.md](../../../DESIGN.md) và [LEARN.md](../../../LEARN.md) tại thư mục gốc `portal/`.
2. Đối chiếu yêu cầu hiện tại với danh sách **Quyết định Đã Khóa** (`D-001`..`D-026`):
   - **Theme mặc định là *Architectural Platinum & Heritage Emerald (`light`)* (`D-007`):** `localStorage` key `vista_theme`, nền `#E5E5E5` với chuyển sắc studio dịu, thẻ sứ nổi `#FFFFFF → #F0F1EF`, mực `#1C211E`, nhấn **Heritage Emerald-Pine** `#244C38` (`#33634B → #244C38 → #193627` trên `.btn-primary`), rêu than `#2B3B32`, đồng thau `#8E743D`, chip dịu `#DFEAE2`.
   - **Dark Mode (`[data-theme="dark"]`):** giữ bảng màu *Obsidian & Gold* (`#0B0C0F` / `#13151A` / `#181B22` + Vàng `#F2C437`) khi người dùng chủ động bật công tắc giao diện.
   - **Logo, Gradients & Đổ bóng Đa tầng 4–7 lớp:** Wordmark chữ serif `Lora 500` thuần túy (*The Vista An Phú*, không icon); nút chính có gradient + viền sáng trên/dưới + `font-weight: 500`; đổ bóng ghép **4–7 lớp nhỏ tiến cấp** (`--shadow-xs/sm/md/btn-primary`) kèm bóng lõm `--shadow-inset` cho input/track.
   - **09 Luật UI/UX & Bố cục 5 Tuyến:** Giữ 5 hash routes (`#/tong-quan`, `#/bao-cao(/R1..R5)`, `#/lo-trinh`, `#/hanh-dong`, `#/kiem-chung`), Tổng quan mở bằng tối đa 3 vấn đề đã duyệt, `#/bao-cao/<MÃ>` chỉ cho mã qua cổng biên tập (`D-028`), Von Restorff `A2` duy nhất `.btn-primary` trong danh sách việc, vùng chạm `>= 44×44px` + bottom bar di động, Peak-End 5/5 & SHA-256, và giọng điệu điềm tĩnh chuẩn mực.
   - **Zero-Hardcode 100% (`D-010` & `D-011`):** Mọi số liệu sống, tên dự án, niên hạn, tổng số liệu, mã mẫu, bảng màu Zalo PNG (`D-007`) và tiền tố CSV đều đọc động từ `public/config/*.json` & `public/data/*.json` — không hard-code trong `src/`.
3. **Quy tắc Ghi Log & Hỏi-Trước-Khi-Ghi-Đè (`D-008`):**
   - Mọi thay đổi được người dùng chốt hoặc bác bỏ phải **append thành mục `D-XXX` trong `DECISIONS.md`** (và gắn `Superseded by D-XXX` cho mục cũ), rồi đồng bộ `DESIGN.md`, `AGENTS.md`, `SKILL.md` và kiểm tra tự động.
   - Nếu một thay đổi chưa có sự đồng ý chạm tới quyết định `Active`, dừng lại hỏi người dùng trước khi sửa mã.

## Bước 2 · Thực thi Đúng Ranh giới Kiến trúc

- Không chỉnh sửa thủ công `public/data/*.json` hoặc `public/config/*.json` từ tầng Frontend (`npm run check:scope` bắt buộc PASS).
- Không dùng thư viện ngoài / CDN; giữ self-hosted `@fontsource/lora` + `@fontsource/be-vietnam-pro`, 0 `dangerouslySetInnerHTML`, 0 `.innerHTML`, và giữ đồng bộ quy tắc kiểm toán tại `scripts/policy-rules.mjs`.
- Bảo đảm các thành phần (thư mục 5 thẻ, chồng thẻ 4:5, Lightbox story, Serpentine, checklist hành động, Kho tra cứu) hỗ trợ hài hòa cả *Architectural Platinum Light* lẫn *Obsidian Gold Dark*.

## Bước 3 · Chạy Đủ 7 Cổng Kiểm soát trước Khi Bàn giao ([QA_PROCESS.md](../../../QA_PROCESS.md))

```bash
npm run check:scope
npm run build:standalone
E2E_ARTIFACT_DIR=/tmp/vista-qa npm run test:e2e
```

1. **Gate 0**: Đủ tệp quản trị gồm `DECISIONS.md`, `docs/ARCHITECTURE_PLAYBOOK.md` và tuân thủ mọi quyết định `Active`.
2. **Gate 1–4 (`npm run build:standalone`)**: Security/CSP, Schema, 133/133 Zero-PII/Anti-Spin (`scripts/policy-rules.mjs`), Production & Standalone HTML (kèm đủ font `Lora` + `Be Vietnam Pro` `.woff2` nhúng cục bộ).
3. **Gate 5 (`npm run test:e2e`)**: Đạt 100% `20/20` kịch bản (`TC-W01..TC-W14` + `TC-G01..TC-G06` — tràn ngang 3 kích thước, điều hướng 390px + bottom bar, hình học Serpentine, font `Lora` + `Be Vietnam Pro`, bản offline `file://`, Fitts `>= 44px`, Von Restorff `A2`, Peak-End 5/5, và hợp đồng `#E5E5E5` Platinum Light + gradients + 4–7 lớp shadows + Obsidian/Gold Dark).
4. **Gate 6**: Mở xem trực tiếp ảnh chụp màn hình **Light Mode (mặc định)**, **Dark Mode**, **Mobile `390px`** và **Ảnh Zalo 4:5 PNG** trước khi xác nhận hoàn thành.

## Hậu kiểm độc lập (D-024)

Kiểm cả giả định của chủ dự án. Tra lịch sử PR theo đúng dự án và phiên bản, dẫn bằng chứng, ghi phần cần kiểm lại và phần được dùng lại theo [QA_PROCESS.md](../../../QA_PROCESS.md). Không tự miễn cổng phát hành.

## Story B+ (D-025)

Đọc [ADR-013](../../../docs/ADR.md#adr-013) và [bảng giao việc](../../../QA_PROCESS.md#story-integration). FE chạy hồi quy bằng dữ liệu giả. Người được quyền xem kiểm gói thật riêng. Báo kết quả theo từng phiên bản, ghi rõ bước bị chặn và đầu mối xử lý.
