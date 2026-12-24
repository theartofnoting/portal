/**
 * Pure domain helpers decoupled from React components for deterministic
 * unit testing (W1.1 / W1.2).
 */
import { matchesPortalItemQuery } from './storyAdapter.js';

export const TAB_ROUTES = Object.freeze({
  overview: '#/tong-quan',
  reports: '#/bao-cao',
  roadmap: '#/lo-trinh',
  actions: '#/hanh-dong',
  verify: '#/kiem-chung'
});

export const INITIAL_REPORTS_VIEW = Object.freeze({
  levelFilter: 'ALL',
  expandedCode: null,
  showAllReportRows: false
});

export const INITIAL_VERIFY_VIEW = Object.freeze({
  query: '',
  rightFilter: 'ALL',
  petFilter: 'ALL',
  roleFilter: 'ALL',
  levelFilter: 'ALL',
  advFiltersOpen: false,
  expandedCode: null,
  showAllRows: false
});

export const DEFAULT_ISSUE_CODE_PREFIXES = Object.freeze([
  'QT', 'HN', 'CQ', 'HS', 'BT', 'DT', 'PB', 'VH', 'NH', 'TH', 'AT', 'NS'
]);

const DEFAULT_ISSUE_CODE_RE = /\b((?:QT|HN|CQ|HS|BT|DT|PB|VH|NH|TH|AT|NS)\d{2}[A-C]?)\b/g;

