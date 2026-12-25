# QA_PROCESS.md — Quy trình Kiểm thử & Phát hành 7 Cổng (Gate 0 → Gate 6)

> **Mục tiêu:** Mọi thay đổi mã nguồn hoặc dữ liệu trên Cổng thông tin Cư dân The Vista An Phú đều phải đi qua **đủ 07 cổng kiểm soát (Gate 0 → Gate 6)** trước khi bàn giao tới người dùng hoặc triển khai GitHub Pages. Tuyệt đối **không** tự ý ghi đè quyết định đã chốt và **không** để người dùng tự đi phát hiện lỗi thẩm mỹ hay hiển thị.

---

## Tổng quan 07 Cổng Kiểm soát Bắt buộc

| Cổng | Tên cổng | Công cụ / Lệnh chạy | Điều kiện Đạt (Pass Criteria) |
| :--- | :--- | :--- | :--- |
| **Gate 0** | **Decision Lock & Decision Log** | Đọc [AGENTS.md](./AGENTS.md), [DECISIONS.md](./DECISIONS.md), [DESIGN.md](./DESIGN.md), [LEARN.md](./LEARN.md) & `npm run validate` | Đủ 06 tệp quản trị (`AGENTS.md`, `DECISIONS.md`, `DESIGN.md`, `LEARN.md`, `QA_PROCESS.md`, `SKILL.md`); khóa cứng `vista_theme` mặc định `'light'` (*Architectural Platinum `#E5E5E5` & Heritage Emerald `#244C38`*), Dark Mode *Obsidian & Gold*, wordmark thuần `Lora 500`, bóng đa tầng 4–7 lớp, gradient tinh tế, 09 Luật UX và quy trình ghi log quyết định `D-XXX`. |
| **Gate 1** | **Security & Zero-CDN** | `npm run validate` (`scripts/validate-data.mjs`) | 0 `dangerouslySetInnerHTML` / `.innerHTML` / `eval(`; có CSP chặt (`script-src 'self'`, `connect-src 'self'`) & `no-referrer`; `base: './'`; 0 URL CDN bên thứ ba. |
| **Gate 2** | **Schema & Relative Paths** | `npm run validate` | Đủ 06 tệp JSON hợp lệ trong `public/data/`; đủ 8 mốc lộ trình + 1 `isHere` + 3 legend + tracker 6 đơn; đủ 06 tệp quản trị; đường dẫn tài sản dùng `./`. |
| **Gate 3** | **133/133 SSOT, Anti-Spin & Zero-PII** | `npm run validate` | Đủ `130` mã gốc + `3` mã con (`NH04A–C`); 0 mã `PB07–PB08`; khớp tuyệt đối số liệu `Don_01..Don_06` và 20 mã Nội bộ; 0 từ cấm / nhiễm chéo dự án khác / tên cá nhân / số tài khoản. |
| **Gate 4** | **Production & Standalone Bundle** | `npm run build:standalone` (`npm run check` + `build-standalone.mjs`) | Vite build thành công không lỗi; `dist/index.html` giữ nguyên CSP production; `dist/thevista-portal-standalone.html` đóng gói đủ 133/133 mã & font `Lora` + `Be Vietnam Pro` nhúng cục bộ. |
| **Gate 5** | **Chrome E2E + UX Laws & Locked-Baseline Guards** | `npm run test:e2e` (`scripts/test-e2e-effectiveness.py`) | Đạt **100% `TC-W01..TC-W14` + `TC-G01..TC-G06`** trên Chrome thật ở `1440×900`, `1280×800` và `390×844`, bao gồm bản standalone `file://` với `0` lỗi console/page/HTTP. |
| **Gate 6** | **Visual Screenshot Sign-off** | Đọc & kiểm tra trực tiếp từng ảnh chụp full-page từ `E2E_ARTIFACT_DIR` | Kiểm tra bằng mắt thường toàn bộ ảnh **Light Mode Platinum `#E5E5E5` (mặc định)**, **Dark Mode Obsidian/Gold (tùy chọn)** và **Mobile `390px`**: wordmark tinh tế, thẻ sứ nổi gradient trên nền `#E5E5E5`, bóng đa tầng 4–7 lớp mịn màng, không đường kẻ đè chữ, không mép chữ bị cắt. |

---

## Chi tiết Bộ Kiểm tra Hình học, 09 Luật UX & Khóa Hợp đồng Giao diện (`TC-W07`, `TC-G01..TC-G06`)

