<!-- version: v1.4.0 | updated: 2026-12-23 | domain: web-portal-public | master: github:theartofnoting/portal -->
# GEMINI.md — Router Cổng Thông Tin Công Khai (`theartofnoting/portal`)

- **Miền làm chủ (Domain-Owned Master):** Repo GitHub công khai `theartofnoting/portal` chỉ làm chủ **mã nguồn giao diện, cấu hình hiển thị, kiểm toán tĩnh, kiểm thử E2E và tài liệu kỹ thuật công khai**.
- **Ranh giới kho dữ liệu:** Toàn bộ dữ liệu nghiệp vụ nguồn, hồ sơ kiểm toán chi tiết, mẫu soạn thảo kiến nghị và tài liệu tác chiến nội bộ nằm tại **kho lưu trữ riêng tư** và tuyệt đối không sao chép vào repo công khai này.

## 0. Bắt đầu phiên

Đọc `GEMINI.md` → `AGENTS.md` → [mục 5 của cẩm nang kiến trúc](docs/ARCHITECTURE_PLAYBOOK.md). Làm đủ các bước Gate 0 tại đó trước khi đọc hoặc sửa mã. Bảng ở mục 2 giúp tìm đúng phần cần tra sau khi đã đáp ứng các yêu cầu bắt buộc.

Khi hậu kiểm Website, đối chiếu trạng thái làm việc, HEAD của nhánh từ xa và các commit liên quan. Kiểm tra riêng kết quả CI, lần triển khai và bản đang phục vụ. So sánh với mốc độc lập theo D-022. Ghi rõ phần chưa kiểm chứng.

## 1. Giới hạn Cứng (Hard Constraints — Không Vượt Quyền & Chống Rò Rỉ)

1. **Chống rò rỉ dữ liệu nội bộ (Public-Repo Leak Prevention):** Cấm tuyệt đối đưa lên repo này các tệp soạn đơn/kiểm toán nội bộ, liên kết hoặc File ID đám mây riêng, đường dẫn máy nội bộ, mẫu dự án khác, hoặc tệp nguồn `.docx`, `.doc`, `.xlsx`, `.ipynb`, `.sqlite`, `.db`, `.csv`.
2. **Không sửa vượt quyền dữ liệu SSOT (`ADR-006`) & Zero-Hardcode 100% (`D-010`–`D-011`):** Cấm tự ý chỉnh sửa `public/data/*.json` hoặc `public/config/*.json` trong các tác vụ giao diện/CI (chỉ đi qua PR `ssot-sync` hoặc `SSOT_SYNC_APPROVED`), đồng thời cấm hard-code số liệu sống, mốc sự kiện, nhãn dự án, bảng màu Zalo cũ hay mẫu văn bản vào `src/`.
3. **Bảo toàn hàng rào bảo mật & Zero-PII (`scripts/policy-rules.mjs`):** Giữ nguyên CSP production chặt (`script-src 'self'`, `font-src 'self'`), `0` CDN/tracker ngoài, `0` `dangerouslySetInnerHTML`/`.innerHTML`/`eval(`, `0` font `Georgia`/`Times New Roman` (dùng `@fontsource/lora` + `@fontsource/be-vietnam-pro`), `0` từ cấm/quy kết/PII, và giữ `community-fund.json` mặc định `"enabled": false`.
4. **Không trùng tên & không mở rộng ngoài phạm vi:** Không tạo tệp bản sao/backup/archive hoặc tệp trùng tên trong repo; giữ kiến trúc tối giản đủ dùng (Static SPA + Pure CSS + Vite).
5. **Bảo toàn tuyến & tương thích triển khai:** Giữ `base: './'`, **5 hash routes** (`#/tong-quan`, `#/bao-cao(/R1..R5)`, `#/lo-trinh`, `#/hanh-dong`, `#/kiem-chung`) và khả năng chạy offline `file://` qua `dist/thevista-portal-standalone.html`.
6. **Khóa phiên bản 5 tệp chuẩn (`version-lock.json` · `D-026`):** Mọi chỉnh sửa `GEMINI.md`, `AGENTS.md`, `skills/web_portal.md`, `DECISIONS.md` hoặc `docs/ARCHITECTURE_PLAYBOOK.md` phải tăng `version` (so với base commit), cập nhật `updated` tại dòng 1 và đồng bộ SHA-256 trong `version-lock.json`.
7. **Quy tắc giao tiếp bắt buộc (`AGENTS.md` dẫn chiếu):**
   - Báo cáo tối đa **5–10 dòng**, trừ khi được yêu cầu phân tích sâu.
   - Ưu tiên deliverable, vấn đề, giải pháp và kết quả nghiệm thu.
   - Không lặp lại context, kế hoạch hoặc quyết định đã duyệt.
   - Tự xử lý vấn đề trong phạm vi được giao; chỉ hỏi khi có blocker thực sự hoặc quyết định vượt thẩm quyền.
   - Nội dung kỹ thuật chi tiết ghi vào tài liệu quản trị và PR.

## 2. Bảng Định Tuyến Đọc Tài Liệu (Progressive Disclosure)

| Nhiệm vụ | Mở đúng tệp cần thiết |
| :--- | :--- |
| Tra kiến trúc 2 miền, bản đồ JSON & pipeline `ssot-sync` | `docs/ARCHITECTURE_PLAYBOOK.md` |
| Xây dựng / chỉnh sửa UI, route, bản in A4, thẻ Zalo hoặc kiểm tra JSON public | `skills/web_portal.md` |
| Hiểu kiến trúc tổng thể, Stakeholder Matrix, ánh xạ Component ↔ JSON & 5 hash routes | `ARCHITECTURE.md` |
| Tra quyết định còn hiệu lực và mục thay thế mới nhất theo chủ đề, kể cả các mục sau D-022 | `docs/ADR.md` · `DECISIONS.md` |
| Kiểm tra ma trận phòng vệ, quy trình CI Gate & Rollback | `docs/SAFEGUARDS.md` · `QA_PROCESS.md` |
| Kiểm tra khóa phiên bản 5 tệp tài liệu chuẩn trong repo | `version-lock.json` |

## 3. Checklist Bàn Giao Bắt Buộc (Delivery Checklist)

- [ ] Chạy `npm run test:all` đạt **100%** (Policy & Story regressions + Publish Gate + QA Gates 0–4 + Integrity Audit 7 nhóm + Build + Standalone + Chromium E2E `TC-W01..TC-W14` & `TC-G01..TC-G06`).
- [ ] Chạy `npm run check:scope` xác nhận không chỉnh sửa trái phép `public/data/` hoặc `public/config/` và đã tăng phiên bản khi sửa tệp khóa.
- [ ] Xác nhận `version-lock.json` khớp 1-1 mã phiên bản, ngày cập nhật và SHA-256 của đủ **5 tệp chuẩn** (`GEMINI.md`, `AGENTS.md`, `skills/web_portal.md`, `DECISIONS.md`, `docs/ARCHITECTURE_PLAYBOOK.md`).
- [ ] Xác nhận `git status` sạch, `0` tệp tạm, `0` rò rỉ liên kết/ID/tệp nội bộ (`Group 7 PASS`).
- [ ] Xác nhận workflow GitHub Actions (`ci.yml` / `deploy.yml`) xanh sau khi đẩy lên GitHub.
