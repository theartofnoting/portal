<!-- version: v1.0.0 | updated: 2026-12-23 | domain: web-portal-public | master: github:theartofnoting/portal -->
# AGENTS.md — Quy tắc Bắt buộc cho Mọi Agent trên `theartofnoting/portal`

> **Tệp quy tắc luôn bật (Always-On Workspace Rule).** Mọi agent khi làm việc trong kho mã `portal` bắt buộc đọc và tuân thủ tài liệu này **cùng với [docs/ARCHITECTURE_PLAYBOOK.md](./docs/ARCHITECTURE_PLAYBOOK.md), [DECISIONS.md](./DECISIONS.md), [DESIGN.md](./DESIGN.md) và [LEARN.md](./LEARN.md)** **trước khi chỉnh sửa bất kỳ tệp nào**.

---

## 1. Gate 0 — Khóa Quyết định Đã Chốt & Nhật ký Quyết định (Hỏi & Ghi Log Bắt buộc)

Những quyết định sau đã được người dùng trực tiếp rà soát và chốt chính thức (`D-001`..`D-026` tại [DECISIONS.md](./DECISIONS.md)). **TUYỆT ĐỐI KHÔNG** tự ý thay đổi, ghi đè hoặc đánh đổi chúng nếu chưa hỏi và nhận được sự đồng ý rõ ràng của người dùng:

1. **Giao diện mặc định (Default Theme) là *Architectural Platinum & Heritage Emerald (`light`)* (`D-007`):**
   - `localStorage` key `vista_theme`, mặc định `'light'` (trên cả desktop & mobile khi người dùng truy cập lần đầu).
   - Bảng màu Light Mode chuẩn ([DESIGN.md](./DESIGN.md)):
     - Nền đá kiến trúc `#E5E5E5` (`--bg`) kèm hào quang & chuyển sắc studio (`--bg-gradient`) · Bề mặt trung tính `#DCDEDC` (`--surface`) · Rãnh phụ `#D3D6D3` (`--subtle`)
     - Thẻ sứ nổi `#F8F8F7` (`--card`) với gradient `#FFFFFF → #F7F7F5 → #F0F1EF` (`--card-bg`)
     - Đường kẻ mảnh `rgba(28,33,30,0.11)` (`--border`) · Viền input `rgba(28,33,30,0.22)` (`--border-strong`)
     - Chữ chính `#1C211E` (`--ink`) · Chữ phụ `#4C534F` (`--secondary`) · Chữ mờ `#6C7470` (`--muted`)
     - Màu nhấn **Heritage Emerald-Pine** `#244C38` (`--accent`) · Rêu than `#2B3B32` · Nền chip dịu `#DFEAE2` (`--accent-soft`)
     - Điểm nhấn phụ tiết chế: Đồng thau dịu `#8E743D` (`--bronze`), Đỏ đất dịu `#96433A` (`--terracotta`)
   - Mặt chồng thẻ 4:5 và Lightbox ở Light Mode dùng mặt thẻ sứ gradient `#F9F9F8` (`#FFFFFF → #F7F7F5 → #EEEFED`) + lớp lót `#E8EAE8 → #D9DDD9` + hộp số liệu `#ECEEEA → #E3E6E2`, **không** ép nền đen khi đang ở Light Mode và **không** gắn thanh màu gắt hay nút tròn đen đè góc thẻ.
2. **Giao diện tối (`[data-theme="dark"]`) tùy chọn là *Obsidian & Gold* (`D-003`):**
   - Khi người dùng bấm nút đổi giao diện, chuyển sang Obsidian `#0B0C0F` / Surface `#13151A` / Card `#181B22` + Vàng kim `#F2C437` (chữ trên nút `#14120A`). Tuyệt đối **không** đặt Dark Mode làm mặc định.
   - Chế độ in A4 (`@media print`) luôn ép nền trắng `#FFFFFF` / xóa ảnh gradient / chữ đen `#111827` / điểm nhấn `#244C38` và ẩn thanh điều hướng di động đáy màn hình bất kể đang chọn Light hay Dark Mode.
