# DESIGN.md — Hệ thống Thiết kế & Luật UI/UX Cổng Cư dân The Vista An Phú

> **Nguồn chuẩn Thiết kế Duy nhất (Design SSOT).** Tài liệu này ghi lại đầy đủ bảng màu, chuyển sắc bề mặt (gradients), kỹ thuật đổ bóng đa tầng 5–7 lớp và 09 nguyên tắc UI/UX đã thống nhất với người dùng. Mọi quyết định điều chỉnh đều phải được ghi log tại **[DECISIONS.md](./DECISIONS.md)** và tuân thủ [AGENTS.md](./AGENTS.md).

---

## 1. Triết lý Thẩm mỹ Cốt lõi: *Architectural Platinum & Heritage Emerald* (Light) + *Obsidian Gold* (Dark)

Lấy cảm hứng từ bảng màu kiến trúc cao cấp mà người dùng đã phê duyệt trực tiếp (thẻ màu nền **`#E5E5E5`**, khối lục ngọc trầm sâu, chi tiết đồng thau và bóng đổ điêu khắc mềm mại nhiều lớp nhỏ) kết hợp chế độ tối *Obsidian & Gold*:

1. **Nền Bạch kim Kiến trúc (`#E5E5E5`) & Thẻ Sứ Nổi Có Gradient:**
   - Thay vì dùng nền trắng `#FFFFFF` phẳng lì dễ nhạt nhòa, toàn bộ khung nền mặc định dùng sắc **Bạch kim Kiến trúc (`#E5E5E5`)** kết hợp chuyển sắc ánh sáng studio dịu (`#EBEBEA → #E5E5E5 → #DDDDDB` cùng hào quang cực khẽ trên Hero).
   - Nhờ nền `#E5E5E5`, các bề mặt thẻ, máy tính hộ, nút trắng và chồng thẻ 4:5 dùng **thẻ sứ nổi có gradient** (`#FFFFFF → #F7F7F5 → #F0F1EF`), tỏa sáng tự nhiên với ranh giới sắc nét và bóng đa tầng có chiều sâu thật.
   - Bỏ nút CTA đặc màu gắt trên thanh điều hướng đầu trang để giữ sự trang trọng, cân bằng cho cư dân và 06 cơ quan chức năng.
2. **Wordmark Thuần túy (Không icon rườm rà):**
   - Thương hiệu `The Vista An Phú` hiển thị bằng **chữ serif thuần túy (`Lora`, `font-weight: 500`, `22px`, `letter-spacing: -0.025em`)** màu mực than lục `#1C211E` (di chuột chuyển `#244C38`).
   - Tuyệt đối **không** dùng ô vuông viết tắt `VA` hay icon chiếc lá.
3. **Nút Bấm, Chip & Đường Tiến độ Có Chiều sâu Chuyển sắc (Soft Tactile Depth):**
   - Cấm `font-weight: 800` gắt và cấm nút phẳng lì một màu nặng nề.
   - Nút chính (`.btn-primary`) dùng `font-weight: 500`, nền chuyển sắc **Heritage Emerald-Pine** (`linear-gradient(165deg, #33634B 0%, #244C38 52%, #193627 100%)`), viền `#173124`, đường sáng mép trên `inset 0 1px 0 rgba(255,255,255,0.24)` và đổ bóng đa tầng 6 lớp.
   - Nút phụ (`.btn-secondary`, `.btn-outline`, `.soft-chip`) dùng bề mặt sứ chuyển sắc nhẹ (`#FFFFFF → #F1F2F0`) nổi rõ trên nền `#E5E5E5` với `box-shadow: var(--shadow-xs)`.
   - Thanh tiến trình (`.progress-fill`) chuyển sắc từ lục thẫm tới ánh đồng thau (`#1E3E2E → #2E6047 → #9B8249`).

---

## 2. Nguyên tắc Đổ bóng Đa tầng (*Progressive Multi-Layered Shadows*)

> *"Shadow không phải 1 khối lớn sẽ nhìn rất giả tạo — cần có nhiều shadow nhỏ." (`One big shadow can look fake so layer a few smaller ones.`)*

