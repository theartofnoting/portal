# ARCHITECTURE.md — Cổng Thông tin Giám sát Cư dân The Vista An Phú

> **Nguyên tắc cốt lõi:** Tối giản đủ dùng (Anti-Over-Engineering · Nguyên tắc 17 `GEMINI.md`), một nguồn sự thật duy nhất (SSOT), an toàn bảo mật ngay từ thiết kế (**Zero-Backend / Zero-PII** ở Giai đoạn 1) và kiểm thử tự động trước khi xuất bản.

---

## 1. Kiến trúc Luồng Dữ liệu Một chiều (Single Source of Truth)

```text
[Google Sheet audit_issues_master (133 dòng × 48 cột)]
            │
            ▼
[audit_issues_master.csv] ──► [File 2 · Hồ sơ chi tiết] ──► [File 1 · Báo cáo Giám sát của Cư dân]
                                                                       │
                                              (Kiểm duyệt Zero-PII & 0 từ cấm)
                                                                       ▼
                                                        [public/data/*.json (06 tệp)]
                                                                       │
                                                                       ▼
                                              [Static SPA (Vite + React + Pure CSS)]
                                                  ├─ Lớp trên: Cư dân phổ thông (VI / EN)
                                                  └─ Lớp gấp gọn: Kiểm toán / Luật sư / CQNN
```

- **Vì sao KHÔNG dựng Backend / Cơ sở dữ liệu ở Giai đoạn 1?**
  - Toàn bộ báo cáo giám sát là dữ liệu **chỉ đọc (read-only)** phục vụ 750 hộ cư dân, kiểm toán viên, luật sư và cơ quan chức năng.
  - Kiến trúc **100% Static SPA + JSON** loại bỏ gần như toàn bộ bề mặt tấn công máy chủ (SQLi, SSRF, chiếm quyền quản trị, lộ khóa API), chịu tải hàng chục nghìn lượt truy cập đồng thời với chi phí **`0 đ`** trên GitHub Pages / Cloudflare Pages.
  - Không thêm bảng DB trung gian, không thêm cột Sheet mới, không tạo hệ quy tắc song song.

---

## 2. Cấu trúc Thư mục Tối giản

```text
portal/
├── ARCHITECTURE.md                 # Tài liệu kiến trúc & bảo mật (tệp này)
├── README.md                       # Hướng dẫn chạy cục bộ, cập nhật JSON & chuyển quyền repo
├── index.html                      # Khai báo CSP nghiêm ngặt, no-referrer, SEO meta
├── vite.config.js                  # base: './' (tương thích subpath GitHub Pages), sourcemap: false
├── scripts/
│   └── validate-data.mjs           # Bộ 04 cổng kiểm thử tự động (Security, ./, 130/130, Anti-Spin, Zero-PII)
├── .github/workflows/
│   └── deploy.yml                  # CI/CD: npm ci → npm run validate → npm run build → GitHub Pages
├── public/
│   ├── config/
│   │   ├── site-config.json        # Cấu hình chung (VI/EN, 750 căn, trần 03 ủy quyền)
│   │   └── community-fund.json     # Cờ bật/tắt quỹ cộng đồng (mặc định enabled: false)
│   └── data/
│       ├── overview-metrics.json   # 04 lớp tiền phơi nhiễm, quy đổi bình quân 1/750, 08 FAQ
│       ├── timeline.json           # 06 mốc thời gian 11/2023 → 12/2026
│       ├── issue-groups.json       # 05 Nhóm quyền lợi + đủ 130 mã gốc + 3 mã con (ẩn danh)
│       ├── accountability.json     # Số liệu động Don_01..Don_06 (Vai trò 1/2/3) + 20 mã Nội bộ
│       ├── resident-actions.json   # 05 Actionable Items + cấu hình công cụ Việc 5
│       └── documents.json          # Danh mục PDF tóm tắt kèm mã SHA-256 kiểm chứng phía trình duyệt
└── src/
    ├── main.jsx                    # Điểm vào React 18
    ├── index.css                   # Bảng màu trang nhã (Ivory/Navy/Teal/Bronze), Dark Mode & Print A4
    ├── App.jsx                     # Luồng 05 khối tự nhiên (60s Brief → 05 Quyền lợi → 05 Việc → FAQ → Hub)
    ├── components/
    │   ├── ActionModal.jsx         # 05 công cụ tương tác (Zalo, In A4, Biểu quyết, Che PII, Mô phỏng Việc 5)
    │   └── VerificationHub.jsx     # Lớp gấp gọn: 06 kênh đơn, tra cứu 133 dòng, xuất CSV, kiểm chứng SHA-256
    └── utils/
        ├── sha256.js               # Tính SHA-256 hoàn toàn trên trình duyệt (Web Crypto API)
        └── zaloCardCanvas.js       # Xuất ảnh thẻ tóm tắt 4:5 (1080×1350 PNG) trên trình duyệt
```

---

## 3. Bảo mật Frontend (Đang thực thi bằng mã & CI Gate)

1. **Content Security Policy (CSP) khép kín (`index.html`):**
   - `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none';`
   - **0 CDN bên thứ ba** (không gọi Google Fonts, không gắn Google Analytics / tracker), bảo vệ quyền riêng tư tuyệt đối cho cư dân truy cập.
   - Gắn `referrer-policy: no-referrer` và `X-Content-Type-Options: nosniff`.
2. **Chống XSS tuyệt đối:**
   - **Cấm `dangerouslySetInnerHTML`**, cấm `eval()`, cấm `innerHTML` trong toàn bộ `src/`. React tự động escape toàn bộ chuỗi hiển thị từ JSON.
   - `scripts/validate-data.mjs` tự động chặn build nếu phát hiện bất kỳ dòng nào gọi `dangerouslySetInnerHTML` hoặc `innerHTML`.