3. **Wordmark thuần túy, Gradients tinh tế & Đổ bóng Đa tầng 5–7 lớp (`D-004`, `D-007`):**
   - Logo trên header chỉ dùng chữ serif thuần túy **`The Vista An Phú`** bằng **`Lora` `500`** (`22px`, `-0.025em`) — **cấm** gắn icon lá hay ô vuông viết tắt `VA`.
   - Nút chính (`.btn-primary`) dùng `font-weight: 500`, nền chuyển sắc (`linear-gradient(165deg, #33634B 0%, #244C38 52%, #193627 100%)`) kết hợp viền sáng mép trên + dưới và bóng đa tầng 6 lớp; **cấm** nút đặc phẳng lì 1 màu gắt hoặc `font-weight: 800`.
   - Mọi độ nổi (`--shadow-xs`, `--shadow-sm`, `--shadow-md`, `--shadow-btn-primary`) phải ghép **4–7 lớp bóng nhỏ tiến cấp** kết hợp bóng lõm `--shadow-inset` cho input/track (tuyệt đối tránh một lớp bóng lớn giả tạo — xem [DESIGN.md](./DESIGN.md#2-nguyên-tắc-đổ-bóng-đa-tầng-progressive-multi-layered-shadows)).
4. **Tuân thủ 09 Nguyên tắc UI/UX & Bố cục Ngăn nắp 5 Tuyến (`D-005`):**
   - Giữ cấu trúc 5 hash routes (`#/tong-quan`, `#/bao-cao(/R1..R5)`, `#/lo-trinh`, `#/hanh-dong`, `#/kiem-chung`), thẻ thư mục 5 cột `01`–`05` trên Tổng quan, thanh tìm kiếm 50px + Máy tính hộ tức thì, Chồng thẻ 5 trang + Lightbox thanh tiến độ 5 đoạn, Lộ trình + thanh 75% + Serpentine từng hàng không đè chữ, **duy nhất 1 nút chính `A2`** trên `#/hanh-dong` (Von Restorff) kèm Peak-End 5/5 + ô tích `>= 44×44px` (Fitts) + thanh chạm di động đáy màn hình, và lọc 8 chip gọn nhẹ (không lặp dropdown) ở Kho 133 dòng.
5. **Giọng điệu, Typography tự chủ & An toàn Dữ liệu:**
   - Văn phong điềm tĩnh, trung tính, viết hoa đầu câu chuẩn mực — **không** viết khẩu hiệu IN HOA TOÀN BỘ, **không** dùng từ ngữ quy kết sớm hay thuật ngữ thuộc dự án khác.
   - 100% Static SPA, **Zero-PII**, **Zero-CDN**, CSP khép kín, font tự chủ **`@fontsource/lora`** + **`@fontsource/be-vietnam-pro`** (cấm `Georgia`), và **không sửa tay** `public/data/*.json` từ tầng Frontend.

**Quy trình Gate 0 trước khi sửa mã (`D-008`):**
- Đọc [DECISIONS.md](./DECISIONS.md) để nắm rõ toàn bộ quyết định `Active`, `Rejected` và `Superseded`.
- Liệt kê phần thuộc phạm vi yêu cầu (in-scope) vs phần đã khóa (locked).
- Nếu một phương án đề xuất làm thay đổi bất kỳ mục nào trong danh sách **Khóa Quyết định** ở trên, **dừng lại và hỏi người dùng** trước khi thực thi.
- Mỗi khi người dùng chốt thay đổi thiết kế hoặc quy trình mới, **bắt buộc ghi mục `D-XXX` mới vào [DECISIONS.md](./DECISIONS.md)** (và đánh dấu `Superseded` mục cũ), rồi đồng bộ vào `DESIGN.md`, `AGENTS.md`, `SKILL.md` và kiểm tra tự động trước khi sửa mã.

---

## 2. Quy trình Kiểm thử & Học hỏi Bắt buộc

- Đọc [DECISIONS.md](./DECISIONS.md), [DESIGN.md](./DESIGN.md) và [LEARN.md](./LEARN.md) để bảo toàn thẩm mỹ Architectural Platinum / Obsidian và tránh lặp lại lỗi đã xảy ra (`L-001`..`L-009`).
- Thực thi theo runbook tại [.agents/skills/thevista-portal/SKILL.md](./.agents/skills/thevista-portal/SKILL.md) và vượt qua toàn bộ **07 cổng (Gate 0 → Gate 6)** trong [QA_PROCESS.md](./QA_PROCESS.md) trước khi báo cáo hoàn thành (bao gồm khóa `version-lock.json` cho đủ 5 tệp chuẩn tại Gate 0).

## 3. Phản biện độc lập (D-024)

Audit Manager đánh giá cả đề xuất của chủ dự án theo [quy trình hậu kiểm](./QA_PROCESS.md). Nêu bằng chứng trái chiều và điều kiện mở lại. Không thay thế quyết định của chủ dự án hoặc tự bỏ qua kiểm thử.

## 4. Giao việc tích hợp (D-025)

Bắt đầu với [bảng nghiệm thu](QA_PROCESS.md#story-integration). Ghi phiên bản, phạm vi và điều kiện dừng. Khi đổi thiết kế hoặc quy trình, cập nhật DECISIONS, ADR liên quan, LEARN và phép thử trong cùng PR. Phân biệt quyết định đã chốt với đề xuất chờ duyệt. Không giao FE xác minh hồ sơ riêng.

## 5. Quy tắc giao tiếp bắt buộc

- Báo cáo tối đa **5–10 dòng**, trừ khi được yêu cầu phân tích sâu.
- Ưu tiên deliverable, vấn đề, giải pháp và kết quả nghiệm thu.
- Không lặp lại context, kế hoạch hoặc quyết định đã duyệt.
- Tự xử lý vấn đề trong phạm vi được giao.
- Chỉ hỏi khi có blocker thực sự hoặc quyết định vượt thẩm quyền.
- Nội dung kỹ thuật chi tiết ghi vào tài liệu quản trị và PR.
