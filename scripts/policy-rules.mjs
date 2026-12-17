// Synchronized with Domain A SSOT banned-terms policy (CI/build-time only; never bundled into public/ or dist/).
export const BANNED_INTERNAL_RUBRIC_LABELS = [
  'chuỗi nhân quả và 03 tầng tác động',
  '03 tầng tác động',
  'tầng 1 (thiệt hại thực tế)',
  'tầng 2 (nguy cơ thiệt hại tài chính)',
  'tầng 3 (ảnh hưởng quyền lợi',
  '04 trụ cột chứng minh',
  'công thức 06 bước khép kín',
  '04 lớp số liệu độc lập',
  'định tuyến xử lý:',
  'đầu mối liên quan:',
  'con số 23 trước đây chỉ là đơn vị quy đổi',
  'emergency repair'
];

export const FORBIDDEN_PHRASES = [
  'sai phạm chắc chắn',
  'bác bỏ hoàn toàn',
  'thừa nhận',
  'thụ động',
  'đang hưởng hợp đồng',
  'cố tình giữ',
  'giảm lãi',
  'giả dối',
  'giả mạo',
  'che giấu',
  'khai báo sai sự thật',
  'ngang nhiên',
  'nhét ẩn',
  'thao túng',
  'lập lờ',
  'gài bẫy',
  'xóa trắng',
  'chiếm đoạt',
  'trốn thuế',
  'đấu tranh',
  'hóa đơn ẩn danh',
  'tài khoản riêng cbre',
  'chưa có xác nhận của ngân hàng',
  'chưa có xác nhận độc lập từ ngân hàng',
  'chưa có xác nhận độc lập của ngân hàng',
  'xác nhận khối tm/chdv không đóng',
  'thanh tra sở xây dựng',
  'thanh tra sxd',
  'chi cục thuế',
  'thanh tra thuế',
  'lạm quyền',
  'khuất tất',
  'chốt hướng b',
  'chốt hướng a',
  'không hạ mức',
  'nam sài gòn',
  'saigon south',
  'nhà bè',
  'phú mỹ hưng',
  '124.789',
  '127 tỷ',
  '1.840',
  '480 tỷ',
  '342 tỷ',
  '148 tỷ',
  'phú hưng thịnh',
  'công ty thành công',
  'tnhh thành công',
  'bảo vệ thành công',
  'thành công việt',
  '1017/qđ-ubnd',
  '116605084999',
  'bà võ thái thanh linh',
  'võ thái thanh linh',
  'bà linh',
  'lawrence eze mbanu',
  'nguyễn vũ hiền',
  'trần xuân phương',
  'nguyễn hoàng minh triết',
  'nguyễn văn triển',
  'phạm ngọc trâm',
  'nguyễn thị thịnh',
  'nguyễn đức bon',
  'lawrence',
  'llyod',
  'cao đoàn ngọc thủy',
  // Terminology & text-hygiene hard guards synchronized with Domain A v2.0.0 (D-013)
  'chủ hộ',
  'kéo sao kê',
  'kéo dữ liệu',
  'mũi nhọn',
  'khóa 2 lớp',
  'chặn kẽ hở',
  'đất lành chim đậu',
  'extraordinary agm',
  'dual-layer lock',
  'dual lock',
  'commercial exploitation',
  'financial charter',
  'open quotes',
  'cr-101',
  'cr-301',
  '&nbsp;',
  // Wave 1 terminology & TH03/PB02 parity guards synchronized with Domain A v2.0.1 (D-014)
  'kiểm toán độc lập từ cư dân',
  'đối chiếu kiểm toán độc lập từ cư dân',
  '14 số hóa đơn',
  'referencing 14 invoices',
  '.; đơn',
  'chốt ranh giới',
  'trần ủy quyền',
  'kiểm đếm song song',
  ...BANNED_INTERNAL_RUBRIC_LABELS
];

export const SCAN_EXEMPTIONS = [['nghiêm cấm che giấu', 'nghiêm cấm [nội dung điều 5]']];

export function normalizeForPolicyScan(rawText) {
  let out = String(rawText || '').toLowerCase();
  for (const [oldStr, newStr] of SCAN_EXEMPTIONS) {
    out = out.replaceAll(oldStr, newStr);
  }
  return out;
}

export const BANK_ACCOUNT_PATTERNS = [/\b001-\d{6}-\d{3}\b/, /\b11800\d{7}\b/, /\b007100\d{7}\b/];

export const PHONG_TOA_RE = /(?<!không dùng từ )(?<!không dùng từ ["'])phong tỏa(?:\s*["'])?\s*(?:tài khoản|quỹ|chi tiêu)/i;

export const FORBIDDEN_CDNS = [
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdn.jsdelivr.net',
  'unpkg.com',
  'cdnjs.cloudflare.com',
  'googletagmanager.com',
  'google-analytics.com'
];

export const MANDATORY_GOVERNANCE_FILES = [
  'AGENTS.md',
  'DECISIONS.md',
  'DESIGN.md',
  'LEARN.md',
  'QA_PROCESS.md',
  'ARCHITECTURE.md',
  'docs/ARCHITECTURE_PLAYBOOK.md',
  '.agents/skills/thevista-portal/SKILL.md'
];
