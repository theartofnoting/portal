# LEARN.md — Nhật ký Bài học & Phòng ngừa Lỗi Tái diễn (`theartofnoting/portal`)

> Ghi lại từng sự cố thực tế đã phát hiện, nguyên nhân gốc rễ, quy tắc phòng ngừa và cổng tự động khóa cứng để mọi phiên làm việc sau không bao giờ lặp lại lỗi cũ.

---

## Danh mục Bài học Đã Chốt

### `L-001` — Đánh đồng Bố cục (Layout) với Bảng màu (Theme) & Giọng điệu (Tone)
- **Hiện tượng:** Khi người dùng góp ý bố cục chưa tối ưu và đưa trang tham khảo ngăn nắp để học theo cách sắp xếp, agent đã mang luôn **nền đen mặc định** và **tiêu đề khẩu hiệu IN HOA** của trang tham khảo vào dự án, làm mất **theme sáng dịu nhẹ** và văn phong điềm tĩnh đã chốt từ trước.
- **Nguyên nhân gốc:** Chưa có tệp quy tắc khóa quyết định (`AGENTS.md`) và chưa tách riêng quyết định **Layout** với quyết định **Theme / Voice** ở bước kiểm tra trước khi sửa.
- **Cách khắc phục:**
  1. Khóa `vista_theme` mặc định là `'light'` trong [AGENTS.md](./AGENTS.md) và [DESIGN.md](./DESIGN.md), giữ Dark Mode (`[data-theme="dark"]` Obsidian/Gold) ở chế độ tùy chọn.
  2. Giữ tiêu đề viết hoa đầu câu điềm tĩnh, trung lập.
  3. Khóa cứng bằng **`TC-G06` (Locked Baseline Contract Guard)** trong [test-e2e-effectiveness.py](./scripts/test-e2e-effectiveness.py) + kiểm tra trong [validate-data.mjs](./scripts/validate-data.mjs).

### `L-002` — Đường SVG co giãn đè ngang chữ trên Lộ trình Serpentine
- **Hiện tượng:** Dùng một `<svg viewBox="0 0 900 540" preserveAspectRatio="none">` kéo giãn toàn lưới khiến đường nối đè ngang chữ trên hộp *Mục tiêu cuối cùng* khi chiều cao thẻ thay đổi.
- **Nguyên nhân gốc:** Phối hợp SVG tọa độ cứng phía sau lưới thẻ có chiều cao động.
- **Cách khắc phục:** Dựng Serpentine theo **từng hàng CSS Grid**, tách rãnh vòng tròn `40px` phía trên vùng chữ, đặt đường U-turn ngoài lề `36px`, dừng mũi tên đúng mép trái `.serp-goal` có nền đục; khóa bằng **`TC-G03`**.

### `L-003` — Cắt chữ thanh điều hướng & tràn ngang trên Di động `390px`
- **Hiện tượng:** Dải tab cuộn ngang trên `390px` cắt mất chữ; nút có `white-space: nowrap`, thẻ xoay âm và `::before` tràn mép `390px`.
- **Nguyên nhân gốc:** Thiếu menu ngăn kéo di động, thiếu thanh chạm ngón cái di động và thiếu kiểm thử bounding box toàn DOM ở `390px`.
- **Cách khắc phục:** Dùng header gọn + `#mobile-nav-drawer` + thanh chạm đáy `.mobile-bottom-bar`, cho phép xuống dòng nút dài trên di động, giới hạn hiệu ứng trong mép khung; khóa bằng **`TC-G01`** và **`TC-G02`**.

### `L-004` — Lỗi nhảy font chữ tiếng Việt khi dùng `Georgia` hoặc `monospace` thuần
- **Hiện tượng:** Font `Georgia` thiếu dấu tiếng Việt mở rộng; và dùng `ui-monospace` thuần cho nhãn chữ hoa tiếng Việt có dấu (`Ố`, `Ể`, `Ề`) cũng gây rơi font lệch nét.
- **Cách khắc phục:** Nạp self-hosted **`@fontsource/lora`** + **`@fontsource/be-vietnam-pro`** (`vietnamese` + `latin`), ưu tiên `Be Vietnam Pro` kèm `tabular-nums` cho `--font-mono`, xóa sạch `Georgia`; khóa bằng **`TC-G04`**.

### `L-005` — Chỉ kiểm thử DOM text mà bỏ qua Rà soát Ảnh chụp Trực quan
- **Hiện tượng:** Các kiểm thử chức năng cũ báo PASS nhưng lỗi chồng lấn thị giác hoặc thiếu tinh tế vẫn lọt tới người dùng.
- **Cách khắc phục:** Bắt buộc **Gate 6 (Visual Screenshot Sign-off)** — tự chụp full-page cả **Light Mode (mặc định)**, **Dark Mode**, và **Mobile `390px`** rồi kiểm tra trực tiếp bằng mắt trước khi bàn giao.

