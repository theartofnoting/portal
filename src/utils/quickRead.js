/**
 * Resident quick-read view (D-028). Built only from copy that passed the editorial gate.
 * There is no fallback to legacy fields: an item without complete approved copy has no quick read,
 * and a field without approved public copy stays null so the UI can say so.
 */
import { isItemEditorialApproved } from './publicCopyAdapter.js';

const text = (value) => {
  const t = typeof value === 'string' ? value.trim() : '';
  return t || null;
};

export function getQuickRead(item, lang = 'vi') {
  if (!isItemEditorialApproved(item)) return null;
  const isVi = lang === 'vi';
  const { file1 = {}, shareCard = {} } = item.publicCopy || {};
  const title = text(isVi ? file1.title : shareCard.headlineEn);
  const unclear = text(isVi ? shareCard.summaryVi : shareCard.summaryEn);
  if (!title || !unclear) return null;

  return {
    code: item.code,
    title,
    unclear,
    amount: text(isVi ? file1.amount : item.amountEn),
    request: text(isVi ? file1.nextStep : item.actionEn),
    recorded: text(isVi ? item.verified : item.verifiedEn),
    limits: text(isVi ? item.verification : item.verificationEn),
    // The public contract carries no approved field for these two yet.
    impact: null,
    responses: null
  };
}

export function listQuickReads(items, lang = 'vi') {
  return (items || []).map((item) => getQuickRead(item, lang)).filter(Boolean);
}

/**
 * Home selection: approved priority codes first, then catalogue order, one per topic first,
 * so no topic crowds out the others.
 */
export function selectFeatured(items, lang = 'vi', limit = 3, priority = []) {
  const rank = (item) => (priority.includes(item.code) ? priority.indexOf(item.code) : priority.length);
  const ready = (items || []).filter((item) => getQuickRead(item, lang)).sort((a, b) => rank(a) - rank(b));
  const seen = new Set();
  const firsts = ready.filter((item) => !seen.has(item.rightId) && seen.add(item.rightId));
  const picked = [...firsts, ...ready.filter((item) => !firsts.includes(item))].slice(0, limit);
  return picked.map((item) => getQuickRead(item, lang));
}

/** Presentation only: separate a leading amount from the words that qualify it. */
export function splitAmount(amount) {
  const raw = String(amount || '');
  const m = raw.match(/^(VND\s[\d.,]*\d[MB]?|[\d.,]*\d\s(?:đồng|triệu đồng|tỷ đồng))(?=[\s(;,]|$)\s*(.*)$/);
  if (!m) return { lead: null, rest: raw };
  const rest = m[2].replace(/^\((.*)\)$/, '$1');
  return { lead: m[1], rest };
}
