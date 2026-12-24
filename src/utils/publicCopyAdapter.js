/**
 * Display contract adapter for public portal items (W1.1 / FE-06).
 * Resolves approved publicCopy fields (file1 / shareCard) with transparent
 * fallback to legacy flat fields, and maps numeric levels to public-safe labels
 * instead of internal shorthand (M1/M2/M3).
 */

const DEFAULT_LEVEL_LABELS = Object.freeze({
  1: Object.freeze({
    shortVi: 'Chính',
    shortEn: 'Primary',
    fullVi: 'Nội dung kiến nghị chính',
    fullEn: 'Primary petition item'
  }),
  2: Object.freeze({
    shortVi: 'Phối hợp',
    shortEn: 'Coordinated',
    fullVi: 'Nội dung phối hợp',
    fullEn: 'Coordinated petition item'
  }),
  3: Object.freeze({
    shortVi: 'Nội bộ',
    shortEn: 'Internal',
    fullVi: 'Nội bộ Hội nghị nhà chung cư',
    fullEn: 'Internal meeting item'
  })
});

export function isItemEditorialApproved(item) {
  const gate = item?.editorialGate;
  return Boolean(
    gate &&
      gate.editorialStatus === 'approved' &&
      gate.allowPublish === true &&
      gate.publishApproved === true
  );
}

export function getPublicLevelBadge(item, lang = 'vi') {
  const isVi = lang === 'vi';
  const levelNum = Number(item?.level);
  const preset = DEFAULT_LEVEL_LABELS[levelNum];
  const file1Category = item?.publicCopy?.file1?.categoryLabel;
  const fullLabel = isVi
    ? file1Category || item?.levelLabel || preset?.fullVi || `Mức ${item?.level ?? ''}`.trim()
    : preset?.fullEn || item?.levelLabel || `Tier ${item?.level ?? ''}`.trim();
  const shortLabel = preset
    ? (isVi ? preset.shortVi : preset.shortEn)
    : fullLabel;

  return {
    level: levelNum || 0,
    shortLabel,
    fullLabel,
    badgeClass: levelNum === 1 ? 'badge-gold' : levelNum === 2 ? 'badge-bronze' : 'badge-teal'
  };
}

export function getPublicItemDisplay(item, lang = 'vi') {
  const isVi = lang === 'vi';
  const approved = isItemEditorialApproved(item);
  const file1 = approved ? item?.publicCopy?.file1 || null : null;
  const shareCard = approved ? item?.publicCopy?.shareCard || null : null;
  const levelBadge = getPublicLevelBadge(item, lang);

  return {
    code: item?.code || '',
    approved,
    levelBadge,
    title: isVi
      ? (file1?.title || item?.title || '')
      : (item?.titleEn || item?.title || ''),
    amount: isVi
      ? (item?.amount || file1?.amount || '')
      : (item?.amountEn || item?.amount || ''),
    compactAmount: isVi
      ? (file1?.amount || item?.amount || '')
      : (item?.amountEn || item?.amount || ''),
    verified: isVi
      ? (item?.verified || '')
      : (item?.verifiedEn || item?.verified || ''),
    verification: isVi
      ? (file1?.summary || item?.verification || '')
      : (item?.verificationEn || item?.verification || ''),
    action: isVi
      ? (file1?.nextStep || item?.action || '')
      : (item?.actionEn || item?.action || ''),
    legalBasis: isVi
      ? (item?.legalBasis || '')
      : (item?.legalBasisEn || item?.legalBasis || ''),
    summary: isVi
      ? (file1?.summary || item?.verification || '')
      : (item?.verificationEn || item?.verification || ''),
    nextStep: isVi
      ? (file1?.nextStep || item?.action || '')
      : (item?.actionEn || item?.action || ''),
    shareHeadline: isVi
      ? (shareCard?.headlineVi || item?.title || '')
      : (shareCard?.headlineEn || item?.titleEn || item?.title || ''),
    shareSummary: isVi
      ? (shareCard?.summaryVi || file1?.summary || item?.verification || '')
      : (shareCard?.summaryEn || item?.verificationEn || item?.verification || '')
  };
}
