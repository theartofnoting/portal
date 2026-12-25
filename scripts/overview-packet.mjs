/**
 * Validator for the private overview packet (D-029). The packet lives outside this repository.
 * It proves shape, provenance and typed values; it cannot prove that a sentence is true, so every
 * statement still needs separate receipts from the source owner, the audit manager and the release owner.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const PACKET_SCHEMA = 'overview-packet/1';
export const RECEIPT_SCHEMA = 'overview-receipts/1';
/** A quick hint only. Release safety rests on check-dist-isolation.mjs, not on this string. */
export const PRIVATE_MARKER = 'PRIVATE-OVERVIEW-PACKET';
export const RECEIPT_ROLES = ['SOURCE_OWNER', 'AUDIT_MANAGER', 'RELEASE_OWNER'];

const group = (prefix, keys, kinds) => keys.map((k) => [`${prefix}.${k}`, kinds]);
const CLAIM = ['fact', 'inference', 'law'];
export const SLOTS = new Map([
  ...group('page', ['title', 'draft', 'asOf', 'timeline'], ['ui']),
  ['brief.question', ['question']], ['brief.lead', CLAIM],
  ...['announced', 'status', 'window'].flatMap((s) => [
    [`step.${s}.label`, ['ui', ...CLAIM]], [`step.${s}.title`, [...CLAIM, 'question']], [`step.${s}.note`, CLAIM]
  ]),
  ['impact.heading', ['ui']], ['impact.sourceLabel', ['ui']],
  ...['services', 'vote', 'funds'].flatMap((s) => [
    [`impact.${s}.title`, ['ui']], [`impact.${s}.text`, CLAIM], [`impact.${s}.limit`, CLAIM], [`impact.${s}.source`, ['fact']]
  ]),
  ...group('ask', ['heading', 'note', 'intro', 'button', 'copied', 'failed'], ['ui']),
  ...group('ask', ['q1', 'q2', 'q3'], ['question']),
  ...group('issues', ['heading', 'all'], ['ui']), ['topics.heading', ['ui']],
  ['ledger.title', CLAIM], ['ledger.deposits.title', CLAIM], ['ledger.deposits.text', CLAIM], ['ledger.resident.text', CLAIM]
]);

export const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');
const HEX = /^[0-9a-f]{64}$/;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const grouped = (n, sep) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, sep);

/** How a typed value may be written, and the form its source anchor must contain. */
const FACT_TYPES = {
  date(f) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f.value);
    const real = m && new Date(`${f.value}T00:00:00Z`);
    if (!m || Number.isNaN(real.getTime()) || real.toISOString().slice(0, 10) !== f.value) throw new Error('invalid date');
    const [, y, mo, d] = m;
    const month = MONTHS[Number(mo) - 1];
    const forms = {
      full: { vi: `${d}/${mo}/${y}`, en: `${d} ${month} ${y}` },
      dayMonth: { vi: `${d}/${mo}`, en: `${d} ${month}` },
      numeric: { vi: `${d}/${mo}/${y}`, en: `${d}/${mo}/${y}` }
    };
    return { ...forms[f.form], canonical: `${d}/${mo}/${y}` };
  },
  money(f) {
    if (!Number.isSafeInteger(f.value) || f.value <= 0 || f.unit !== 'VND') throw new Error('invalid money');
    const short = (f.value / 1e9).toFixed(2);
    const forms = {
      billion: { vi: `${short.replace('.', ',')} tỷ`, en: `VND ${short}B` },
      exact: { vi: `${grouped(f.value, '.')} đ`, en: `VND ${grouped(f.value, ',')}` }
    };
    return { ...forms[f.form], canonical: grouped(f.value, '.') };
  },
  days(f) {
    if (!Number.isInteger(f.value) || f.value <= 0) throw new Error('invalid days');
    return { vi: `${f.value} ngày`, en: `${f.value} days`, canonical: `${f.value} ngày` };
  },
  decision(f) {
    if (!/^\d+$/.test(f.value)) throw new Error('invalid decision');
    return { vi: `Quyết định ${f.value}`, en: `Decision ${f.value}`, canonical: `Quyết định ${f.value}` };
  },
  page(f) {
    if (!Number.isInteger(f.value) || f.value <= 0) throw new Error('invalid page');
    return { vi: `trang ${f.value}`, en: `page ${f.value}`, canonical: null, page: f.value };
  }
};
const FORMS = { date: ['full', 'dayMonth', 'numeric'], money: ['billion', 'exact'], days: ['plain'], decision: ['plain'], page: ['plain'] };

