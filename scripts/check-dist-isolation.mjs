#!/usr/bin/env node
/**
 * Release gate, fail closed. A build passes only when
 *  1. public/ and the built assets hold no file or JSON field outside scripts/public-assets.snapshot.json;
 *  2. every built file is byte-identical to a clean rebuild of this source, so nothing was added or edited;
 *  3. no file names a packet slot or carries the packet marker.
 * It cannot judge new wording inside an allowed field; the ssot-sync scope gate owns that.
 * --print-snapshot prints the current shape for a reviewed update. Exit 0 pass, 1 refused, 2 missing input.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { build } from 'vite';
import { PRIVATE_MARKER, SLOTS } from './overview-packet.mjs';
import { assetErrors, listFiles, snapshotOf } from './public-assets.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLIC = path.join(ROOT, 'public');
if (process.argv[2] === '--print-snapshot') {
  console.log(JSON.stringify(snapshotOf(PUBLIC), null, 1));
  process.exit(0);
}
const dist = path.resolve(process.argv[2] || path.join(ROOT, 'dist'));
const STANDALONE = 'thevista-portal-standalone.html';
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  console.error(`No build at ${dist}`);
  process.exit(2);
}

const errors = [];
const snapshot = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/public-assets.snapshot.json'), 'utf8'));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'portal-rebuild-'));
let files = [];
try {
  errors.push(...assetErrors(PUBLIC, snapshot).map((e) => `public/: ${e}`));
  const built = (f) => f === 'index.html' || f === STANDALONE || f.startsWith('assets/');
  errors.push(...assetErrors(dist, snapshot, built));

  await build({ root: ROOT, configFile: path.join(ROOT, 'vite.config.js'), logLevel: 'error', build: { outDir: temp, emptyOutDir: false } });
  files = listFiles(dist);
  if (files.includes(STANDALONE)) {
    execFileSync(process.execPath, [path.join(ROOT, 'scripts/build-standalone.mjs')], { cwd: ROOT, env: { ...process.env, PORTAL_DIST_DIR: temp } });
  }
  const clean = listFiles(temp);
  for (const f of clean) if (!files.includes(f)) errors.push(`missing from the build: ${f}`);
  const words = [PRIVATE_MARKER, ...SLOTS.keys()].map((w) => Buffer.from(w));
  for (const f of files) {
    const bytes = fs.readFileSync(path.join(dist, f));
    if (!clean.includes(f)) errors.push(`not produced by this source: ${f}`);
    else if (!bytes.equals(fs.readFileSync(path.join(temp, f)))) errors.push(`differs from a clean rebuild: ${f}`);
    const word = words.find((w) => bytes.includes(w));
    if (word) errors.push(`packet trace "${word}" in ${f}`);
  }
} catch (error) {
  errors.push(error.message);
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
if (errors.length) {
  console.error(`ISOLATION REFUSED:\n - ${errors.slice(0, 20).join('\n - ')}`);
  process.exit(1);
}
console.log(`ISOLATION PASS (${files.length} files match a clean rebuild; ${snapshot.files.length} public assets match the reviewed snapshot).`);
