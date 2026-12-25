import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { RECEIPT_SCHEMA, assertOutside, claimOutput, readReceipts, sha256, sourceDigest, textDigest, toDisplay, validatePacket } from './overview-packet.mjs';
import { assetErrors, snapshotOf } from './public-assets.mjs';
import { makeFixture, sealed, sourceFrom } from './overview-fixture.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const verified = 'Biên bản mẫu ngày 05/01/2030 (X001, tr.2–3) ghi 1.234.560.000 đồng theo Quyết định 12 trong 45 ngày.';
const record = { code: 'ZZ01', verified, editorialGate: { sourceHash: 'a'.repeat(64) } };
const items = [record];
const base = () => makeFixture(record);
const at = (packet, slot) => packet.statements.findIndex((s) => s.slot === slot);
const edit = (slot, change, reseal = true) => {
  const packet = base();
  const i = at(packet, slot);
  const next = { ...packet.statements[i], ...change };
  packet.statements[i] = reseal ? sealed(next) : next;
  return packet;
};
const refused = (packet, pattern, list = items) => assert.match(validatePacket(packet, list).join('\n'), pattern);
const typed = {
  vi: 'Mẫu 05/01/2030, 1,23 tỷ, Quyết định 12, 45 ngày, trang 3', en: 'Sample 05 Jan 2030, VND 1.23B, Decision 12, 45 days, page 3',
  sources: [sourceFrom(record, 'verified', verified)],
  facts: [
    { type: 'date', value: '2030-01-05', form: 'full' }, { type: 'money', value: 1234560000, form: 'billion', unit: 'VND' },
    { type: 'decision', value: '12', form: 'plain' }, { type: 'days', value: 45, form: 'plain' }, { type: 'page', value: 3, form: 'plain' }
  ]
};

test('OP-01: a complete packet passes, with and without typed facts', () => {
  assert.deepEqual(validatePacket(base(), items), []);
  assert.deepEqual(validatePacket(edit('brief.lead', typed), items), []);
});

test('OP-02: every slot is mandatory, single and known', () => {
  for (const [i, s] of base().statements.entries()) {
    const packet = base();
    packet.statements.splice(i, 1);
    refused(packet, new RegExp(`missing slot ${s.slot.replaceAll('.', '\\.')}`));
  }
  refused(edit('brief.lead', { slot: 'ask.q9' }), /unknown slot/);
  const twice = base();
  twice.statements.push({ ...twice.statements[0], id: 'other' });
  refused(twice, /duplicate slot/);
});

test('OP-03: edited text is refused in every statement and language', () => {
  for (const s of base().statements) for (const lang of ['vi', 'en']) refused(edit(s.slot, { [lang]: `${s[lang]} x` }, false), /differs from its hash/);
});

test('OP-04: a valid hash does not rescue a wrong value', () => {
  const swap = (from, to) => edit('brief.lead', { ...typed, vi: typed.vi.replace(from, to) });
  for (const [from, to] of [['05/01/2030', '06/01/2030'], ['1,23 tỷ', '1,32 tỷ'], ['12', '13'], ['45 ngày', '54 ngày'], ['trang 3', 'trang 9']]) {
    refused(swap(from, to), /is missing from the vi text|number without a typed fact/);
  }
  refused(edit('brief.lead', { vi: 'Mẫu 99' }), /number without a typed fact/);
  const wrong = typed.facts.map((f) => (f.type === 'date' ? { ...f, value: '2030-01-06' } : f));
  refused(edit('brief.lead', { ...typed, vi: typed.vi.replace('05/', '06/'), en: typed.en.replace('05 Jan', '06 Jan'), facts: wrong }), /not in any source anchor/);
  refused(edit('brief.lead', { ...typed, vi: typed.vi.replace('trang 3', 'trang 4'), en: typed.en.replace('page 3', 'page 4'), facts: typed.facts.map((f) => (f.type === 'page' ? { ...f, value: 4 } : f)) }), /not in any source anchor/);
});

