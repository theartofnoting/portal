#!/usr/bin/env node
/**
 * Builds one private HTML page from a packet kept outside the repository. dist/ is never written,
 * and --out must be a new or empty folder: this script deletes nothing.
 * node scripts/build-private-overview.mjs --packet FILE --sha256 HEX --out DIR [--receipts FILE]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import { assertOutside, claimOutput, readReceipts, sha256, toDisplay, validatePacket } from './overview-packet.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const arg = (name) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const stop = (code, message) => {
  console.error(message);
  process.exit(code);
};

const packetPath = arg('packet');
const out = arg('out');
const receiptsPath = arg('receipts');
if (!packetPath || !out || !arg('sha256') || !fs.existsSync(packetPath)) stop(2, 'Need --packet FILE, --sha256 HEX and --out DIR.');
try {
  assertOutside(ROOT, packetPath, 'Packet');
  if (receiptsPath) assertOutside(ROOT, receiptsPath, 'Receipts');
} catch (error) {
  stop(1, error.message);
}

const raw = fs.readFileSync(packetPath);
if (sha256(raw) !== arg('sha256')) stop(1, 'Packet differs from the expected SHA-256.');
const packet = JSON.parse(raw);
const { items } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/issue-groups.json'), 'utf8'));
const errors = validatePacket(packet, items);
if (errors.length) stop(1, `Packet refused:\n - ${errors.join('\n - ')}`);

let outDir;
try {
  outDir = claimOutput(ROOT, out);
} catch (error) {
  stop(1, error.message);
}
await build({
  root: ROOT,
  configFile: path.join(ROOT, 'vite.config.js'),
  logLevel: 'warn',
  build: { outDir, emptyOutDir: false },
  plugins: [{
    name: 'private-overview-packet',
    enforce: 'pre',
    resolveId: (id) => (id === 'virtual:overview-packet' ? '\0private-overview-packet' : null),
    load: (id) => (id === '\0private-overview-packet' ? `export default ${JSON.stringify(toDisplay(packet))};` : null)
  }]
});
execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-standalone.mjs')], {
  cwd: ROOT, stdio: 'inherit', env: { ...process.env, PORTAL_DIST_DIR: outDir }
});

const review = readReceipts(packet, receiptsPath ? JSON.parse(fs.readFileSync(receiptsPath, 'utf8')) : undefined);
console.log(`Statements: ${review.length}. With all three receipts: ${review.filter((r) => r.complete).length}. This page is a private preview either way.`);
