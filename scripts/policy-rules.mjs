// Synchronized with Domain A SSOT banned-terms policy v2.3.0 (POLICY_RULES_JSON 1.1.0).
// CI/build-time only; never bundled into public/ or dist/.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const BANNED_INTERNAL_RUBRIC_LABELS = [
  'chuỗi nhân quả và 03 tầng tác động',
  'chuỗi nhân quả',
  '03 tầng tác động',
  'tầng 1 (thiệt hại thực tế)',
  'tầng 2 (nguy cơ thiệt hại tài chính)',
  'tầng 3 (ảnh hưởng quyền lợi',
  '04 trụ cột chứng minh',
  '04 trụ cột',
  'công thức 06 bước khép kín',
  '06 bước',
  '04 lớp số liệu độc lập',
  'cơ chế phân vai 03 tầng',
  'định tuyến xử lý:',
  'đầu mối liên quan:',
  'con số 23 trước đây chỉ là đơn vị quy đổi',
  'phạm vi chứng cứ được diễn đạt tự nhiên ngay trong từng mục',
  'vai trò 1',
  'vai trò 2',
  'vai trò 3',
  'tầng 1 (',
  'tầng 2 (',
  'tầng 3 (',
  'emergency repair'
];

export const GATE_FORBIDDEN_INTERNAL_LABELS = [
  'định tuyến xử lý:',
  'đầu mối liên quan:',
  'vai trò 1',
  'vai trò 2',
  'vai trò 3',
  'tầng 1 (',
  'tầng 2 (',
  'tầng 3 (',
  '04 trụ cột',
  '06 bước',
  'chuỗi nhân quả',
  'cơ chế phân vai 03 tầng'
];

export const SELF_REMINDER_BANNED_PHRASES = [
  'không dùng từ',
  'không dùng cụm',
  'tránh dùng từ',
  'tuyệt đối không cộng trùng',
  'tính 1 lần',
  'tính một lần',
  'không rút gọn',
  'không tự ý suy diễn',
  'không tự kết luận',
  'không tạo nghĩa vụ hồi tố',
  'không phải đơn khiếu nại',
  'không quy trách nhiệm sự kiện',
  'không mặc định',
  'không suy diễn',
  'đây mới là giả thuyết',
  'giả thuyết đối chiếu',
  'working hypothesis',
  'giả thuyết thay thế',
  'bối cảnh bổ trợ',
  'tập lọc',
  'chuỗi số khác nhau',
  'distinct numeric strings',
  'parallel independent'
];

export const EDITORIAL_V3_BANNED_PHRASES = [
  '871 bình',
  '871 fire extinguishers',
  '871 extinguishers',
  'parallel independent',
  'bối cảnh bổ trợ',
  'chuỗi số khác nhau',
  'distinct numeric strings',
  'tập lọc',
  'giả thuyết đối chiếu',
  'working hypothesis',
  'giả thuyết thay thế',
  'kênh đơn',
  'khóa chống ủy quyền khống'
];