### `L-006` — Thẩm mỹ thô (Logo quê, nút cứng 1 màu, bóng đơn giả tạo & bỏ sót luật UI/UX)
- **Hiện tượng:** Mẫu giao diện dùng khung vuông `VA` / icon lá thô ở Header, nút bấm `font-weight: 800` phẳng lì 1 màu gắt, đổ bóng đơn cỡ lớn trông giả tạo, nhiều nút phụ cạnh tranh nhau (vi phạm Hick & Von Restorff), vùng chạm `< 44px` (vi phạm Fitts) và hộp lồng hộp nặng nề.
- **Nguyên nhân gốc:** Chưa có tệp chuẩn thẩm mỹ (`DESIGN.md`) định nghĩa chi tiết logo chữ thuần, chiều sâu nút bấm mềm, đổ bóng đa tầng và danh sách đối chiếu 09 Luật UX.
- **Cách khắc phục:**
  1. Ban hành **[DESIGN.md](./DESIGN.md)** chốt chuẩn *Mist-Jade Classy* + *Obsidian/Gold Dark Mode*, Wordmark serif thuần `Lora 500`, nút gradient dịu, đổ bóng đa tầng và đủ **09 Luật UI/UX**.
  2. Kiểm tra tự động nút duy nhất `A2` (Von Restorff), ô tích `>= 44×44px` (Fitts), thanh Peak-End `5/5`, font `Lora + Be Vietnam Pro` và bóng đa tầng trong **`TC-W07`**, **`TC-G04`** và **`TC-G06`**.

### `L-007` — Nền trắng phẳng `#FFFFFF` làm nhạt chiều sâu sang trọng & thiếu sổ nhật ký quyết định tách riêng (`DECISIONS.md`)
- **Hiện tượng:** Khi dùng nền `#FFFFFF` và thẻ trắng `#FFFFFF`, các bóng nhỏ đa tầng không đủ độ tương phản nên tổng thể vẫn trông phẳng ("chưa sang"); đồng thời người dùng phải hỏi xem quyết định đã được log vào đâu.
- **Nguyên nhân gốc:** Đặt thẻ sáng trên nền trắng thuần khiến độ nổi bề mặt không bật lên bằng đặt thẻ sứ nổi có gradient (`#FFFFFF → #F0F1EF`) trên nền kiến trúc `#E5E5E5`; và lịch sử quyết định trước đó nằm rải trong `DESIGN.md`/`ARCHITECTURE.md` chưa tách thành sổ quyết định đánh số riêng.
- **Cách khắc phục:**
  1. Ban hành **[DECISIONS.md](./DECISIONS.md)** đánh số `D-001`..`D-008` kèm quy trình log 3 bước bắt buộc tại **Gate 0** (kiểm tra tự động qua `validate-data.mjs`).
  2. Nâng cấp Light Mode mặc định sang **Architectural Platinum (`#E5E5E5`) & Heritage Emerald-Pine (`#244C38`)** (`D-007`): nền chuyển sắc studio dịu, thẻ sứ có gradient, bóng tiến cấp 4–7 lớp nhỏ mịn và `TC-G06` khóa cứng cả mã màu lẫn số lớp shadow + gradient.

### `L-008` — Hai bộ tám mã có thể kiểm hai việc khác nhau (D-025)