1. **`TC-G01` — Zero Horizontal Overflow:**
   - Kiểm tra `document.documentElement.scrollWidth <= window.innerWidth + 1` trên **toàn bộ 05 tuyến chính** (`#/tong-quan`, `#/bao-cao`, `#/lo-trinh`, `#/hanh-dong`, `#/kiem-chung`) ở cả `1440×900`, `1280×800` và `390×844`.
2. **`TC-G02` — Header Navigation, Mobile Drawer & Bottom Thumb Bar Integrity:**
   - Ở `1440px` và `1280px`: xác minh wordmark thuần túy (không ô vuông `VA` cũ), toàn bộ liên kết điều hướng không tràn/cắt chữ và header gọn trong 1 hàng (`<= 90px`).
   - Ở `390px`: xác minh `Menu ☰` mở `#mobile-nav-drawer` đủ liên kết + ngôn ngữ/giao diện và `.mobile-bottom-bar` hiển thị gọn trong vùng ngón cái.
3. **`TC-G03` — Serpentine Timeline Non-Overlap & Geometry Guard:**
   - Desktop (`1440px` & `1280px`): Hàng 1 LTR, Hàng 2 RTL, Hàng 3 LTR, vòng tròn thẳng ngang (`<= 2px`), nhãn *"Chúng ta đang ở đây"* phía trên `S6`, `.serp-goal` nền đục, đường ray dừng đúng mép trái `.serp-goal`, `.serp-body` không cắt đường ray.
   - Mobile (`390px`): Thứ tự dọc chuẩn niên đại `S1..S8 -> GOAL`.
4. **`TC-G04` — Dual Self-Hosted Fonts (`Lora` + `Be Vietnam Pro`) & Runtime Integrity:**
   - Xác minh cả **`Lora`** và **`Be Vietnam Pro`** được nạp thành công qua `document.fonts`, **0 `Georgia`** trên `body` và tiêu đề, và `0` lỗi Console / PageError / HTTP `>= 400`.
5. **`TC-G05` — Offline Standalone HTML Verification:**
   - Mở trực tiếp `dist/thevista-portal-standalone.html` qua `file://` trong Chrome để xác nhận hiển thị đủ 133/133 mã và `0` lỗi runtime ngoại tuyến.
6. **`TC-G06` + `TC-W07` — Locked Design Contract & 09 UX Laws Guard:**
   - Xác minh **Architectural Platinum & Heritage Emerald Light Default** (`data-theme="light"`, `bodyBg === rgb(229, 229, 229)` + gradient nền, `ctaBg === rgb(36, 76, 56)` + gradient nút, mặt thẻ `#F9F9F8` có `linear-gradient` + `>= 5` lớp bóng và thẻ vấn đề `>= 4` lớp bóng).
   - Xác minh **Obsidian/Gold Dark Mode** (`data-theme="dark"`, `bodyBg === rgb(11, 12, 15)`, `ctaBg === rgb(242, 196, 55)`).
   - Xác minh **Fitts's Law** (`#action-A1 .check-box-hit >= 44×44px`), **Von Restorff** (duy nhất `A2` dùng `.btn-primary` trong danh sách việc), **Hick** (không lặp dropdown kênh đơn tại `#/kiem-chung`), và **Peak-End** (hiện khung chúc mừng khi đạt `5/5`).
7. **`TC-W15..TC-W18` — Hành trình đọc nhanh (`D-028`):**
   - `TC-W15`: Tổng quan → vấn đề → chứng cứ trong 2 lần bấm ở `1440` và `375`, sáng và tối, VI và EN. Tiêu đề và tóm tắt khớp bản đã duyệt, trường thiếu hiện trạng thái chờ. Quay lại đúng vị trí cuộn và tiêu điểm.
   - `TC-W16`: Mọi mã đã duyệt mở được. Mọi mã chưa duyệt và mã lạ về danh sách với cùng một thông báo, không nhắc lại mã.
   - `TC-W17`: Tìm có dấu và không dấu cho cùng kết quả ở cả hai chế độ.
   - `TC-W18`: Tiến độ `0%` khi chưa đánh dấu. Thông báo nổi không che nút và không chặn thao tác ở `375px`.
   - Các bài này kiểm kỹ thuật. Mức hiểu của người đọc cần thử với cư dân thật.

---

## Quy trình Thực thi Chuẩn Trước Khi Bàn giao

```bash
cd portal
npm ci
npm run build:standalone
E2E_ARTIFACT_DIR=./scratch/qa-artifacts npm run test:e2e
```

## Audit Manager · Hậu kiểm độc lập trước khi đề nghị nghiệm thu