const pageInAnchor = (anchor, page) => {
  for (const m of anchor.matchAll(/tr\.\s?(\d+)(?:\s?[–-]\s?(\d+))?/g)) {
    if (page >= Number(m[1]) && page <= Number(m[2] || m[1])) return true;
  }
  return false;
};

function exactKeys(obj, keys, where, errors) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
    errors.push(`${where}: not an object`);
    return false;
  }
  const want = [...keys].sort().join();
  const got = Object.keys(obj).sort().join();
  if (want !== got) errors.push(`${where}: fields are [${got}], expected [${want}]`);
  return want === got;
}

function checkStatement(s, records, errors) {
  const at = `statement ${s?.id ?? '?'}`;
  if (!exactKeys(s, ['id', 'slot', 'kind', 'version', 'author', 'vi', 'en', 'textHash', 'facts', 'sources', 'law', 'permission', 'review'], at, errors)) return;
  const fail = (message) => errors.push(`${at}: ${message}`);
  if (!/^[a-z0-9-]+$/.test(s.id)) fail('bad id');
  if (!SLOTS.has(s.slot)) return fail(`unknown slot ${s.slot}`);
  if (!SLOTS.get(s.slot).includes(s.kind)) fail(`kind ${s.kind} is not allowed in ${s.slot}`);
  if (!Number.isInteger(s.version) || s.version < 1) fail('bad version');
  if (typeof s.author !== 'string' || !s.author.trim()) fail('no author');
  if (s.review !== 'REQUIRED') fail('a packet cannot carry its own approval');
  if (exactKeys(s.permission, ['channels', 'use'], `${at} permission`, errors)) {
    if (JSON.stringify(s.permission.channels) !== '["PRIVATE_PREVIEW"]') fail('only the PRIVATE_PREVIEW channel is allowed');
    if (s.permission.use !== 'REVIEW_ONLY') fail('use must be REVIEW_ONLY');
  }
  if (!exactKeys(s.textHash, ['vi', 'en'], `${at} textHash`, errors)) return;
  if (!Array.isArray(s.facts) || !Array.isArray(s.sources)) return fail('facts and sources must be lists');

  const anchors = [];
  for (const src of s.sources) {
    if (!exactKeys(src, ['code', 'field', 'sourceHash', 'fieldHash', 'anchor'], `${at} source`, errors)) continue;
    const record = records.get(src.code);
    const text = record?.[src.field];
    if (typeof text !== 'string') { fail(`no field ${src.code}.${src.field}`); continue; }
    if (!HEX.test(src.sourceHash) || record.editorialGate?.sourceHash !== src.sourceHash) fail(`${src.code} source version changed`);
    if (sha256(text) !== src.fieldHash) fail(`${src.code}.${src.field} text changed`);
    if (typeof src.anchor !== 'string' || src.anchor.length < 8 || !text.includes(src.anchor)) fail(`anchor not found in ${src.code}.${src.field}`);
    else anchors.push(src.anchor);
  }
  if (s.kind === 'ui' ? s.sources.length + s.facts.length > 0 : s.sources.length === 0) {
    fail(s.kind === 'ui' ? 'ui text cannot carry claims' : 'claim without a source');
  }
  if (s.kind === 'law') {
    if (exactKeys(s.law, ['instrument', 'provision', 'effectiveFrom', 'legalReview'], `${at} law`, errors) && s.law.legalReview !== 'REQUIRED') {
      fail('legal review cannot be self-declared');
    }
  } else if (s.law !== null) fail('law block on a non-legal statement');

  const renders = { vi: [], en: [] };
  for (const f of s.facts) {
    if (!exactKeys(f, f?.type === 'money' ? ['type', 'value', 'form', 'unit'] : ['type', 'value', 'form'], `${at} fact`, errors)) continue;
    if (!FORMS[f.type]?.includes(f.form)) { fail(`bad fact form ${f.type}/${f.form}`); continue; }
    try {
      const r = FACT_TYPES[f.type](f);
      if (!anchors.some((a) => (f.type === 'page' ? pageInAnchor(a, r.page) : a.includes(r.canonical)))) fail(`fact ${f.type} ${f.value} is not in any source anchor`);
      renders.vi.push(r.vi);
      renders.en.push(r.en);
    } catch (error) { fail(error.message); }
  }
  for (const lang of ['vi', 'en']) {
    if (typeof s[lang] !== 'string' || !s[lang].trim()) { fail(`no ${lang} text`); continue; }
    if (sha256(s[lang]) !== s.textHash[lang]) fail(`${lang} text differs from its hash`);
    let rest = s[lang];
    for (const form of [...new Set(renders[lang])].sort((a, b) => b.length - a.length)) {
      if (!rest.includes(form)) fail(`fact "${form}" is missing from the ${lang} text`);
      rest = rest.split(form).join(' ');
    }
    if (/\d/.test(rest)) fail(`number without a typed fact in the ${lang} text`);
  }
}

