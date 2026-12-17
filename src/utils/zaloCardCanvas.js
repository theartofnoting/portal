/**
 * Generates a crisp 1080x1350 (4:5 portrait) Zalo-ready infographic PNG card
 * entirely client-side on an offscreen HTML5 Canvas (zero external calls).
 */
function wrapLines(ctx, text, maxWidth) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fitTextWithEllipsis(ctx, text, maxWidth) {
  let out = String(text || '').replace(/[.,;:–\-\s]+$/, '');
  while (out.length > 4 && ctx.measureText(`${out}…`).width > maxWidth) {
    out = out.slice(0, -1).trimEnd();
  }
  return `${out}…`;
}

export function downloadZaloCardPng({ right, lang, asOf = '', siteName = '', scope = '' }) {
  const card = right.zaloCard;
  const isVi = lang === 'vi';
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const contentWidth = 872;
  const leftX = 104;

  // D-007 Architectural Platinum outer frame
  ctx.fillStyle = '#E5E5E5';
  ctx.fillRect(0, 0, 1080, 1350);

  // Inner floating porcelain card with subtle hairline border
  ctx.fillStyle = '#F8F8F7';
  ctx.fillRect(48, 48, 984, 1254);
  ctx.strokeStyle = 'rgba(28, 33, 30, 0.14)';
  ctx.lineWidth = 2;
  ctx.strokeRect(48, 48, 984, 1254);

  // Top Heritage Emerald-Pine accent bar
  ctx.fillStyle = '#244C38';
  ctx.fillRect(48, 48, 984, 14);

  const FONT_STACK = '"Be Vietnam Pro", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif';

  // Header brand (localized VI / EN, driven by siteConfig)
  const brandUpper = (siteName || 'PORTAL').toUpperCase();
  const scopeSuffix = scope ? ` (${scope})` : '';
  ctx.fillStyle = '#4C534F';
  ctx.font = `700 25px ${FONT_STACK}`;
  ctx.fillText(
    isVi
      ? `${brandUpper} · BÁO CÁO GIÁM SÁT CƯ DÂN${scopeSuffix}`
      : `${brandUpper} · RESIDENT OVERSIGHT REPORT${scopeSuffix}`,
    leftX,
    136
  );

  // Kicker
  ctx.fillStyle = '#244C38';
  ctx.font = `700 29px ${FONT_STACK}`;
  ctx.fillText(isVi ? card.kickerVi : card.kickerEn, leftX, 218);

  // Auto-fit big editorial metric so wide figures never clip
  const bigText = isVi ? card.bigVi : card.bigEn;
  let bigSize = 104;
  while (bigSize >= 56) {
    ctx.font = `800 ${bigSize}px ${FONT_STACK}`;
    if (ctx.measureText(bigText).width <= contentWidth) break;
    bigSize -= 4;
  }
  ctx.fillStyle = '#1C211E';
  ctx.fillText(bigText, leftX, 350);

  // Muted Brass divider
  ctx.fillStyle = '#8E743D';
  ctx.fillRect(leftX, 396, 160, 6);

  // Headline (max 3 lines with ellipsis safeguard)
  ctx.fillStyle = '#1C211E';
  ctx.font = `700 42px ${FONT_STACK}`;
  const rawHeadlineLines = wrapLines(ctx, isVi ? card.headlineVi : card.headlineEn, contentWidth);
  const hLines = rawHeadlineLines.slice(0, 3);
  if (rawHeadlineLines.length > 3) {
    hLines[2] = fitTextWithEllipsis(ctx, hLines[2], contentWidth);
  }
  let y = 474;
  for (const line of hLines) {
    ctx.fillText(line, leftX, y);
    y += 56;
  }

  // Why-care body fitted cleanly above notice box (y = 1030) via adaptive font sizing (29px -> 19px)
  ctx.fillStyle = '#4C534F';
  const bodyText = isVi ? right.whyCareVi : right.whyCareEn;
  const bodyStartY = y + 20;
  let bodyFontSize = 29;
  let bodyLineHeight = 42;
  let bLines = [];
  let bodyClipped = false;
  while (bodyFontSize >= 19) {
    ctx.font = `400 ${bodyFontSize}px ${FONT_STACK}`;
    bodyLineHeight = Math.round(bodyFontSize * 1.44);
    const wrapped = wrapLines(ctx, bodyText, contentWidth);
    const maxBodyLines = Math.max(1, Math.floor((1012 - bodyStartY) / bodyLineHeight));
    if (wrapped.length <= maxBodyLines) {
      bLines = wrapped;
      bodyClipped = false;
      break;
    }
    bLines = wrapped;
    bodyClipped = true;
    bodyFontSize -= 2;
  }
  if (bodyClipped) {
    ctx.font = `400 ${bodyFontSize}px ${FONT_STACK}`;
    bodyLineHeight = Math.round(bodyFontSize * 1.44);
    const maxBodyLines = Math.max(1, Math.floor((1012 - bodyStartY) / bodyLineHeight));
    if (bLines.length > maxBodyLines) {
      bLines = bLines.slice(0, maxBodyLines);
      bLines[bLines.length - 1] = fitTextWithEllipsis(ctx, bLines[bLines.length - 1], contentWidth);
    } else {
      bodyClipped = false;
    }
  }
  y = bodyStartY;
  for (const line of bLines) {
    ctx.fillText(line, leftX, y);
    y += bodyLineHeight;
  }

  // Footer neutral notice box (adaptive 25px -> 17px so 0 text clips)
  ctx.fillStyle = '#ECEEEA';
  ctx.fillRect(leftX, 1030, contentWidth, 168);
  ctx.fillStyle = '#8E743D';
  ctx.fillRect(leftX, 1030, 8, 168);
  ctx.fillStyle = '#1C211E';
  ctx.font = `700 25px ${FONT_STACK}`;
  ctx.fillText(isVi ? 'Nguyên tắc đọc trung lập:' : 'Objective Reading Principle:', 136, 1072);
  ctx.fillStyle = '#4C534F';
  const footText = isVi ? card.footVi : card.footEn;
  let footerFontSize = 25;
  let footLineHeight = 33;
  let fLines = [];
  let footClipped = false;
  while (footerFontSize >= 17) {
    ctx.font = `400 ${footerFontSize}px ${FONT_STACK}`;
    footLineHeight = Math.round(footerFontSize * 1.34);
    const wrappedFoot = wrapLines(ctx, footText, 810);
    const maxFootLines = Math.max(1, Math.floor(96 / footLineHeight));
    if (wrappedFoot.length <= maxFootLines) {
      fLines = wrappedFoot;
      footClipped = false;
      break;
    }
    fLines = wrappedFoot;
    footClipped = true;
    footerFontSize -= 1;
  }
  if (footClipped) {
    ctx.font = `400 ${footerFontSize}px ${FONT_STACK}`;
    footLineHeight = Math.round(footerFontSize * 1.34);
    const maxFootLines = Math.max(1, Math.floor(96 / footLineHeight));
    if (fLines.length > maxFootLines) {
      fLines = fLines.slice(0, maxFootLines);
      fLines[fLines.length - 1] = fitTextWithEllipsis(ctx, fLines[fLines.length - 1], 810);
    } else {
      footClipped = false;
    }
  }
  let fy = 1112;
  for (const line of fLines) {
    ctx.fillText(line, 136, fy);
    fy += footLineHeight;
  }

  if (typeof window !== 'undefined') {
    window.__vistaZaloCardRenderMeta = {
      rightId: right.id,
      lang,
      truncated: bodyClipped || footClipped,
      bodyFontSize,
      footerFontSize
    };
  }

  // Bottom bar with dynamic asOf (auto-fit width to avoid clipping)
  const dateSegment = asOf ? ` ${asOf}` : '';
  const footerLine = isVi
    ? `Dữ liệu đối chiếu${dateSegment} · Chưa có kết luận CQNN · Đã ẩn danh 100% thông tin cá nhân`
    : `Data as of${dateSegment} · No official conclusions yet · 100% PII-anonymized`;
  ctx.fillStyle = '#6C7470';
  let footerSize = 21;
  while (footerSize >= 16) {
    ctx.font = `600 ${footerSize}px ${FONT_STACK}`;
    if (ctx.measureText(footerLine).width <= contentWidth) break;
    footerSize -= 1;
  }
  ctx.fillText(footerLine, leftX, 1252);

  const rawSlug = (siteName || 'Portal')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/gi, 'd')
    .replace(/[^a-zA-Z0-9\s]/g, '')
    .trim();
  const slugWords = rawSlug.split(/\s+/).filter(Boolean);
  const filePrefix = slugWords.length >= 2 ? slugWords.slice(0, 2).join('') : (slugWords[0] || 'Portal');

  const link = document.createElement('a');
  link.download = `${filePrefix}_${right.id}_${lang}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