Thay vì dùng một lớp `box-shadow` lớn duy nhất khiến khối UI trông bết hoặc giả tạo, mọi độ nổi trên cổng thông tin đều ghép **4 đến 7 lớp bóng nhỏ tiến cấp** (viền sáng mép trên `inset` + bóng tiếp xúc 1px/2px + bóng khuếch tán tầm trung + bóng môi trường lan rộng với opacity cực nhẹ `0.035–0.052` pha sắc than lục `rgba(24, 30, 27, ...)`):

| Token | Số lớp | Mục đích sử dụng | Khai báo chuẩn (Light Mode) |
| :--- | :---: | :--- | :--- |
| `--shadow-xs` | **4 lớp** | Nút trắng gạt ngôn ngữ, nút phụ, chip nổi | `inset 0 1px 0 rgba(255,255,255,0.88), 0 1px 1px rgba(24,30,27,0.05), 0 2px 4px rgba(24,30,27,0.045), 0 5px 10px rgba(24,30,27,0.035)` |
| `--shadow-sm` | **6 lớp** | Thẻ thư mục, bảng tra cứu, danh sách, thẻ đơn | `inset 0 1px 0 rgba(255,255,255,0.92), 0 1px 1px rgba(24,30,27,0.045), 0 2px 3px rgba(24,30,27,0.045), 0 5px 9px rgba(24,30,27,0.04), 0 11px 20px rgba(24,30,27,0.045), 0 20px 36px rgba(24,30,27,0.035)` |
| `--shadow-md` | **7 lớp** | Máy tính hộ, Chồng thẻ 4:5, Mục tiêu lộ trình, Modal, Lightbox, Toast | `inset 0 1px 0 rgba(255,255,255,0.96), 0 1px 1px rgba(24,30,27,0.05), 0 2px 4px rgba(24,30,27,0.05), 0 5px 10px rgba(24,30,27,0.048), 0 12px 24px rgba(24,30,27,0.052), 0 24px 44px rgba(24,30,27,0.048), 0 42px 68px rgba(24,30,27,0.038)` |
| `--shadow-btn-primary` | **6 lớp** | Nút hành động chính Emerald-Pine có chiều sâu xúc giác | `inset 0 1px 0 rgba(255,255,255,0.24), inset 0 -1px 0 rgba(10,22,16,0.28), 0 1px 2px rgba(25,54,39,0.16), 0 3px 6px rgba(25,54,39,0.13), 0 8px 16px rgba(25,54,39,0.11), 0 16px 28px rgba(24,30,27,0.08)` |
| `--shadow-inset` | **3 lớp** | Bóng lõm nhẹ cho khung nhập liệu, rãnh chọn ngôn ngữ, thanh tiến độ | `inset 0 1px 2px rgba(24,30,27,0.08), inset 0 2px 4px rgba(24,30,27,0.04), 0 1px 0 rgba(255,255,255,0.8)` |

---

## 3. Hệ màu Chính thức & Gradients Bề mặt