- **Dấu hiệu** — Kiểm thử mẫu đạt nhưng gói đích báo `RIGHT_LABEL_MISMATCH` ở ba hồ sơ thuộc R3 và R5. Khi chỉ thay hai nhãn trong phép thử cô lập, ba lỗi biến mất.
- **Nguyên nhân** — Nhãn được lưu ở hai nơi. Báo cáo đếm mã mà thiếu phép so tập hợp. Công cụ mặc định chọn danh mục trong kho.
- **Phòng tái diễn** — Chốt danh sách dự kiến trước khi thử. Kiểm cùng Story trên hai danh mục, thử đổi một mã nhưng giữ số lượng, thử đổi một nhãn nhưng giữ mã nhóm. ST-15 phải chặn sai lệch. Ghi riêng phần chưa kiểm và người chịu trách nhiệm theo [D-025](QA_PROCESS.md#story-integration).

### `L-009` — Document drift khi danh sách `version-lock` phân tán ở nhiều script (`D-026`)

- **Dấu hiệu** — `version-lock.json` chỉ khóa 2/5 tệp chuẩn, `audit-integrity.mjs` và `check-scope-gate.mjs` tự viết cứng bộ lọc riêng, còn Gate 0 trong `validate-data.mjs` chưa kiểm `version-lock.json`. Nhiều tài liệu quản trị vẫn ghi mốc cũ (`D-001..D-011`, `L-001..L-007`, `ADR-001..ADR-012`, `TC-W01..TC-W10/13`, `06 milestones`).
- **Nguyên nhân** — Thiếu nguồn danh sách khóa duy nhất và thiếu kiểm thử âm cho bản thân cơ chế `version-lock`.
- **Phòng tái diễn** — Khai báo `VERSION_LOCK_FILES` và `verifyVersionLock()` duy nhất tại [`scripts/policy-rules.mjs`](./scripts/policy-rules.mjs), dùng chung cho Gate 0 (`validate-data.mjs`), Group 7.4 (`audit-integrity.mjs`) và `check-scope-gate.mjs` (`--pr`, bỏ fallback `HEAD~1`, fail-closed khi thiếu base ref hoặc không đọc được base `version-lock.json`). Khóa hồi quy bằng bộ `VL-01..VL-09` trong `scripts/test-policy-regression.mjs`.

### `L-010` — Kiểm định ngày phải dùng allowlist và kiểm thử tự sinh thay vì vá theo danh sách cấm (`D-027`)

- **Dấu hiệu** — Các vòng kiểm thử độc lập liên tiếp phát hiện biến thể lọt qua bộ lọc danh sách cấm (`31/2/2026`, `2026/12/20`, `31-02-2026`, `20.12.2026`), ngày hỏi/phản hồi `"Chưa rõ"` bỏ qua kiểm tra trình tự, và bản ghi dùng chung cho lịch hẹn `scheduled` cùng sự kiện tương lai bị miễn kiểm `asOf`.
- **Nguyên nhân** — Vá theo denylist dấu phân cách luôn bỏ sót biến thể mới; thiếu tách riêng nhãn văn bản hợp đồng (`ALLOWED_NON_DATE_LABELS`) khỏi định dạng ngày; và cờ miễn `scheduled` chưa loại trừ các tham chiếu không phải lịch hẹn (`nonScheduledRecordSet`).
- **Phòng tái diễn** — Dùng **allowlist** (`ALLOWED_DATE_FORMATS`: `YYYY-MM-DD`, `DD/MM/YYYY`) trong `parseFullCalendarDate()`, mọi chuỗi có chữ số ngoài 2 chuẩn đều FAIL; tách riêng `ALLOWED_NON_DATE_LABELS` và vẫn chặn `MISSING_QUESTION_DATE`/`MISSING_ANSWER_DATE`/`MISSING_DELIVERY_DATE` khi cần kiểm trình tự; chỉ miễn `EVENT_AFTER_AS_OF` cho bản ghi dùng riêng cho `scheduled`. Khóa hồi quy bằng kiểm thử tổ hợp tự sinh `ST-19` cùng `ST-16..ST-18`.

### `L-011` — Hai lệnh cuộn mượt chạy chồng nhau làm mất vị trí cần tới (`D-028`)

- **Dấu hiệu** — Mở một vấn đề từ giữa trang thì nội dung hiện lưng chừng. Mở hồ sơ đầy đủ thì dừng ở đầu trang, không tới dòng hồ sơ.
- **Nguyên nhân** — `html` đặt `scroll-behavior: smooth`, nên `scrollTo(0, 0)` khi chuyển màn hình còn đang chạy lúc lệnh cuộn tới dòng bắt đầu.
- **Phòng tái diễn** — Chuyển màn hình luôn cuộn với `behavior: 'instant'`. `TC-W15` bắt lỗi khi mở vấn đề và khi quay lại. Lỗi cuộn mượt lúc chuyển tuyến tới dòng hồ sơ chưa được bài tự động bắt, cần xem mã khi sửa `navigateTab`.

### `L-012` — Bài kiểm dừng vì hết giờ không chứng minh đã bắt đúng lỗi (`D-028`)

- **Dấu hiệu** — Khi thử phá mã FE-02, bộ E2E trả mã lỗi ở mọi ca. Một lượt hỏng vì cổng `4173` bị chiếm. Ca bỏ cổng duyệt dừng vì hết giờ trước khi tới `TC-W16`.
- **Nguyên nhân** — Chỉ đọc mã thoát. Mã thoát khác 0 gộp chung lỗi môi trường, hết giờ và phép so sai.
- **Phòng tái diễn** — Chạy bản gốc đạt trước. Chỉ tính là bắt được khi đúng ca `TC` dự kiến báo `[FAIL]` với đúng lý do. Hết giờ, lỗi cổng hoặc dừng giữa chừng ghi là chưa kết luận.
- **Giới hạn còn mở** — Với ca bỏ cổng duyệt, chỉ bài đơn vị bắt được. `TC-W15` báo lỗi thêm ở hai ca tiến độ `12%` và thông báo nổi, chưa rõ nguyên nhân. `TC-W15` không bắt lỗi cuộn mượt trong `navigateTab` (xem `L-011`).