export const EMPTY_BOILERPLATE_ACTIONS = [
  'yêu cầu đơn vị có thẩm quyền kiểm tra khi cần',
  'đề nghị cơ quan chức năng xem xét xử lý theo quy định',
  'xử lý nghiêm theo quy định pháp luật',
  'kiểm tra làm rõ theo thẩm quyền'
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

// Strict two-step freeze & self-reminder policy (G0.3 / D-023)
export const SAFE_PHONG_TOA_BANK_STATE_RE = /tình trạng phong tỏa\s*\/\s*cầm cố/gi;
export const PHONG_TOA_DEMAND_RE = /(?:phong tỏa|đóng băng)/i;
// Real freeze demands always hard-blocked even on legacy retained datasets:
export const PHONG_TOA_DEMAND_ONLY_RE =
  /(?:đề nghị|yêu cầu|kiến nghị|tạm)?[^.!?\n;]{0,40}\b(?:phong tỏa|đóng băng)\b(?!\s*\/\s*cầm cố)(?:\s+(?:ngay|khẩn|tạm thời|toàn bộ))?\s*(?:tài khoản|quỹ|tiền|chi tiêu|sổ)/i;
// Backward-compatible alias without lookbehind exemptions:
export const PHONG_TOA_RE = PHONG_TOA_DEMAND_ONLY_RE;

export const SELF_REMINDER_META_RE =
  /(?:không dùng từ|không dùng cụm|tránh dùng từ|tuyệt đối không cộng trùng|tính\s*(?:1|một)\s*lần|không rút gọn|không tự ý suy diễn|không tự kết luận|không tạo nghĩa vụ hồi tố|không phải đơn khiếu nại|không quy trách nhiệm sự kiện|không mặc định|không suy diễn)/i;

export const VIETNAMESE_AMPERSAND_RE = /\s&\s/g;

export function findVietnameseAmpersands(rawText) {
  const txt = String(rawText || '');
  const matches = [];
  let m;
  const rx = /\s&\s/g;
  while ((m = rx.exec(txt)) !== null) {
    matches.push({ index: m.index, match: m[0] });
  }
  return matches;
}

export function checkPhongToaStrict(rawText) {
  const raw = String(rawText || '');
  const low = raw.toLowerCase();
  const reasons = [];

  const selfReminderMatches = SELF_REMINDER_BANNED_PHRASES.filter((tok) => low.includes(tok));
  if (SELF_REMINDER_META_RE.test(raw) || selfReminderMatches.length > 0) {
    reasons.push(
      `Self-reminder/internal meta phrasing detected: ${selfReminderMatches.length > 0 ? selfReminderMatches.join(', ') : raw.match(SELF_REMINDER_META_RE)?.[0]}`
    );
  }

  const scrubbed = raw.replace(SAFE_PHONG_TOA_BANK_STATE_RE, ' [VALID_BANK_STATE] ');
  if (PHONG_TOA_DEMAND_RE.test(scrubbed)) {
    reasons.push(`Prohibited phong tỏa / đóng băng wording outside valid bank state: ${scrubbed.match(PHONG_TOA_DEMAND_RE)?.[0]}`);
  }

  return {
    ok: reasons.length === 0,
    selfReminderMatches,
    reasons
  };
}

export function splitEditorialSentences(rawText) {
  const text = String(rawText || '').replace(/\s+/g, ' ').trim();
  if (!text) return [];
  const masked = text
    .replace(/(\d)\.(\d)/g, '$1__DOT__$2')
    .replace(/\bTP\.HCM\b/g, 'TP__DOT__HCM')
    .replace(/(\b[A-ZĐ])\.(?=[A-ZĐ0-9])/g, '$1__DOT__')
    .replace(/(\b(?:Điều|Khoản|Mục|TT|NĐ|QĐ|CV|tr|Sr)\s*\d+)\./gi, '$1__DOT__');
  return masked
    .split(/(?<=[.!?;])\s+(?=[A-ZÀ-Ỹ0-9"“(\[])/)
    .map((s) => s.replaceAll('__DOT__', '.').trim())
    .filter(Boolean);
}

export function countEditorialWords(sentence) {
  const matches = String(sentence || '').match(/[0-9A-Za-zÀ-ỹà-ỹ]+(?:[./-][0-9A-Za-zÀ-ỹà-ỹ]+)*/g);
  return matches ? matches.length : 0;
}

function normalizeSentenceForRepeat(sentence) {
  return String(sentence || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function checkEditorialHygieneV3(
  rawText,
  { lang = 'vi', checkLength = true, checkRepeat = true, checkAmpersand = true } = {}
) {
  const raw = String(rawText || '');
  const norm = normalizeForPolicyScan(raw);
  const errors = [];
  const warnings = [];

  for (const fp of FORBIDDEN_PHRASES) {
    if (norm.includes(fp)) {
      errors.push(`[L2_FORBIDDEN] forbidden/PII/rubric phrase '${fp}'`);
    }
  }
  for (const vp of EDITORIAL_V3_BANNED_PHRASES) {
    if (norm.includes(vp)) {
      errors.push(`[L2_V3_TERMINOLOGY] prohibited v3 term '${vp}'`);
    }
  }
  for (const bp of EMPTY_BOILERPLATE_ACTIONS) {
    if (norm.includes(bp)) {
      errors.push(`[SB01_BOILERPLATE] empty generic action '${bp}'`);
    }
  }
  for (const rx of BANK_ACCOUNT_PATTERNS) {
    if (rx.test(raw)) {
      errors.push('[PII_BANK] raw bank account pattern detected');
    }
  }

  const pt = checkPhongToaStrict(raw);
  if (!pt.ok) {
    for (const r of pt.reasons) errors.push(`[SR_PHONG_TOA] ${r}`);
  }

  if (lang === 'vi' && checkAmpersand && findVietnameseAmpersands(raw).length > 0) {
    errors.push("[CL01_AMPERSAND] Vietnamese text uses ' & ' instead of ' và '");
  }

  const sentences = splitEditorialSentences(raw);
  const wordCounts = sentences.map((s) => countEditorialWords(s));

  if (checkLength) {
    sentences.forEach((sTxt, i) => {
      const wc = wordCounts[i];
      if (wc >= 80) {
        errors.push(`[L1_LONG_HARD] sentence has ${wc} words (>= 80): '${sTxt.slice(0, 70)}'`);
      } else if (wc >= 55) {
        warnings.push(`[L1_LONG_WARN] sentence has ${wc} words (>= 55): '${sTxt.slice(0, 70)}'`);
      }
    });
  }

  if (checkRepeat && sentences.length >= 2) {
    const counts = new Map();
    for (const sTxt of sentences) {
      const ns = normalizeSentenceForRepeat(sTxt);
      if (ns.split(' ').filter(Boolean).length >= 12) {
        const next = (counts.get(ns) || 0) + 1;
        counts.set(ns, next);
        if (next === 2) {
          errors.push(`[L4_REPEAT] repeated sentence (>= 12 words): '${sTxt.slice(0, 70)}'`);
        }
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    sentenceCount: sentences.length,
    maxSentenceWords: wordCounts.length > 0 ? Math.max(...wordCounts) : 0
  };
}

export function checkCrossFieldRepetition(fieldsMap) {
  const errors = [];
  const seenIn = new Map();
  for (const [fname, val] of Object.entries(fieldsMap || {})) {
    if (typeof val !== 'string') continue;
    for (const sent of splitEditorialSentences(val)) {
      const ns = normalizeSentenceForRepeat(sent);
      if (ns.split(' ').filter(Boolean).length < 12) continue;
      const prev = seenIn.get(ns);
      if (prev && prev !== fname) {
        errors.push(`[L4_CROSS_REPEAT] repeated >=12-word idea between '${prev}' and '${fname}': '${sent.slice(0, 70)}'`);
      } else {
        seenIn.set(ns, fname);
      }
    }
  }
  return errors;
}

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
  'GEMINI.md',
  'LEARN.md',
  'QA_PROCESS.md',
  'ARCHITECTURE.md',
  'docs/ARCHITECTURE_PLAYBOOK.md',
  'skills/web_portal.md',
  '.agents/skills/thevista-portal/SKILL.md',
  'version-lock.json'
];

export const VERSION_LOCK_META = Object.freeze({
  schemaVersion: '1.0',
  domain: 'web-portal-public',
  master: 'github:theartofnoting/portal'
});

export const VERSION_LOCK_FILES = Object.freeze([
  'AGENTS.md',
  'DECISIONS.md',
  'GEMINI.md',
  'docs/ARCHITECTURE_PLAYBOOK.md',
  'skills/web_portal.md'
]);

export const VERSION_LOCK_HEADER_RE =
  /^<!--\s*version:\s*(v\d+\.\d+\.\d+)\s*\|\s*updated:\s*(\d{4}-\d{2}-\d{2})\s*\|\s*domain:\s*web-portal-public\s*\|\s*master:\s*github:theartofnoting\/portal\s*-->$/;

const SEMVER_V_RE = /^v\d+\.\d+\.\d+$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SHA256_HEX_RE = /^[a-f0-9]{64}$/;

function isValidIsoDate(val) {
  if (typeof val !== 'string' || !ISO_DATE_RE.test(val)) return false;
  const [y, m, d] = val.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function isSafeRepoRelativePath(rel) {
  if (typeof rel !== 'string' || !rel || rel.includes('\0') || rel.includes('\\')) return false;
  if (path.isAbsolute(rel) || rel.startsWith('/')) return false;
  const parts = rel.split('/');
  return parts.every((seg) => seg.length > 0 && seg !== '.' && seg !== '..');
}

export function verifyVersionLock({
  rootDir,
  lockObj,
  governedFiles = VERSION_LOCK_FILES,
  discoveredExtraFiles = []
} = {}) {
  const metaErrors = [];
  const setErrors = [];
  const fileErrors = [];
  const checksums = {};

  if (!lockObj || typeof lockObj !== 'object' || Array.isArray(lockObj)) {
    return {
      ok: false,
      metaOk: false,
      exactSetMatch: false,
      metaErrors: ['version-lock.json root must be a JSON object'],
      setErrors: [],
      fileErrors: [],
      errors: ['version-lock.json root must be a JSON object'],
      checksums
    };
  }

  if (lockObj.schemaVersion !== VERSION_LOCK_META.schemaVersion) {
    metaErrors.push(`invalid schemaVersion "${lockObj.schemaVersion}" (expected "${VERSION_LOCK_META.schemaVersion}")`);
  }
  if (lockObj.domain !== VERSION_LOCK_META.domain) {
    metaErrors.push(`invalid domain "${lockObj.domain}" (expected "${VERSION_LOCK_META.domain}")`);
  }
  if (lockObj.master !== VERSION_LOCK_META.master) {
    metaErrors.push(`invalid master "${lockObj.master}" (expected "${VERSION_LOCK_META.master}")`);
  }
  if (!isValidIsoDate(lockObj.updated)) {
    metaErrors.push(`invalid updated date "${lockObj.updated}" (expected valid YYYY-MM-DD)`);
  }

  const filesObj = lockObj.files;
  if (!filesObj || typeof filesObj !== 'object' || Array.isArray(filesObj)) {
    setErrors.push('version-lock.json "files" must be a JSON object');
  } else {
    const expectedSet = [...governedFiles].sort();
    const lockedKeys = Object.keys(filesObj).sort();

    for (const rel of lockedKeys) {
      if (!isSafeRepoRelativePath(rel)) {
        setErrors.push(`unsafe or invalid locked path "${rel}"`);
      }
    }
    const unexpectedExtra = [...new Set(discoveredExtraFiles)].filter((rel) => !expectedSet.includes(rel)).sort();
    for (const rel of unexpectedExtra) {
      setErrors.push(`unexpected unlocked governed file "${rel}"`);
    }

    const missingInLock = expectedSet.filter((rel) => !lockedKeys.includes(rel));
    const extraInLock = lockedKeys.filter((rel) => !expectedSet.includes(rel));
    if (missingInLock.length > 0) {
      setErrors.push(`missing entries in version-lock.json: [${missingInLock.join(', ')}]`);
    }
    if (extraInLock.length > 0) {
      setErrors.push(`unexpected entries in version-lock.json: [${extraInLock.join(', ')}]`);
    }

    const rootResolved = path.resolve(rootDir);
    for (const rel of expectedSet) {
      if (!isSafeRepoRelativePath(rel)) {
        fileErrors.push(`${rel}: unsafe path in governedFiles`);
        continue;
      }
      const entry = filesObj[rel];
      const abs = path.resolve(rootResolved, rel);
      if (abs !== rootResolved && !abs.startsWith(rootResolved + path.sep)) {
        fileErrors.push(`${rel}: resolved path escapes repository root`);
        continue;
      }
      if (!fs.existsSync(abs)) {
        fileErrors.push(`${rel}: governed file missing on disk`);
        continue;
      }
      const stat = fs.lstatSync(abs);
      if (stat.isSymbolicLink() || !stat.isFile()) {
        fileErrors.push(`${rel}: governed path must be a regular file (not symlink/directory)`);
        continue;
      }

      const buf = fs.readFileSync(abs);
      const actualSha = crypto.createHash('sha256').update(buf).digest('hex');
      checksums[rel] = actualSha;

      const content = buf.toString('utf8');
      const firstLine = content.split(/\r?\n/, 1)[0] || '';
      const m = firstLine.match(VERSION_LOCK_HEADER_RE);
      if (!m) {
        fileErrors.push(`${rel}: missing or malformed line-1 version header`);
      } else if (!isValidIsoDate(m[2])) {
        fileErrors.push(`${rel}: invalid calendar date in line-1 header (${m[2]})`);
      }

      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
        fileErrors.push(`${rel}: missing or invalid entry object in version-lock.json`);
        continue;
      }
      if (!SEMVER_V_RE.test(String(entry.version || ''))) {
        fileErrors.push(`${rel}: invalid lock version "${entry.version}"`);
      }
      if (!isValidIsoDate(entry.updated)) {
        fileErrors.push(`${rel}: invalid lock updated date "${entry.updated}"`);
      }
      if (!SHA256_HEX_RE.test(String(entry.sha256 || ''))) {
        fileErrors.push(`${rel}: invalid lock sha256 digest format`);
      } else if (actualSha !== entry.sha256) {
        fileErrors.push(`${rel}: sha256 mismatch (actual=${actualSha} vs lock=${entry.sha256})`);
      }

      if (m && (m[1] !== entry.version || m[2] !== entry.updated)) {
        fileErrors.push(`${rel}: header (${m[1]} @ ${m[2]}) != lock (${entry.version} @ ${entry.updated})`);
      }
    }
  }

  const errors = [...metaErrors, ...setErrors, ...fileErrors];
  return {
    ok: errors.length === 0,
    metaOk: metaErrors.length === 0,
    exactSetMatch: setErrors.length === 0,
    metaErrors,
    setErrors,
    fileErrors,
    errors,
    checksums
  };
}

export function compareSemver(a, b) {
  const ma = String(a || '').match(/^v(\d+)\.(\d+)\.(\d+)$/);
  const mb = String(b || '').match(/^v(\d+)\.(\d+)\.(\d+)$/);
  if (!ma || !mb) return null;
  for (let i = 1; i <= 3; i++) {
    const na = Number(ma[i]);
    const nb = Number(mb[i]);
    if (na !== nb) return na > nb ? 1 : -1;
  }
  return 0;
}

export function verifyVersionBumpAgainstBase({
  baseLockObj,
  headLockObj,
  changedFiles = [],
  governedFiles = VERSION_LOCK_FILES
} = {}) {
  const errors = [];
  const baseFiles =
    baseLockObj && typeof baseLockObj === 'object' && baseLockObj.files && typeof baseLockObj.files === 'object'
      ? baseLockObj.files
      : {};
  const headFiles =
    headLockObj && typeof headLockObj === 'object' && headLockObj.files && typeof headLockObj.files === 'object'
      ? headLockObj.files
      : {};
  const changedSet = new Set(changedFiles);

  for (const rel of governedFiles) {
    const baseEntry = baseFiles[rel];
    const headEntry = headFiles[rel];
    // Newly added canonical file (not present in base version-lock.json) does not require a bump.
    if (!baseEntry || !headEntry) continue;

    const hashChanged = baseEntry.sha256 !== headEntry.sha256;
    const listedChanged = changedSet.has(rel);
    if (!hashChanged && !listedChanged) continue;

    if (hashChanged) {
      const cmp = compareSemver(headEntry.version, baseEntry.version);
      if (cmp === null) {
        errors.push(`${rel}: invalid semver for bump check (${baseEntry.version} -> ${headEntry.version})`);
      } else if (cmp <= 0) {
        errors.push(
          `${rel}: content changed relative to base commit without bumping version (${baseEntry.version} -> ${headEntry.version})`
        );
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors
  };
}