### A. Giao diện Mặc định: Light Mode — *Architectural Platinum & Heritage Emerald* (`data-theme="light"`)
| Vai trò | Token CSS | Mã màu / Gradient | Ghi chú |
| :--- | :--- | :--- | :--- |
| Nền chính | `--bg` | `#E5E5E5` | Đá bạch kim kiến trúc làm nền cho thẻ sứ nổi |
| Nền chuyển sắc | `--bg-gradient` | `radial-gradient(...) + linear-gradient(180deg, #EBEBEA 0%, #E5E5E5 44%, #DDDDDB 100%)` | Ánh sáng studio dịu tự nhiên |
| Bề mặt trung tính | `--surface` / `--subtle` | `#DCDEDC` / `#D3D6D3` | Lớp lõm phân tách rãnh gạt & nền phụ |
| Thẻ nổi & Gradient | `--card` / `--card-bg` | `#F8F8F7` / `linear-gradient(180deg, #FFFFFF 0%, #F7F7F5 58%, #F0F1EF 100%)` | Độ nổi sứ trắng mịn màng |
| Header kính mờ | `--header-bg` | `linear-gradient(180deg, rgba(246,246,245,0.88) 0%, rgba(229,229,229,0.82) 100%)` | Kèm `backdrop-filter: blur(16px)` |
| Đường kẻ & viền | `--border` / `--border-strong` | `rgba(28,33,30,0.11)` / `rgba(28,33,30,0.22)` | Tách lớp tinh tế, giữ tương phản |
| Chữ chính / phụ / mờ | `--ink` / `--secondary` / `--muted` | `#1C211E` / `#4C534F` / `#6C7470` | Than lục sâu, dễ đọc trên cả `#E5E5E5` và `#FFFFFF` |
| Màu nhấn chính | `--accent` / `--btn-primary-bg` | `#244C38` / `linear-gradient(165deg, #33634B 0%, #244C38 52%, #193627 100%)` | **Heritage Emerald-Pine** |
| Chip dịu & Gradient | `--accent-soft` / `--accent-soft-bg` | `#DFEAE2` / `linear-gradient(180deg, #E7F0EA 0%, #DBE6DE 100%)` | Nền chip `m²` & kênh đơn đang chọn |
| Điểm nhấn đồng / đất | `--bronze` / `--terracotta` | `#8E743D` / `#96433A` | Đồng thau dịu & đỏ đất cảnh báo tiết chế |
| Thanh tiến độ | `--progress-gradient` | `linear-gradient(90deg, #1E3E2E 0%, #2E6047 68%, #9B8249 100%)` | Emerald chuyển ánh đồng thau |
| Mặt thẻ 4:5 | `--cf-bg` / `--cf-bg-gradient` | `#F9F9F8` / `linear-gradient(180deg, #FFFFFF 0%, #F7F7F5 58%, #EEEFED 100%)` | Hộp số liệu `--cf-panel-bg` `#ECEEEA → #E3E6E2` |

### B. Giao diện Tùy chọn: Dark Mode — *Obsidian & Gold* (`data-theme="dark"`)
| Vai trò | Token CSS | Mã màu / Gradient |
| :--- | :--- | :--- |
| Nền chính / Bề mặt / Thẻ | `--bg` / `--surface` / `--card` | `#0B0C0F` / `#13151A` / `#181B22` (kèm `--card-bg` gradient `#1D212B → #151820`) |
| Viền mảnh | `--border` / `--border-strong` | `#272B36` / `#3B4254` |
| Chữ chính / phụ / mờ | `--ink` / `--secondary` / `--muted` | `#F5F4F0` / `#B8BFCC` / `#8A92A2` |
| Nhấn Vàng Kim | `--accent` / `--accent-hover` | `#F2C437` / `#E0B329` (chữ trên nút `#14120A`) |
| Nút chính Dark Gradient | `--btn-primary-bg` | `linear-gradient(180deg, #F5CC4D 0%, #E4B62B 100%)` |

### C. Chế độ In A4 (`@media print`)
- Bắt buộc ép nền trắng `#FFFFFF`, xóa `background-image`, chữ `#111827` với đường nhấn `#244C38`; ẩn `.mobile-bottom-bar`, `.hero-search-row`, thanh điều hướng để bản in A4 chuẩn văn bản pháp lý.

---

## 4. Hệ Typography Tự chủ (Zero-CDN)

1. **Font Tiêu đề & Wordmark (`--font-serif`):** `@fontsource/lora` (`vietnamese` + `latin`, `400`, `400 italic`, `500`, `600`). Trọng số chủ đạo cho `H1`, `H2`, `H3`, Wordmark là **`500` (Medium)**.
2. **Font Thân bài & Điều khiển (`--font-sans`):** `@fontsource/be-vietnam-pro` (`vietnamese` + `latin`, `400–800`).
3. **Số liệu & Mã hồ sơ (`--font-mono`):** `"Be Vietnam Pro", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` kèm `font-variant-numeric: tabular-nums`.
4. **Quy tắc cấm:** Cấm tuyệt đối `Georgia`, `Times New Roman` và mọi liên kết CDN ngoài.

---

## 5. Ma trận Áp dụng 09 Nguyên tắc UI/UX (*Laws of UX*)