3. **Zero-PII & Chống bắt bẻ (Anti-Spin):**
   - Không lưu hay công khai tên cá nhân, số CCCD, số điện thoại, số căn hộ cụ thể, số tài khoản ngân hàng cá nhân, hình con dấu hay chữ ký tay.
   - `scripts/validate-data.mjs` tự động quét 100% `public/data/*.json` và `src/` theo danh mục từ cấm & cụm dễ bị bắt bẻ (`docs/banned_terms.md`), đồng thời kiểm tra khớp đủ **`130` mã gốc + `3` mã con (`NH04A–C`)** và `0` mã lịch sử `PB07–PB08`.
4. **Xử lý hoàn toàn phía trình duyệt (Local-First Privacy):**
   - Tiến độ tích chọn `05` việc làm ngay lưu trong `localStorage` máy cư dân (không gửi về máy chủ).
   - Công cụ kiểm chứng `SHA-256` (`Web Crypto API`) và xuất thẻ ảnh Zalo PNG (`Canvas`) chạy 100% cục bộ trên trình duyệt — không có tệp nào của cư dân bị đẩy lên mạng.

---

## 4. Bản thiết kế Bảo mật Backend (Chỉ kích hoạt ở Giai đoạn 2 khi bật thật Việc 5 — Kiểm đếm HNNCC)

Hiện tại **Việc 5** trên cổng tĩnh là **mô phỏng trải nghiệm Zero-PII** để cư dân và Tổ 5 Tháp thống nhất quy trình trước ngày HNNCC. Khi triển khai thật cho kỳ họp bầu BQT mới, áp dụng kiến trúc tối giản & bảo mật sau (tuân thủ pháp luật bảo vệ dữ liệu cá nhân):

1. **Nguyên tắc Zero-ID-Storage (Không lưu kho CCCD / Sổ hồng):**
   - Chủ hộ đối chiếu `01` lần với **Tổ xác thực 5 Tháp** (bằng thông báo phí đã che số tiền/TK hoặc bảo lãnh 2 hàng xóm cùng tầng).
   - Sau khi xác thực, hệ thống **xóa ngay ảnh đối chiếu** và chỉ lưu bản ghi tối thiểu: `{ unit_hash, tower_id, area_sqm, role_type, attendance_status, proxy_rep_hash, updated_at }`.
2. **Khóa toàn vẹn `01 Căn hộ = 01 Bản ghi duy nhất`:**
   - Ràng buộc `UNIQUE(unit_hash)` tại tầng CSDL (PostgreSQL / Supabase với **Row-Level Security — RLS** bật mặc định).
   - Nếu có yêu cầu đăng ký trùng `unit_hash`, hệ thống khóa ở trạng thái `CONFLICT_PENDING` để Tổ xác thực gọi xác minh trực tiếp với chính chủ — chặn tài khoản ảo phá rối.
3. **Kiểm soát trần ủy quyền phía máy chủ (Server-Side Enforcement):**
   - Không tin kiểm tra phía trình duyệt; hàm RPC/transaction phía máy chủ khóa cứng điều kiện `COUNT(proxy_rep_hash) < 3` (khớp `D013 Điều 6.4(c)` hoặc ngưỡng thể lệ kỳ họp đã công bố) trong cùng transaction để chống race condition.
4. **Ẩn danh bảng Kiểm đếm Song song (Parallel Vote Audit):**
   - Mỗi căn hộ đã xác thực nhận một mã ngẫu nhiên bí mật `receipt_code` (`VD: T4-8F2A`) sinh từ `HMAC-SHA256(unit_id, server_secret)`.
   - API công khai chỉ trả về `{ receipt_code, area_sqm, ballot_choice, recorded_at }` kèm tổng cộng theo **02 mẫu số** (`/750 căn` và `/95.422 m²`) — bảo đảm bỏ phiếu kín tuyệt đối, đồng thời cho phép từng chủ hộ tự kiểm tra dòng của mình.
5. **Phòng vệ hạ tầng Backend:**
   - HTTPS bắt buộc, CORS chỉ mở đúng origin tên miền chính thức của cổng cư dân.
   - Rate limiting theo IP + mã xác thực dùng 1 lần (chống spam/brute-force).
   - Nhật ký kiểm toán chỉ ghi nối (append-only audit log) cho mọi thao tác duyệt của Tổ xác thực 5 Tháp; tự động hủy toàn bộ dữ liệu tạm sau khi HNNCC kết thúc và chốt biên bản (data retention minimization).

---

## 5. Bốn Cổng Kiểm thử Tự động (`npm run check`)

Mọi thay đổi trước khi xuất bản lên GitHub Pages đều đi qua `.github/workflows/deploy.yml`:
1. **Gate 1 (Security & Build):** 0 `dangerouslySetInnerHTML`, có thẻ `Content-Security-Policy`, `base: './'`, `vite build` không lỗi.
2. **Gate 2 (Relative Paths & Schema):** Toàn bộ tài sản/JSON dùng đường dẫn tương đối `./`.
3. **Gate 3 (130/130 SSOT Coverage, Anti-Spin & Zero-PII):** Khớp `130` mã gốc + `3` mã con, `0` `PB07–PB08`, khớp chính xác số liệu vai trò `Don_01..Don_06` giữa `issue-groups.json` và `accountability.json`, `0` từ cấm / cụm chống bắt bẻ, `0` số tài khoản dài hay tên cá nhân.
4. **Gate 4 (Production Bundle):** Kiểm tra sản phẩm trong `dist/` sạch đường dẫn gốc tuyệt đối `/` cho tài sản cục bộ.
