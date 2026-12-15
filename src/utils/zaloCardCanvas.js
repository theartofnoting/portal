/**
 * Generates a crisp 1080x1350 (4:5 portrait) Zalo-ready infographic PNG card
 * entirely client-side on an offscreen HTML5 Canvas (zero external calls).
 */
function wrapLines(ctx, text, maxWidth) {
  const words = text.split(/\s+/);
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

export function downloadZaloCardPng({ right, lang }) {
  const card = right.zaloCard;
  const isVi = lang === 'vi';
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');

  // Calm Architectural Navy background
  ctx.fillStyle = '#13304A';
  ctx.fillRect(0, 0, 1080, 1350);

  // Subtle ivory editorial frame
  ctx.fillStyle = '#FAF9F6';
  ctx.fillRect(48, 48, 984, 1254);

  // Top botanical teal accent bar
  ctx.fillStyle = '#1E6B68';
  ctx.fillRect(48, 48, 984, 14);

  // Header brand
  ctx.fillStyle = '#526071';
  ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText('THE VISTA AN PHÚ · BÁO CÁO GIÁM SÁT CƯ DÂN (2023–2026)', 104, 138);

  // Kicker
  ctx.fillStyle = '#1E6B68';
  ctx.font = '700 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText(isVi ? card.kickerVi : card.kickerEn, 104, 224);

  // Big editorial number
  ctx.fillStyle = '#13304A';
  ctx.font = '700 108px Georgia, "Times New Roman", serif';
  ctx.fillText(isVi ? card.bigVi : card.bigEn, 104, 360);

  // Divider
  ctx.fillStyle = '#D8B064';
  ctx.fillRect(104, 405, 160, 6);

  // Headline
  ctx.fillStyle = '#1C2530';
  ctx.font = '700 44px Georgia, "Times New Roman", serif';
  const hLines = wrapLines(ctx, isVi ? card.headlineVi : card.headlineEn, 872);
  let y = 485;
  for (const line of hLines) {
    ctx.fillText(line, 104, y);
    y += 60;
  }

  // Why care summary
  ctx.fillStyle = '#526071';
  ctx.font = '400 30px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  const bodyText = isVi ? right.whyCareVi : right.whyCareEn;
  const bLines = wrapLines(ctx, bodyText, 872).slice(0, 6);
  y += 28;
  for (const line of bLines) {
    ctx.fillText(line, 104, y);
    y += 46;
  }

  // Footer neutral notice box
  ctx.fillStyle = '#F3F0EA';
  ctx.fillRect(104, 1030, 872, 150);
  ctx.fillStyle = '#8F6224';
  ctx.fillRect(104, 1030, 8, 150);
  ctx.fillStyle = '#1C2530';
  ctx.font = '700 26px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText(isVi ? 'Nguyên tắc đọc trung lập:' : 'Objective Reading Principle:', 136, 1078);
  ctx.fillStyle = '#526071';
  ctx.font = '400 25px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  const fLines = wrapLines(ctx, isVi ? card.footVi : card.footEn, 810);
  let fy = 1120;
  for (const line of fLines) {
    ctx.fillText(line, 136, fy);
    fy += 34;
  }

  // Bottom bar
  ctx.fillStyle = '#526071';
  ctx.font = '600 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif';
  ctx.fillText(
    isVi
      ? 'Dữ liệu đối chiếu 15/12/2026 · Chưa có kết luận CQNN · Đã ẩn danh 100% thông tin cá nhân'
      : 'Data as of 15/12/2026 · No official conclusions yet · 100% PII-anonymized',
    104,
    1252
  );

  const link = document.createElement('a');
  link.download = `TheVista_${right.id}_${lang}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}