| # | Nguyên tắc | Áp dụng thực tế trên Cổng The Vista An Phú |
| :--- | :--- | :--- |
| **1** | **Jakob's Law** | Wordmark chữ thuần bên trái, thanh điều hướng 5 mục chuẩn, bộ chuyển ngôn ngữ phân đoạn `Tiếng Việt \| English`, trang Tổng quan mở bằng vấn đề đã duyệt, không lặp thừa màn hình con (`D-028`). |
| **2** | **Hick's Law** | Hero tối giản thành **1 thanh tra cứu `50px`** + **1 nút phụ `50px`**. Trang `#/kiem-chung` bỏ dropdown bị trùng với 8 chip và thu gọn bộ lọc phụ vào `Bộ lọc nâng cao`. |
| **3** | **Fitts's Law** | Mọi ô đánh dấu việc cần làm dùng `.check-box-hit >= 44×44px`; bổ sung thanh chạm ngón cái `.mobile-bottom-bar` cố định đáy màn hình `< 960px`. |
| **4** | **Von Restorff Effect** | Trên `#/hanh-dong`, **duy nhất nút Việc `A2`** mang `.btn-primary` gradient Emerald-Pine; 4 việc còn lại dùng `.btn-outline`. Header không đặt CTA cạnh tranh. |
| **5** | **Doherty Threshold** | Phản hồi `< 50ms` ở máy tính hộ, bộ lọc 133 mã và SHA-256 cục bộ; trang chờ dùng Skeleton; Toast dùng `clearTimeout` tránh nhấp nháy. |
| **6** | **Miller's Law** | Phân 133 dòng thành 5 nhóm (`3 + 2`), 4 tầng số liệu độc lập theo thẻ danh sách `divide-y`, lưới 5 thẻ thư mục súc tích, và giới hạn 15 dòng đầu ở báo cáo chi tiết. |
| **7** | **Goal-Gradient Effect** | Lộ trình `#/lo-trinh` hiển thị thanh **`75% (6 / 8 chặng)`** chuyển sắc Emerald→Brass; Lightbox có **thanh tiến độ 5 đoạn** kiểu story; `#/hanh-dong` hiện tiến độ thật, khởi đầu `0%` (`D-028`). |
| **8** | **Aesthetic-Usability Effect** | Nền Bạch kim kiến trúc `#E5E5E5` kết hợp thẻ sứ có gradient, Emerald-Pine `#244C38` & Đồng thau `#8E743D`, `Lora 500` và bóng đa tầng 5–7 lớp nhỏ mịn. |
| **9** | **Peak-End Rule** | **Peak sớm:** *Máy tính Quy đổi Căn hộ* đặt dưới ba vấn đề và ô tìm trên `#/tong-quan` (`D-028`). **End tích cực:** Banner ghi nhận đóng góp `5/5` ở `#/hanh-dong` và banner xác nhận tin cậy SHA-256 ở `#/kiem-chung`. |

---

## 6. Nhật ký Quyết định Chính thức

Toàn bộ lịch sử phê duyệt, từ chối và nâng cấp quyết định thiết kế (`D-001`..`D-008` và các thay đổi tương lai) được lưu có cấu trúc và quy trình khóa 3 bước tại **[DECISIONS.md](./DECISIONS.md)**.

## Đánh giá đề xuất thiết kế (D-024)

Với mọi đề xuất, kể cả của chủ dự án, đối chiếu quy tắc thiết kế đã duyệt và kết quả quan sát trên màn hình. Phân biệt lựa chọn thẩm mỹ với lỗi có thể tái hiện. Ghi bất đồng theo [quy trình hậu kiểm](./QA_PROCESS.md).

## Story B+ và tính nhất quán giữa các màn hình (D-025)

Báo cáo và Kiểm chứng phải mở cùng hồ sơ, nhãn nhóm, số liệu kèm chú thích và nguồn. Khi thiếu chứng cứ về câu hỏi, hiển thị “Điểm cần đối chiếu”. Tách trạng thái phản hồi khỏi việc giao tài liệu. Khi danh mục sai phiên bản, từ chối nạp gói mới, không trộn nội dung giữa hai phiên. Giữ nguyên bố cục, màu và năm tuyến hiện hành. Xem [nghiệm thu](QA_PROCESS.md#story-integration).