test('OP-05: a changed, missing or misquoted source stops the packet', () => {
  refused(base(), /source version changed/, [{ ...record, editorialGate: { sourceHash: 'b'.repeat(64) } }]);
  refused(base(), /text changed/, [{ ...record, verified: `${verified} thêm` }]);
  refused(base(), /no field ZZ01/, []);
  refused(edit('brief.lead', { sources: [{ ...sourceFrom(record, 'verified', verified), anchor: 'không có trong nguồn' }] }), /anchor not found/);
  refused(edit('brief.question', { sources: [] }), /claim without a source/);
  refused(edit('ask.heading', { sources: typed.sources }), /ui text cannot carry claims/);
});

test('OP-06: a packet cannot widen its channel or approve itself', () => {
  refused(edit('brief.lead', { permission: { channels: ['PRIVATE_PREVIEW', 'PUBLIC'], use: 'REVIEW_ONLY' } }), /only the PRIVATE_PREVIEW/);
  refused(edit('brief.lead', { permission: { channels: ['PRIVATE_PREVIEW'], use: 'ASSERT' } }), /REVIEW_ONLY/);
  refused(edit('brief.lead', { review: 'APPROVED' }), /cannot carry its own approval/);
  refused(edit('brief.lead', { approvedBy: 'x' }), /fields are/);
  refused({ ...base(), publishApproved: true }, /fields are/);
  refused({ ...base(), channel: 'PUBLIC' }, /channel must be/);
  refused(edit('brief.lead', { kind: 'law', law: { instrument: 'x', provision: 'x', effectiveFrom: 'x', legalReview: 'DONE' } }), /cannot be self-declared/);
  refused(edit('brief.question', { kind: 'ui' }), /kind ui is not allowed/);
});

test('OP-07: receipts need three separate people and the exact version', () => {
  const packet = base();
  const s = packet.statements[at(packet, 'brief.lead')];
  const receipt = (role, reviewer, over = {}) => ({ role, reviewer, statementId: s.id, version: s.version, textDigest: textDigest(s), sourceDigest: sourceDigest(s), decision: 'CONFIRMED', ...over });
  const status = (receipts) => readReceipts(packet, { schema: RECEIPT_SCHEMA, receipts }).find((r) => r.id === s.id);
  const three = [receipt('SOURCE_OWNER', 'p1'), receipt('AUDIT_MANAGER', 'p2'), receipt('RELEASE_OWNER', 'p3')];
  assert.equal(readReceipts(packet).some((r) => r.complete || r.confirmed.length), false);
  assert.equal(status(three).complete, true);
  assert.equal(status(three.slice(0, 2)).complete, false);
  assert.equal(status([...three.slice(0, 2), receipt('RELEASE_OWNER', 'p2')]).complete, false);
  assert.deepEqual(status([receipt('AUDIT_MANAGER', s.author)]).confirmed, []);
  for (const over of [{ version: 2 }, { textDigest: sha256('x') }, { sourceDigest: sha256('x') }, { decision: 'PENDING' }, { role: 'BUILDER' }]) {
    assert.deepEqual(status([receipt('AUDIT_MANAGER', 'p2', over)]).confirmed, []);
  }
});

test('OP-08: the page receives text only, and files must stay outside the repository', () => {
  const shown = JSON.stringify(toDisplay(base()));
  assert.doesNotMatch(shown, /[0-9a-f]{64}|ci-fixture|REVIEW_ONLY/);
  assert.throws(() => assertOutside(ROOT, path.join(ROOT, 'public/x.json'), 'Packet'), /outside/);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'op-'));
  fs.symlinkSync(ROOT, path.join(dir, 'link'));
  assert.throws(() => assertOutside(ROOT, path.join(dir, 'link/new/x.json'), 'Output'), /outside/);
  assertOutside(ROOT, path.join(dir, 'x.json'), 'Packet');
  fs.rmSync(dir, { recursive: true });
});

