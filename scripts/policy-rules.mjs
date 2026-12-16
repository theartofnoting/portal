export const FORBIDDEN_PHRASES = [
  'chưa có xác nhận của ngân hàng',
  'chưa có xác nhận độc lập từ ngân hàng',
  'xác nhận khối tm/chdv không đóng',
  'đấu tranh',
  'cố tình giữ',
  'chiếm đoạt',
  'trốn thuế',
  'thanh tra sở xây dựng',
  'chi cục thuế',
  'thanh tra thuế',
  'khuất tất',
  'lạm quyền',
  'giả mạo',
  'saigon south',
  'phú mỹ hưng',
  'công ty thành công',
  'tnhh thành công',
  'bảo vệ thành công',
  '480 tỷ',
  '342 tỷ',
  '148 tỷ',
  'trần xuân phương',
  'nguyễn hoàng minh triết',
  'nguyễn văn triển',
  'võ thái thanh linh',
  'phạm ngọc trâm',
  'nguyễn vũ hiền',
  'nguyễn thị thịnh',
  'nguyễn đức bon',
  'lawrence',
  'llyod'
];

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
