# Kiến trúc The Vista An Phú Resident Portal (`theartofnoting/portal`)

Cổng thông tin tĩnh **100% client-side, Zero-PII, Zero-Backend**, phục vụ đồng thời **03 tầng đối tượng** (Cư dân / Chủ hộ 750 căn, Nhóm Phản biện / Ban đại diện 5 Tháp, và 06 Cơ quan Nhà nước) trên nền React 19 + Vite với 04 phân khu hash-routing.

## 1. Cấu trúc phân tuyến (4 Hash Routes)
- **`#/tong-quan` (Tổng quan):**
  - Hero summary & Nguyên tắc trung lập (không thay thế kết luận cơ quan nhà nước).
  - Bộ chuyển góc nhìn **3 tầng đối tượng** (Cư dân · Nhóm Phản biện · Cơ quan Nhà nước).
  - Băng mốc tóm tắt 2023–2026 liên kết sang Lộ trình đầy đủ (`#/lo-trinh`).
  - **04 tầng số liệu tách bạch** (`57,58 tỷ` quỹ · `3,49 tỷ+` dòng tiền · `09 mục` trùng · `493,2 tr` công nợ — tuyệt đối không cộng gộp) kèm **máy tính quy đổi theo m² & đơn giá** (`21.500` / `22.000 đ/m²`) cho từng hộ.
  - **05 Quyền lợi Hộ gia đình (`R1..R5`)** hiển thị chứng từ 2 cột, nút tải ảnh **Zalo 4:5 PNG** vẽ bằng Canvas nội bộ (`src/utils/zaloCardCanvas.js`).
- **`#/lo-trinh` (Lộ trình & 06 Đơn — `src/components/RoadmapTab.jsx`):**
  - Lấy cảm hứng từ giao diện diễn biến trực quan: dải chú giải **3 trạng thái** (`done` / `active` / `planned`), sơ đồ **Serpentine S-Curve CSS Grid 3×3** nối mạch SVG (`solid` đã qua → `dashed` kế tiếp) trên Desktop (`>= 960px`) và luồng dọc 1 cột trên Mobile.
  - Ghim `"Chúng ta đang ở đây"` nổi bật tại **Mốc 06 (12/2026)**, danh sách việc cần làm và nút pill nhảy trực tiếp tới thẻ hành động hoặc bộ lọc hồ sơ.
  - Khối **Theo dõi 06 kênh kiến nghị** hiển thị vấn đề trọng tâm, kiến nghị, thời hạn, số mã chính/phụ/phối hợp và nút mở thẳng `#/kiem-chung` đã lọc sẵn.
- **`#/hanh-dong` (Hành động & Bảo vệ HNNCC):**
  - **05 Hành động (`A1..A5`)** lưu tiến độ vào `localStorage` (`vista_done_actions_v1`).
  - `ActionModal` (`src/components/ActionModal.jsx`): tin nhắn mẫu Zalo trung tính (`A1`), Phiếu đồng thuận tách riêng Ủy quyền + in A4 (`A2`), checklist 03 nội dung biểu quyết (`A3`), hướng dẫn che thông tin cá nhân (`A4`), và mô phỏng **Ủy quyền Zero-PII · Trần ≤ 3 chủ hộ · Kiểm đếm song song 02 mẫu số** (`A5`).
  - 08 câu hỏi FAQ nhanh và khung Guardrails pháp lý/bảo mật.
- **`#/kiem-chung` (Kiểm chứng 130 mã & SHA-256 — `src/components/VerificationHub.jsx`):**
  - Tự động mở rộng khi vào trực tiếp hoặc lọc từ Lộ trình 06 Đơn.
  - Tra cứu và lọc động toàn bộ **133 dòng** (`130` mã gốc + `3` mã con `NH04A–C`, `0` mã lịch sử `PB07–PB08`).
  - Công cụ kiểm chứng hàm băm **SHA-256 cục bộ trên trình duyệt** (`src/utils/sha256.js` dùng `crypto.subtle.digest`) — không tải tệp lên máy chủ.

## 2. Hợp đồng dữ liệu JSON (`public/data/*.json`)
Mọi tệp JSON được sinh một chiều từ `audit_issues_master.csv` thông qua script `build_portal_and_file1.py`:
- `overview-metrics.json`: 4 tầng số liệu, bình quân 750 căn, 8 câu hỏi FAQ.
- `timeline.json`: `legend` (3 trạng thái), `stages` (8 mốc có tọa độ lưới, danh sách ý và pills điều hướng), `goal` (mục tiêu cuối cùng) và `milestones` (6 mốc gọn).
- `issue-groups.json`: 5 nhóm quyền (`R1..R5`) + mảng 133 bản ghi đã ẩn danh PII và kiểm đếm khớp 100%.
- `accountability.json`: thống kê và thẻ theo dõi 6 bộ đơn (`problemVi/En`, `askVi/En`, `deadlineVi/En`, `statusVi/En`).
- `resident-actions.json`: danh mục 05 hành động.
- `documents.json`: danh mục PDF tóm tắt ẩn danh (`./docs/*.pdf`, đường dẫn tương đối).

## 3. Bảo mật & Kiểm thử tự động
- **Bảo mật tĩnh:** CSP chặt trong `index.html` (`default-src 'self'`, `form-action 'none'`), `base: './'` tương thích GitHub Pages/Cloudflare Pages, 0 `dangerouslySetInnerHTML`, 0 `innerHTML`, 0 `eval()`, 0 CDN ngoài.
- **`npm run validate` (`scripts/validate-data.mjs`):** kiểm tra CSP, hợp đồng 6 tệp JSON (đủ 8 bước lộ trình, 1 ghim `isHere`, 130+3 mã, 0 `PB07/08`), quét 0 từ cấm/PII/số tài khoản ngân hàng/dữ liệu dự án khác.
- **`npm run check`:** chạy `validate` + `vite build`.
- **`npm run test:e2e` (`scripts/test-e2e-effectiveness.py`):** chạy Google Chrome thật qua Playwright đối với bản build `vite preview --strictPort` (`TC-W01..TC-W10`), kiểm tra cả Desktop (`1440×900`) và Mobile (`390×844`), 0 lỗi console/network, 0 tràn ngang, và quét DOM đã render.
- **`npm run test:all`:** chạy tuần tự `validate` → `build` → `test:e2e`.
