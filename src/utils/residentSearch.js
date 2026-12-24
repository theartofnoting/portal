/** Diacritic-insensitive search for residents: "tuong gau" must find "Tượng Gấu". */
export function foldVi(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

const BODY_FIELDS = [
  'titleEn', 'chapter', 'amount', 'amountEn', 'verified', 'verifiedEn', 'verification', 'verificationEn',
  'action', 'actionEn', 'fund', 'agency', 'legalBasis', 'legalBasisEn'
];

/** Phrase matches first (title before body); falls back to "all words present" when no phrase matches. */
export function searchIssues(items, rawQuery) {
  const q = foldVi(rawQuery);
  if (!q) return [];
  const words = q.split(' ');
  const rows = (items || []).map((item) => ({
    item,
    title: foldVi(`${item.code} ${item.title}`),
    body: foldVi(BODY_FIELDS.map((f) => item[f] || '').join(' '))
  }));
  const collect = (test) => {
    const inTitle = rows.filter((r) => test(r.title));
    return [...inTitle, ...rows.filter((r) => !inTitle.includes(r) && test(`${r.title} ${r.body}`))].map((r) => r.item);
  };
  const phrase = collect((t) => t.includes(q));
  return phrase.length > 0 ? phrase : collect((t) => words.every((w) => t.includes(w)));
}