const inTemp = (run) => {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'op-')));
  try { return run(dir); } finally { fs.rmSync(dir, { recursive: true }); }
};

test('OP-09: the output folder must be new or empty, and nothing is deleted', () => inTemp((dir) => {
  const kept = path.join(dir, 'kept');
  fs.mkdirSync(kept);
  fs.writeFileSync(path.join(kept, '.hidden'), 'keep');
  fs.symlinkSync(kept, path.join(dir, 'link'));
  fs.symlinkSync(path.join(dir, 'gone'), path.join(dir, 'dangling'));
  fs.writeFileSync(path.join(dir, 'file'), 'keep');
  assert.throws(() => claimOutput(ROOT, kept), /not empty/);
  assert.throws(() => claimOutput(ROOT, path.join(dir, 'link')), /symbolic link/);
  assert.throws(() => claimOutput(ROOT, path.join(dir, 'dangling')), /symbolic link/);
  assert.throws(() => claimOutput(ROOT, path.join(dir, 'file')), /not a folder/);
  assert.throws(() => claimOutput(ROOT, path.join(dir, 'a/b')), /parent folder/);
  assert.throws(() => claimOutput(ROOT, path.parse(ROOT).root), /contain the repository/);
  assert.throws(() => claimOutput(ROOT, path.dirname(ROOT)), /contain the repository/);
  assert.throws(() => claimOutput(ROOT, path.join(ROOT, '..new-output')), /outside the repository/);
  fs.symlinkSync(ROOT, path.join(dir, 'repo'));
  assert.throws(() => claimOutput(ROOT, path.join(dir, 'repo/new-output')), /outside the repository/);
  assert.equal(claimOutput(ROOT, path.join(dir, 'new')), path.join(dir, 'new'));
  assert.equal(claimOutput(ROOT, path.join(dir, 'new')), path.join(dir, 'new'));
  assert.equal(claimOutput(ROOT, path.join(dir, 'link/inner')), path.join(kept, 'inner'));
  assert.equal(fs.readFileSync(path.join(kept, '.hidden'), 'utf8'), 'keep');
  assert.equal(fs.readFileSync(path.join(dir, 'file'), 'utf8'), 'keep');
  assert.equal(fs.existsSync(path.join(ROOT, 'new-output')) || fs.existsSync(path.join(ROOT, '..new-output')), false);
}));

test('OP-10: public JSON is refused on any unknown file, field or type, without a marker', () => inTemp((dir) => {
  const file = path.join(dir, 'data.json');
  const put = (value) => fs.writeFileSync(file, JSON.stringify(value));
  const good = { hero: { title: 'mẫu' }, rows: [{ code: 'A' }] };
  put(good);
  const snapshot = snapshotOf(dir);
  const errors = () => assetErrors(dir, snapshot).join('\n');
  assert.equal(errors(), '');
  put({ hero: { title: 'câu khác' }, rows: [{ code: 'B' }, { code: 'C' }] });
  assert.equal(errors(), '');
  for (const bad of [
    { ...good, hero: { ...good.hero, brief: { text: 'nháp' } } },
    { ...good, rows: [{ code: 'A' }, { code: 'B', draft: 'nháp' }] },
    { ...good, hero: { title: ['nháp'] } }, { ...good, statements: [] }, [good]
  ]) {
    put(bad);
    assert.match(errors(), /unknown field/);
  }
  fs.writeFileSync(file, 'nháp');
  assert.match(errors(), /not valid JSON/);
  put(good);
  fs.writeFileSync(path.join(dir, 'packet.json'), '{}');
  assert.match(errors(), /unknown asset packet\.json/);
  fs.rmSync(path.join(dir, 'packet.json'));
  fs.rmSync(file);
  assert.match(errors(), /missing asset data\.json/);
}));