export function validatePacket(packet, issueItems) {
  const errors = [];
  if (!exactKeys(packet, ['schema', 'packetId', 'version', 'channel', 'statements'], 'packet', errors)) return errors;
  if (packet.schema !== PACKET_SCHEMA) errors.push('packet: unknown schema');
  if (packet.channel !== 'PRIVATE_PREVIEW') errors.push('packet: channel must be PRIVATE_PREVIEW');
  if (!/^[a-z0-9-]{4,}$/.test(packet.packetId)) errors.push('packet: bad packetId');
  if (!Number.isInteger(packet.version) || packet.version < 1) errors.push('packet: bad version');
  if (!Array.isArray(packet.statements)) return [...errors, 'packet: no statements'];
  const records = new Map(issueItems.map((i) => [i.code, i]));
  packet.statements.forEach((s) => checkStatement(s, records, errors));
  for (const key of ['id', 'slot']) {
    const seen = packet.statements.map((s) => s?.[key]);
    if (new Set(seen).size !== seen.length) errors.push(`packet: duplicate ${key}`);
  }
  for (const slot of SLOTS.keys()) {
    if (!packet.statements.some((s) => s?.slot === slot)) errors.push(`packet: missing slot ${slot}`);
  }
  return errors;
}

export const sourceDigest = (s) => sha256(JSON.stringify([s.kind, s.facts, s.sources, s.law, s.permission]));
export const textDigest = (s) => sha256(`${s.textHash.vi}:${s.textHash.en}`);

/**
 * Counts receipts supplied by reviewers in a separate file. Reporting only: no build reads the result,
 * and a JSON receipt does not prove who wrote it.
 */
export function readReceipts(packet, file = { schema: RECEIPT_SCHEMA, receipts: [] }) {
  if (file.schema !== RECEIPT_SCHEMA || !Array.isArray(file.receipts)) throw new Error('unknown receipt schema');
  return packet.statements.map((s) => {
    const by = {};
    for (const r of file.receipts) {
      const current = r.statementId === s.id && r.version === s.version && r.textDigest === textDigest(s) && r.sourceDigest === sourceDigest(s);
      if (current && r.decision === 'CONFIRMED' && RECEIPT_ROLES.includes(r.role) && r.reviewer && r.reviewer !== s.author) by[r.role] = r.reviewer;
    }
    const distinct = new Set(Object.values(by)).size === RECEIPT_ROLES.length;
    return { id: s.id, confirmed: Object.keys(by), complete: RECEIPT_ROLES.every((role) => by[role]) && distinct };
  });
}

/** Text the private page needs; hashes, authors and anchors stay behind. */
export function toDisplay(packet) {
  return {
    marker: PRIVATE_MARKER,
    text: Object.fromEntries(packet.statements.map((s) => [s.slot, { vi: s.vi, en: s.en }])),
    codes: Object.fromEntries(packet.statements.filter((s) => s.sources.length).map((s) => [s.slot, s.sources[0].code]))
  };
}

const lstat = (target) => fs.lstatSync(target, { throwIfNoEntry: false });
const realPath = (target) => {
  let current = path.resolve(target);
  const tail = [];
  while (!lstat(current)) {
    tail.unshift(path.basename(current));
    current = path.dirname(current);
  }
  return path.join(fs.realpathSync(current), ...tail);
};
const contains = (parent, child) => {
  const rel = path.relative(parent, child);
  return rel !== '..' && !rel.startsWith(`..${path.sep}`) && !path.isAbsolute(rel);
};
export function assertOutside(root, target, label) {
  if (contains(fs.realpathSync(root), realPath(target))) throw new Error(`${label} must be outside the repository`);
}

/**
 * Returns the real path of a private output folder that is new or already empty. Nothing is ever deleted:
 * a folder with content, a link, a file, a filesystem root or a parent of the repository is refused.
 */
export function claimOutput(root, target) {
  const out = path.resolve(target);
  const found = lstat(out);
  if (found?.isSymbolicLink()) throw new Error('Output must not be a symbolic link');
  if (found && !found.isDirectory()) throw new Error('Output is not a folder');
  assertOutside(root, out, 'Output');
  const real = realPath(out);
  if (real === path.parse(real).root || contains(real, fs.realpathSync(root))) throw new Error('Output must not contain the repository');
  if (!found) {
    if (!lstat(path.dirname(out))) throw new Error('The parent folder of the output does not exist');
    fs.mkdirSync(real);
  }
  if (fs.readdirSync(real).length) throw new Error('Output folder is not empty; choose a new one');
  return real;
}
