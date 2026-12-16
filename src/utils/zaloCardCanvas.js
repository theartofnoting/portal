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

export function downloadZaloCardPng({ right, lang, asOf = '15/12/2026' }) {
  const card = right.zaloCard;
  const isVi = lang === 'vi';
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const contentWidth = 872;
  const leftX = 104;

  // Calm Architectural Navy background
  ctx.fillStyle = '#13304A';
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle ivory editorial frame
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(48, 48, 984, 1254);

  // Top botanical teal accent bar
  ctx.fillStyle = '#1E6B68';
  ctx.fillRect(48, 48, 984, 14);

  // Header brand (localized VI / EN)
  ctx.fillStyle = '#526071';
  ctx.font = '700 25px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText(
    isVi
      ? 'THE VISTA AN PHÚ · BÁO CÁO GIÁM SÁT CƯ DÂN (2023–2026)'
      : 'THE VISTA AN PHU · RESIDENT OVERSIGHT REPORT (2023–2026)',
    leftX,
    136
  );

  // Kicker
  ctx.fillStyle = '#1E6B68';
  ctx.font = '700 29px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText(isVi ? card.kickerVi : card.kickerEn, leftX, 218);

  // Auto-fit big editorial metric so wide figures (R2, R5) never clip
  const bigText = isVi ? card.bigVi : card.bigEn;
  let bigSize = 104;
  while (bigSize >= 56) {
    ctx.font = `700 ${bigSize}px Georgia, "Times New Roman", serif`;
    if (ctx.measureText(bigText).width <= contentWidth) break;
    bigSize -= 4;
  }
  ctx.fillStyle = '#13304A';
  ctx.fillText(bigText, leftX, 350);

  // Gold divider
  ctx.fillStyle = '#D8B064';
  ctx.fillRect(leftX, 396, 160, 6);

  // Headline (max 3 lines with ellipsis safeguard)
  ctx.fillStyle = '#1C2530';
  ctx.font = '700 42px Georgia, "Times New Roman", serif';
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

  // Why-care body fitted cleanly above notice box (y = 1030)
  ctx.fillStyle = '#526071';
  ctx.font = '400 29px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  const bodyText = isVi ? right.whyCareVi : right.whyCareEn;
  const rawBodyLines = wrapLines(ctx, bodyText, contentWidth);
  y += 20;
  const lineHeight = 43;
  const maxBodyLines = Math.max(1, Math.floor((995 - y) / lineHeight));
  const bLines = rawBodyLines.slice(0, maxBodyLines);
  if (rawBodyLines.length > maxBodyLines && bLines.length > 0) {
    bLines[bLines.length - 1] = fitTextWithEllipsis(ctx, bLines[bLines.length - 1], contentWidth);
  }
  for (const line of bLines) {
    ctx.fillText(line, leftX, y);
    y += lineHeight;
  }

  // Footer neutral notice box
  ctx.fillStyle = '#F3F0EA';
  ctx.fillRect(leftX, 1030, contentWidth, 150);
  ctx.fillStyle = '#7C5217';
  ctx.fillRect(leftX, 1030, 8, 150);
  ctx.fillStyle = '#1C2530';
  ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText(isVi ? 'Nguyên tắc đọc trung lập:' : 'Objective Reading Principle:', 136, 1078);
  ctx.fillStyle = '#526071';
  ctx.font = '400 25px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  const fLines = wrapLines(ctx, isVi ? card.footVi : card.footEn, 810).slice(0, 2);
  let fy = 1120;
  for (const line of fLines) {
    ctx.fillText(line, 136, fy);
    fy += 35;
  }

  // Bottom bar with dynamic asOf
  ctx.fillStyle = '#526071';
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText(
    isVi
      ? `Dữ liệu đối chiếu ${asOf} · Chưa có kết luận CQNN · Đã ẩn danh 100% thông tin cá nhân`
      : `Data as of ${asOf} · No official conclusions yet · 100% PII-anonymized`,
    leftX,
    1252
  );

  const link = document.createElement('a');
  link.download = `TheVista_${right.id}_${lang}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