Người hậu kiểm đối chiếu kết quả với phạm vi đã duyệt và bằng chứng của đúng phiên bản. Người thực hiện cung cấp thay đổi và kết quả kiểm thử. Chủ dự án quyết định phát hành.

1. Ghi mã commit gốc, mã commit được kiểm tra và danh sách tệp thay đổi. Dùng một mốc có trước thay đổi để xác minh phần phải giữ nguyên. Kiểm riêng dữ liệu, cấu hình và quyền công khai theo phạm vi của PR.
2. Đối chiếu từng nhận định với bằng chứng từ các cổng ở trên. Ghi lệnh hoặc liên kết đến lần chạy CI, phạm vi đã kiểm và lỗi còn lại. Nếu có thay đổi hiển thị, kiểm cả hai ngôn ngữ trên máy tính và điện thoại.
3. Tách kết quả của bản xem trước, CI, phê duyệt phát hành, lần triển khai và phiên bản đang phục vụ. Khi chưa triển khai, ghi rõ bước chưa thực hiện. CI thành công không cấp quyền phát hành.
4. Khi phát hiện sai lệch, nêu vị trí, kết quả mong đợi, kết quả thực tế và cách kiểm tra lại. Chỉ đưa bằng chứng phù hợp để công khai vào PR. Chuyển vấn đề thuộc nguồn dữ liệu riêng về đầu mối quản lý nguồn.

Bàn giao theo mẫu sau. Mỗi kết luận chỉ áp dụng cho phạm vi đã kiểm.

| Phạm vi và phiên bản | Bằng chứng | Kết luận | Việc còn lại và điều kiện kiểm lại |
|---|---|---|---|
| Tệp, trang hoặc chức năng | Lần chạy, phép so sánh hoặc kết quả quan sát | Đủ để trình duyệt, cần sửa hoặc chưa đủ bằng chứng | Người phụ trách và bước tiếp theo |

### D-024 · Phản biện và lịch sử kiểm tra

- Áp dụng cùng tiêu chí cho đề xuất của chủ dự án, người thực hiện và người hậu kiểm. Phân biệt sở thích trình bày, giả thuyết cần kiểm và lệnh đã duyệt. Nếu chứng cứ trái với đề xuất, nêu điểm bất đồng, dẫn chứng, hệ quả và phép thử có thể thay đổi kết luận. Giữ ý kiến phản biện trong lịch sử PR dù chủ dự án chọn phương án khác. Không tự cấp quyền ghi, hợp nhất hay phát hành.
- Mỗi lần đánh giá ghi dự án, PR, commit gốc và đích, phạm vi, phiên bản quy tắc, người kiểm, kết quả, liên kết CI và điều kiện mở lại. Khi sửa kết luận, dẫn về lần trước và nêu lý do. Chỉ ghi thông tin được phép công khai.
- Trước khi dùng lại, kiểm tra nguồn và toàn bộ phụ thuộc liên quan. Chọn REUSE khi bằng chứng cùng dự án còn nguyên hiệu lực, DELTA_REVIEW khi khoanh được thay đổi, FULL_REVIEW khi có lỗi hệ thống hoặc không khoanh được tác động, BLOCKED khi thiếu nguồn, phiên bản hoặc quyền. Ghi rõ phần bị chặn. Luôn chạy các cổng bắt buộc của phiên bản phát hành.
- Dự án mới chỉ kế thừa phương pháp và mẫu kiểm thử chung. Xác minh riêng kho, nguồn dữ liệu, cấu hình, mốc so sánh và quyền trước khi dùng. Không chuyển kết luận, thông tin riêng hoặc quyền duyệt giữa các dự án.

<a id="story-integration"></a>
## D-025 · Nghiệm thu G0.6 B và Story B+

