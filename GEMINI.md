<!-- version: v1.0.0 | updated: 2026-12-16 | domain: web-portal-public | master: github:theartofnoting/portal -->
# GEMINI.md — Router Cổng Thông Tin Công Khai (`theartofnoting/portal`)

- **Miền làm chủ (Domain-Owned Master):** Repo GitHub công khai `theartofnoting/portal` chỉ làm chủ **mã nguồn giao diện, cấu hình hiển thị, kiểm toán tĩnh, kiểm thử E2E và tài liệu kỹ thuật công khai**.
- **Ranh giới kho dữ liệu:** Toàn bộ dữ liệu nghiệp vụ nguồn, hồ sơ kiểm toán chi tiết, mẫu soạn thảo kiến nghị và tài liệu tác chiến nội bộ nằm tại **kho lưu trữ riêng tư** và tuyệt đối không sao chép vào repo công khai này.

## 1. Giới hạn Cứng (Hard Constraints — Không Vượt Quyền & Chống Rò Rỉ)

1. **Chống rò rỉ dữ liệu nội bộ (Public-Repo Leak Prevention):** Cấm tuyệt đối đưa lên repo này các tệp soạn đơn/kiểm toán nội bộ, liên kết hoặc File ID đám mây riêng, đường dẫn máy nội bộ, mẫu dự án khác, hoặc tệp nguồn `.docx`, `.doc`, `.xlsx`, `.ipynb`, `.sqlite`, `.db`, `.csv`.
2. **Không sửa vượt quyền dữ liệu SSOT (`ADR-006`):** Cấm tự ý chỉnh sửa `public/data/*.json` hoặc `public/config/*.json` trong các tác vụ giao diện/CI. Mọi thay đổi dữ liệu công khai phải đi qua PR có nhãn `ssot-sync` hoặc xác nhận `[x] SSOT_SYNC_APPROVED`.
3. **Bảo toàn hàng rào bảo mật & Zero-PII:** Giữ nguyên CSP production chặt (`script-src 'self'`, `font-src 'self'`), `0` CDN/tracker ngoài, `0` `dangerouslySetInnerHTML`/`.innerHTML`/`eval(`, `0` font `Georgia`/`Times New Roman`, `0` từ cấm/quy kết/PII, và giữ `community-fund.json` mặc định `"enabled": false`.
4. **Không trùng tên & không mở rộng ngoài phạm vi:** Không tạo tệp bản sao/backup/archive hoặc tệp trùng tên trong repo; giữ kiến trúc tối giản đủ dùng (Static SPA + Pure CSS + Vite).
5. **Bảo toàn tuyến & tương thích triển khai:** Giữ `base: './'`, 4 hash routes (`#/tong-quan`, `#/lo-trinh`, `#/hanh-dong`, `#/kiem-chung`) và khả năng chạy offline `file://` qua `dist/thevista-portal-standalone.html`.
6. **Khóa phiên bản tài liệu điều hướng:** Mọi chỉnh sửa `GEMINI.md` hoặc `skills/*.md` phải cập nhật `version` + `updated` tại dòng 1 và đồng bộ SHA-256 trong `version-lock.json`.

## 2. Bảng Định Tuyến Đọc Tài Liệu (Progressive Disclosure)

| Nhiệm vụ | Mở đúng tệp cần thiết |
| :--- | :--- |
| Xây dựng / chỉnh sửa UI, route, bản in A4, thẻ Zalo hoặc kiểm tra JSON public | `skills/web_portal.md` |
| Hiểu kiến trúc tổng thể, Stakeholder Matrix, luồng 4 hash routes | `ARCHITECTURE.md` |
| Tra quyết định thiết kế đã khóa (`ADR-001`..`ADR-011`) | `docs/ADR.md` |
| Kiểm tra ma trận phòng vệ, quy trình CI Gate & Rollback | `docs/SAFEGUARDS.md` |
| Kiểm tra khóa phiên bản tài liệu điều hướng trong repo | `version-lock.json` |

## 3. Checklist Bàn Giao Bắt Buộc (Delivery Checklist)

- [ ] Chạy `npm run test:all` đạt **100%** (QA Gates 1–4 + Integrity Audit 7 nhóm + Build + Standalone + Chromium E2E `14/14`).
- [ ] Chạy `npm run check:scope` xác nhận không chỉnh sửa trái phép `public/data/` hoặc `public/config/`.
- [ ] Xác nhận `version-lock.json` khớp 1-1 mã phiên bản, ngày cập nhật và SHA-256 của `GEMINI.md` và `skills/web_portal.md`.
- [ ] Xác nhận `git status` sạch, `0` tệp tạm, `0` rò rỉ liên kết/ID/tệp nội bộ (`Group 7 PASS`).
- [ ] Xác nhận workflow GitHub Actions (`ci.yml` / `deploy.yml`) xanh sau khi đẩy lên GitHub.