export function parseRouteFromHash(rawHash = '') {
  const raw = String(rawHash || '');
  const lower = raw.toLowerCase();
  if (lower.startsWith('#/bao-cao')) {
    const match = raw.match(/^#\/bao-cao\/(r[1-5])/i);
    // Any other segment is only a request; App opens it when the code passed the editorial gate (D-028).
    const issue = match ? null : raw.match(/^#\/bao-cao\/([^/?#]+)\/?$/i);
    return {
      tab: 'reports',
      rightId: match ? match[1].toUpperCase() : null,
      ...(issue ? { issueCode: issue[1].toUpperCase() } : {})
    };
  }
  if (lower.startsWith('#/lo-trinh')) return { tab: 'roadmap', rightId: null };
  if (lower.startsWith('#/hanh-dong')) return { tab: 'actions', rightId: null };
  if (lower.startsWith('#/kiem-chung')) return { tab: 'verify', rightId: null };
  return { tab: 'overview', rightId: null };
}

export function buildRouteHash(tabKey, subRightId = null) {
  let hash = TAB_ROUTES[tabKey] || TAB_ROUTES.overview;
  if (tabKey === 'reports' && subRightId) {
    hash = `${TAB_ROUTES.reports}/${subRightId}`;
  }
  return hash;
}

export function getRouteDocumentTitle({
  tab = 'overview',
  rightId = null,
  lang = 'vi',
  siteName = '',
  scopeLabel = '',
  groups = [],
  issueTitle = ''
} = {}) {
  const isVi = lang === 'vi';
  const baseBrand = siteName || 'The Vista An Phú';
  const scopeSuffix = scopeLabel ? ` (${scopeLabel})` : '';

  if (tab === 'reports') {
    if (issueTitle) return `${issueTitle} — ${baseBrand}`;
    if (rightId && Array.isArray(groups)) {
      const target = groups.find((g) => g.id === rightId);
      if (target) {
        const label = isVi ? target.shortVi : target.shortEn;
        return `${label} — ${baseBrand}`;
      }
    }
    return isVi
      ? `Báo cáo phản ánh — ${baseBrand}`
      : `Issue Reports — ${baseBrand}`;
  }
  if (tab === 'roadmap') {
    return isVi
      ? `Lộ trình kiến nghị — ${baseBrand}`
      : `Petition Roadmap — ${baseBrand}`;
  }
  if (tab === 'actions') {
    return isVi
      ? `Việc cần làm — ${baseBrand}`
      : `Resident Actions — ${baseBrand}`;
  }
  if (tab === 'verify') {
    return isVi
      ? `Kho tra cứu hồ sơ — ${baseBrand}`
      : `Verification Archive — ${baseBrand}`;
  }
  return isVi
    ? `${baseBrand} — Báo cáo Giám sát của Cư dân${scopeSuffix}`
    : `${baseBrand} — Resident Oversight Portal${scopeSuffix}`;
}

export function computeApartmentEstimate({ areaM2 = '', feeRate = null, overview = null, siteConfig = null } = {}) {
  const calcCfg = overview?.calculator || {};
  const presets = Array.isArray(calcCfg.presets) ? calcCfg.presets : [];
  const feeRates = Array.isArray(calcCfg.feeRates) ? calcCfg.feeRates : [];
  const commonFundTotalM = Number(calcCfg.commonFundTotalM) || 0;
  const defaultArea = Number(calcCfg.defaultAreaM2) || Number(presets[0]) || 0;
  const defaultFeeRate = Number(calcCfg.defaultFeeRate) || Number(feeRates[0]?.value) || 0;
  const effectiveArea = areaM2 === '' || areaM2 === null || areaM2 === undefined ? defaultArea : areaM2;
  const effectiveFeeRate = feeRate === null || feeRate === undefined ? defaultFeeRate : Number(feeRate);
  const numericArea = Math.max(20, Math.min(600, Number(effectiveArea) || defaultArea || 20));
  const votingSqmBase = Number(siteConfig?.votingBaseSqm) || 0;
  const monthlyFeeM = (numericArea * Math.max(0, effectiveFeeRate)) / 1e6;
  const yearlyFeeM = monthlyFeeM * 12;
  const threeYearFeeM = yearlyFeeM * 3;
  const shareOfFundM = votingSqmBase > 0 ? (numericArea / votingSqmBase) * commonFundTotalM : 0;

  return {
    presets,
    feeRates,
    commonFundTotalM,
    commonFundLabelVi: calcCfg.commonFundLabelVi || '',
    commonFundLabelEn: calcCfg.commonFundLabelEn || '',
    defaultArea,
    defaultFeeRate,
    effectiveArea,
    effectiveFeeRate,
    numericArea,
    votingSqmBase,
    monthlyFeeM,
    yearlyFeeM,
    threeYearFeeM,
    shareOfFundM
  };
}

export function filterVerificationItems({
  items = [],
  query = '',
  rightFilter = 'ALL',
  petFilter = 'ALL',
  roleFilter = 'ALL',
  levelFilter = 'ALL',
  storyRegistry = null
} = {}) {
  return items.filter((it) => {
    if (rightFilter !== 'ALL' && it.rightId !== rightFilter) return false;
    if (levelFilter !== 'ALL' && String(it.level) !== levelFilter) return false;
    if (petFilter === 'INTERNAL' || petFilter === 'INTERNAL_ONLY') {
      if (it.level !== 3) return false;
    } else if (petFilter !== 'ALL') {
      const roleVal = it.roles?.[petFilter] || 0;
      if (!roleVal) return false;
      if (roleFilter !== 'ALL' && String(roleVal) !== roleFilter) return false;
    }
    return matchesPortalItemQuery(it, query, storyRegistry);
  });
}

export function escapeCsvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

export function buildVerificationCsv({
  items = [],
  lang = 'vi',
  siteName = '',
  formatPetitionsCell = null
} = {}) {
  const isVi = lang === 'vi';
  const headers = [
    'Ma',
    'Nhom_quyen',
    'Chuong',
    'Van_de',
    'Quy',
    'Co_quan_chinh',
    'PL_chinh',
    'Muc_do',
    'So_tien_lien_quan',
    'Da_ghi_nhan',
    'Can_lam_ro',
    'Yeu_cau_xu_ly',
    'Can_cu_phap_ly',
    'Phan_loai_theo_co_quan'
  ];
  const defaultPetitions = (it) =>
    (it.activePetitions || []).map((p) => `${p.id}:R${p.role}`).join('; ') ||
    (isVi ? 'Nội bộ Hội nghị nhà chung cư / Dân sự' : 'Condominium Meeting / Civil');
  const lines = [headers.join(',')].concat(
    items.map((it) =>
      [
        it.code,
        it.rightId,
        it.chapter,
        !isVi && it.titleEn ? it.titleEn : it.title,
        it.fund,
        it.agency,
        it.pl,
        it.levelLabel,
        !isVi && it.amountEn ? it.amountEn : it.amount,
        !isVi && it.verifiedEn ? it.verifiedEn : it.verified,
        !isVi && it.verificationEn ? it.verificationEn : it.verification,
        !isVi && it.actionEn ? it.actionEn : it.action,
        !isVi && it.legalBasisEn ? it.legalBasisEn : it.legalBasis,
        formatPetitionsCell ? formatPetitionsCell(it) : defaultPetitions(it)
      ]
        .map(escapeCsvCell)
        .join(',')
    )
  );
  const rawPrefix = String(siteName || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join('');
  const csvPrefix = rawPrefix || 'Portal';
  return {
    csvContent: '\uFEFF' + lines.join('\n'),
    filename: `${csvPrefix}_Verification_${items.length}_items.csv`
  };
}

export function computeProxySimulation({
  simStatus = 'proxy',
  simRep = 'REP_B',
  simVote = 'yes',
  config = null,
  simCfg = null
} = {}) {
  const totalHouseholds = Number(config?.households) || 0;
  const votingBaseSqm = Number(config?.votingBaseSqm) || 0;
  const proxyCap = Number(config?.proxyCapPerRep) || 1;
  const bylawClause = String(config?.bylawProxyClause || '').trim();
  const bylawClauseEn = bylawClause.includes('6.4(c)') ? 'Bylaw Sec. 6.4(c)' : (bylawClause || 'Condominium Bylaws');
  const bylawClauseVi = bylawClause || 'Nội quy quản lý, sử dụng nhà chung cư';

  const cfg = simCfg || {};
  const sampleUnitCode = cfg.sampleUnitCode || '';
  const sampleAreaSqm = Number(cfg.sampleAreaSqm) || 0;
  const baseUnits = Number(cfg.baseUnits) || 0;
  const baseAreaSqm = Number(cfg.baseAreaSqm) || 0;
  const repPrefixVi = cfg.repLabelPrefixVi || 'Đại diện cư dân';
  const repPrefixEn = cfg.repLabelPrefixEn || 'Resident Rep';

  const simReps = Array.isArray(cfg.reps) && cfg.reps.length > 0
    ? cfg.reps
    : [
        {
          id: 'REP_A',
          vi: `${repPrefixVi} · Nhóm A (1/${proxyCap} suất — Hợp lệ)`,
          en: `${repPrefixEn} A (1/${proxyCap} slots — Valid)`,
          used: 1
        },
        {
          id: 'REP_B',
          vi: `${repPrefixVi} · Nhóm B (2/${proxyCap} suất — Hợp lệ)`,
          en: `${repPrefixEn} B (2/${proxyCap} slots — Valid)`,
          used: 2
        },
        {
          id: 'REP_C',
          vi: `${repPrefixVi} · Nhóm C (${proxyCap}/${proxyCap} chủ sở hữu — cần rà soát ${bylawClauseVi})`,
          en: `${repPrefixEn} C (${proxyCap}/${proxyCap} owners — review ${bylawClauseEn})`,
          used: proxyCap
        }
      ];

  const repObj = simReps.find((r) => r.id === simRep) || simReps[0];
  const capExceeded = simStatus === 'proxy' && repObj.used >= proxyCap;
  const eligibleToCount = simStatus === 'attend' || (simStatus === 'proxy' && !capExceeded);
  const addUnit = eligibleToCount && simVote === 'yes' ? 1 : 0;
  const totalUnits = baseUnits + addUnit;
  const totalArea = baseAreaSqm + (addUnit ? sampleAreaSqm : 0);
  const unitPct = totalHouseholds > 0 ? ((totalUnits / totalHouseholds) * 100).toFixed(2) : '0.00';
  const areaPct = votingBaseSqm > 0 ? ((totalArea / votingBaseSqm) * 100).toFixed(2) : '0.00';

  let liveReasonVi = '';
  let liveReasonEn = '';
  if (addUnit === 1) {
    liveReasonVi = `Đang cộng căn mô phỏng ${sampleUnitCode} (+1 căn · +${sampleAreaSqm.toLocaleString('vi-VN')} m²) vào kết quả ủng hộ.`;
    liveReasonEn = `Simulated unit ${sampleUnitCode} is currently counted (+1 unit · +${sampleAreaSqm.toLocaleString('en-US')} m²) toward approval.`;
  } else if (simStatus === 'noproxy') {
    liveReasonVi = 'Không cộng (+0): Đang bật Giới hạn đại diện khi vắng mặt và không ủy quyền (không họp và không ủy quyền).';
    liveReasonEn = 'Not counted (+0): Absent/Non-Proxy Representation Limit active (not attending & no proxy).';
  } else if (simStatus === 'pending') {
    liveReasonVi = 'Không cộng (+0): Trạng thái căn hộ đang là "Chưa xác nhận".';
    liveReasonEn = 'Not counted (+0): Unit status is currently "Unconfirmed".';
  } else if (capExceeded) {
    liveReasonVi = `Cần rà soát (+0 tạm tính mô phỏng): Đại diện đã ghi nhận ${proxyCap}/${proxyCap} chủ sở hữu; theo ${bylawClauseVi} cần đối chiếu quyền tự dự, số căn và văn bản ủy quyền trước khi kết luận hợp lệ.`;
    liveReasonEn = `Flagged for review (+0 in preview): Representative already shows ${proxyCap}/${proxyCap} owners; review attendance vs. proxies under ${bylawClauseEn} rather than auto-concluding invalidity.`;
  } else {
    liveReasonVi = 'Không cộng vào phiếu Đồng ý (+0): Căn mô phỏng đang chọn "Không đồng ý".';
    liveReasonEn = 'Not added to Approve tally (+0): Simulated unit selected "Reject".';
  }

  return {
    totalHouseholds,
    votingBaseSqm,
    proxyCap,
    bylawClause,
    bylawClauseVi,
    bylawClauseEn,
    sampleUnitCode,
    sampleAreaSqm,
    simReps,
    repObj,
    capExceeded,
    eligibleToCount,
    addUnit,
    totalUnits,
    totalArea,
    unitPct,
    areaPct,
    liveReasonVi,
    liveReasonEn
  };
}

export function buildIssueCodeRegex(knownCodes = null) {
  if (!Array.isArray(knownCodes) || knownCodes.length === 0) {
    return DEFAULT_ISSUE_CODE_RE;
  }
  const prefixes = new Set(DEFAULT_ISSUE_CODE_PREFIXES);
  for (const raw of knownCodes) {
    const m = String(raw || '').trim().toUpperCase().match(/^([A-Z]{2,4})\d{2}[A-Z]?$/);
    if (m) prefixes.add(m[1]);
  }
  const sorted = [...prefixes].sort((a, b) => b.length - a.length || a.localeCompare(b));
  return new RegExp(`\\b((?:${sorted.join('|')})\\d{2}[A-Z]?)\\b`, 'g');
}

const INLINE_TOKEN_RE = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\(#[a-zA-Z0-9_-]+\))/g;

export function parseRichBlocks(text) {
  if (!text) return [];
  const rawLines = String(text).split('\n');
  const blocks = [];
  let listBuffer = [];

  const flushList = () => {
    if (listBuffer.length > 0) {
      blocks.push({ type: 'ul', items: listBuffer });
      listBuffer = [];
    }
  };

  for (const rawLine of rawLines) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList();
      continue;
    }
    if (trimmed.startsWith('- ')) {
      listBuffer.push(trimmed.slice(2).trim());
    } else {
      flushList();
      blocks.push({ type: 'p', text: trimmed });
    }
  }
  flushList();
  return blocks;
}

export function tokenizeRichInline(text, { enableCodeLinks = false, knownCodes = null } = {}) {
  if (!text) return [];
  const parts = String(text).split(INLINE_TOKEN_RE);
  const codeRe = enableCodeLinks ? buildIssueCodeRegex(knownCodes) : null;
  const tokens = [];

  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      tokens.push({ type: 'strong', text: part.slice(2, -2) });
      continue;
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      tokens.push({ type: 'em', text: part.slice(1, -1) });
      continue;
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\(#([a-zA-Z0-9_-]+)\)$/);
    if (linkMatch) {
      tokens.push({
        type: 'link',
        label: linkMatch[1],
        targetCode: linkMatch[2].toUpperCase()
      });
      continue;
    }
    if (!codeRe) {
      tokens.push({ type: 'text', text: part });
      continue;
    }
    const subParts = part.split(codeRe);
    for (let j = 0; j < subParts.length; j += 1) {
      const sub = subParts[j];
      if (!sub) continue;
      if (j % 2 === 1) {
        tokens.push({ type: 'codeLink', label: sub, targetCode: sub.toUpperCase() });
      } else {
        tokens.push({ type: 'text', text: sub });
      }
    }
  }

  return tokens;
}
