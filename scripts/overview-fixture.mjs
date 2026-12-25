#!/usr/bin/env node
/** Synthetic overview packet for CI: invented words only, no real statement. Usage: overview-fixture.mjs OUT_FILE */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PACKET_SCHEMA, SLOTS, sha256 } from './overview-packet.mjs';

export function sealed(statement) {
  return { ...statement, textHash: { vi: sha256(statement.vi), en: sha256(statement.en) } };
}

export function sourceFrom(record, field, anchor) {
  return { code: record.code, field, sourceHash: record.editorialGate.sourceHash, fieldHash: sha256(record[field]), anchor };
}

export function makeFixture(record) {
  const letters = (n) => String.fromCharCode(97 + Math.floor(n / 26), 97 + (n % 26));
  const statements = [...SLOTS].map(([slot, kinds], i) => {
    const kind = kinds[0];
    return sealed({
      id: `synthetic-${letters(i)}`, slot, kind, version: 1, author: 'ci-fixture',
      vi: `Zephyrquill mẫu giả ${letters(i)}`, en: `Quillzephyr made-up ${letters(i)}`,
      facts: [], sources: kind === 'ui' ? [] : [sourceFrom(record, 'verified', record.verified.slice(0, 24))],
      law: null, permission: { channels: ['PRIVATE_PREVIEW'], use: 'REVIEW_ONLY' }, review: 'REQUIRED'
    });
  });
  return { schema: PACKET_SCHEMA, packetId: 'synthetic-ci', version: 1, channel: 'PRIVATE_PREVIEW', statements };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const root = path.resolve(import.meta.dirname, '..');
  const { items } = JSON.parse(fs.readFileSync(path.join(root, 'public/data/issue-groups.json'), 'utf8'));
  fs.writeFileSync(process.argv[2], JSON.stringify(makeFixture(items[0]), null, 2));
}