**Mục tiêu.** Một bản xuất dùng đúng danh mục đích ở cả Báo cáo và Kiểm chứng. Có thể thêm hồ sơ mà không sửa React. Mốc điều tra [f57315f](https://github.com/theartofnoting/portal/commit/f57315f) sau PR #17. Trước khi làm tiếp, so với HEAD và ghi lại thay đổi liên quan.

**Tình trạng ngày 21/12/2026.** Bản công khai có 6 mã duyệt và 127 mã giữ nguyên. Phương án B thử 8 mã và giữ 125 mã. Chưa duyệt phát hành gói này. Thử mẫu 8 hay 133 mã chỉ chứng minh khả năng xử lý. Bốn Story qua kiểm cấu trúc trên danh mục hiện hành. Danh mục ứng viên bị chặn ở ba nhãn thuộc R3 và R5. Chưa nghiệm thu trình duyệt với gói thật.

| Thứ tự | Người thực hiện và việc cần làm | Điều kiện chuyển bước |
|---|---|---|
| P0 · Chốt đầu vào | Manager chốt commit FE, danh mục đích, biên nhận và hai danh sách mã dự kiến từ quyết định thử. Lưu ở nơi riêng. | Đúng phiên bản, đủ quyền xem. Thiếu căn cứ thì ghi BLOCKED và nêu người có thể bổ sung. |
| P0 · Sửa tại nguồn | AM kiểm hồ sơ giao nhau trước. LM đối chiếu diễn đạt với chứng cứ. G0 sinh nhãn từ danh mục đích theo [ADR-013](docs/ADR.md#adr-013), kiểm lại trên bản sao được phép. | Khớp kỳ, đơn vị, thuế, bản chất số tiền và ngày. Có căn cứ riêng cho hỏi, trả lời, giao hồ sơ. Không lấy ngày chốt thay ngày sự kiện. |
| P0 · Kiểm tích hợp | Người có quyền chạy lệnh bên dưới cho từng danh mục với phạm vi tương ứng. FE tái hiện lỗi bằng mẫu giả. | Đúng hai tập mã, không lỗi hợp đồng, mọi khác biệt đã được phân loại. Nếu lỗi nhãn, trả G0. Nếu lỗi dữ kiện, trả AM. |
| P1 · Kiểm giao diện | Người được cấp quyền thử bốn hồ sơ, sau đó thêm một mã khi được duyệt. Mỗi mã mở từ hai màn hình ở 1440 và 375 px. | 16 lượt cho bốn mã, 20 lượt cho năm mã. Kiểm năm tab, nguồn, quay lại, sáng/tối, VI/EN, khóa xuất và gỡ gói. Ghi riêng kết quả đọc của cư dân. |
| P1 · Kiểm tự động hóa | G0 đổi một dữ kiện rồi thu hồi quyền xem trên bản thử. AM so các đầu ra bị ảnh hưởng. | Cập nhật đúng nơi, không còn nội dung bị thu hồi trong tìm kiếm, chi tiết hay bản xuất. Không thêm nhánh theo mã. |
| P2 · Trình phát hành | Manager kiểm quyền duyệt riêng. FE kiểm hồi quy phạm vi công khai. G0 chỉ trình PR `ssot-sync/*` theo ADR-006 khi đủ điều kiện. | Nếu chọn 8 mã, kiểm đủ 8 mã đã duyệt, 125 mã giữ nội dung, 0 bản nháp công khai và 0 duyệt gửi. So mốc độc lập. Giữ ca âm của bộ 6/127. |

### Phiếu nhận bốn đầu vào

Miền A giao đủ bốn tệp ở nơi riêng, ngoài repo. Thiếu hoặc lệch một tệp thì ghi `BLOCKED`, chưa mở trình duyệt.

| Đầu vào | Điều kiện nhận | Lỗi khi sai |
|---|---|---|
| Gói Story (`--input`) | Schema `bplus.private.1`, đã được phép xem riêng. | Lỗi hợp đồng theo trường |
| Biên nhận độc lập (`--sha256`) | Người khác bên xuất lập và gửi qua kênh riêng. Không tính lại từ gói vừa nhận. | `SHA256_MISMATCH` |
| Danh mục đích (`--catalog`) | Đúng phiên bản dùng để xuất gói. | `CATALOG_SHA256_MISMATCH` |
| Phạm vi (`--scope`) | Manager lập từ quyết định thử, gồm mã băm danh mục và hai danh sách mã. | `PILOT_SCOPE_MISMATCH`, `STORY_SCOPE_MISMATCH` |

- Chỉ nhận gói qua `scripts/verify-d025-intake.mjs --mode D025` với đủ bốn tệp. Thiếu một tệp, hoặc thiếu cả `--catalog` và `--scope`, đều trả `[D025 BLOCKED]`. Điểm vào này không lùi về danh mục trong kho và không đọc `PRIVATE_INPUT`, `PRIVATE_SHA256`. `ST-20` khóa hành vi này.
- `scripts/verify-story-contract.mjs` vẫn giữ chế độ `repository` để kiểm mẫu. Kết quả của chế độ đó không dùng để nhận hay nghiệm thu gói thật.
- Công cụ không biết ai lập biên nhận. Manager xác nhận tính độc lập và quyền xem.
- Dữ liệu mẫu chỉ kiểm đường chạy. Kết quả đạt với mẫu không phải nghiệm thu nội dung.

### Kiểm đúng danh mục trước khi mở trình duyệt

Người vận hành giữ mọi tệp thật và báo cáo ngoài repo, CI, log và thư mục phát hành. Đặt các biến dưới đây thành đường dẫn tuyệt đối. Tệp `SCOPE` là JSON riêng do Manager đối chiếu độc lập trước khi chạy. Gồm `catalogSha256` (64 ký tự hex của danh mục đích), `pilotCopyCodes` (mảng mã công khai dự kiến) và `storyCodes` (mảng mã xem riêng dự kiến). Hai mảng có thể khác nhau. Không tạo kỳ vọng bằng cách sao chép dữ liệu cần kiểm.

```sh
node scripts/verify-d025-intake.mjs --mode D025 --input "$STORY" --sha256 "$RECEIPT" \
  --catalog "$CATALOG" --scope "$SCOPE" --json "$NEW_REPORT"
```

- Chỉ dùng kết quả `[D025 PASS]` cho đúng bốn tệp đã kiểm. Thay bất kỳ đầu vào nào thì kiểm lại. Báo cáo mới không được ghi đè.
- So `catalogSha256` trong báo cáo với mã băm của `public/data/issue-groups.json` trong bản chạy được phép. Nếu khác, dừng trước ST-14 và E2E. Hai bài này dùng danh mục của bản chạy. Không chép dữ liệu riêng vào repo. ST-14 nhận đường dẫn biên nhận qua `PRIVATE_SHA256`, còn bài Python nhận chuỗi 64 ký tự hex.
- Bộ so sánh giao diện chỉ phát hiện khác ngày chốt, tiêu đề và số liệu đầu tiên. AM kiểm riêng ý nghĩa, kỳ, nguồn và quyền. Số khác biệt không tự quyết định đạt hay trượt.

### Quy ước phát hành trang Tổng quan (`D-029`)

| Nội dung | Nguồn chuẩn | Ai được đổi |
| :--- | :--- | :--- |
| Câu công khai về tòa nhà | `public/data/issue-groups.json`, mã đủ `editorialStatus`, `publishApproved`, `allowPublish` | Miền A, qua PR `ssot-sync` |
| Thứ tự mở đầu | `src/homeOrder.js`, chỉ chứa mã | PR mã nguồn, theo quyết định của Master |
| Bố cục, nhãn, nút | `src/components/resident/PublicOverview.jsx` | PR mã nguồn, 0 tệp trong `public/` |
| Tệp và trường JSON được phép | `scripts/public-assets.snapshot.json` | Cùng PR dữ liệu đã duyệt |
| Gói xem riêng và tệp xác nhận | Ngoài kho mã | Chủ nguồn, AM, người duyệt phát hành |

Không gắn `ssot-sync` cho PR chỉ đổi mã. Nếu cổng phạm vi báo tệp trong `public/`, bỏ tệp đó khỏi PR. Câu trong gói riêng muốn lên web phải đi qua Miền A và cổng biên tập, không chép vào mã.

```bash
npm ci
GITHUB_BASE_REF=main PR_LABELS='[]' node scripts/check-scope-gate.mjs --pr   # so nhánh với origin/main
npm run test:all
# Có gói riêng: dựng vào thư mục mới, rồi quét bản công khai theo nội dung gói
node scripts/build-private-overview.mjs --packet "$PACKET" --sha256 "$SHA256" --out "$NEW_DIR"
python3 scripts/test-overview-isolation.py --packet "$PACKET" --private "$NEW_DIR/thevista-portal-standalone.html" --baseline origin/main
```

### Bàn giao và phát hành

Ghi mỗi dòng theo mẫu **phiên bản · phạm vi · phép thử · kết quả · phần chưa kiểm · người xử lý · điều kiện kiểm lại**. Tách ba kết luận về kỹ thuật, nội dung và quyền phát hành. Chỉ công bố kết quả tổng hợp được phép.

Trước khi gộp dữ liệu, chạy `npm run test:all`, `npm run check:scope`, kiểm `--strict-v3`, `--release` và Gate 6 trên đúng phiên bản. Nghiệm thu đủ năm tuyến công khai và trạng thái tài liệu tải về. Sau triển khai, so phiên bản, dữ liệu và đường dẫn thực tế. Nếu lệch, ngừng mở rộng và trình hoàn tác về bản đã duyệt gần nhất. Chỉ kết luận đạt toàn bộ 133 mã khi có kết quả nội dung từng mã. Bản xem riêng luôn tách khỏi phát hành.
