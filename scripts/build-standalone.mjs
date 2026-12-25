#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const distDir = path.resolve(ROOT, process.env.PORTAL_DIST_DIR || 'dist');
const assetsDir = path.join(distDir, 'assets');

const htmlIn = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
const assetFiles = fs.readdirSync(assetsDir);
const cssFile = assetFiles.find((f) => f.endsWith('.css'));
const jsFile = assetFiles.find((f) => f.endsWith('.js'));

if (!cssFile || !jsFile) {
  console.error('Missing built CSS/JS assets in dist/assets — run npm run build first.');
  process.exit(1);
}

let css = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8').replace(/<\/style/gi, '<\\/style');
css = css
  .replace(/,\s*url\([^)]+\.woff\)\s*format\(["']woff["']\)/gi, '')
  .replace(/url\(["']?(?:\.\/)?([^)"']+\.woff2)["']?\)/gi, (full, fileName) => {
    const cleanName = path.basename(fileName);
    const fontPath = path.join(assetsDir, cleanName);
    if (!fs.existsSync(fontPath)) return full;
    const b64 = fs.readFileSync(fontPath).toString('base64');
    return `url(data:font/woff2;base64,${b64})`;
  });

const js = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8').replace(/<\/(script)/gi, '<\\/$1');
const faviconB64 = fs.readFileSync(path.join(ROOT, 'public/favicon.svg')).toString('base64');

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(ROOT, 'public', rel), 'utf8'));
const bundle = {
  overview: readJson('data/overview-metrics.json'),
  timeline: readJson('data/timeline.json'),
  issues: readJson('data/issue-groups.json'),
  accountability: readJson('data/accountability.json'),
  actions: readJson('data/resident-actions.json'),
  documents: readJson('data/documents.json'),
  communityFund: readJson('data/community-fund.json'),
  config: readJson('config/site-config.json')
};
const bundleJson = JSON.stringify(bundle).replace(/<\/(script)/gi, '<\\/$1');

let standalone = htmlIn
  .replace("script-src 'self';", "script-src 'self' 'unsafe-inline';")
  .replace("font-src 'self';", "font-src 'self' data:;")
  .replace("connect-src 'self';", "connect-src 'none';")
  .replace(
    /<link[^>]*rel="icon"[^>]*>/i,
    () => `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,${faviconB64}" />`
  )
  .replace(
    /<link[^>]*rel="stylesheet"[^>]*>/i,
    () => `<style>${css}</style>`
  )
  .replace(
    /<script[^>]*type="module"[^>]*><\/script>/i,
    () => `<script>window.__PORTAL_BUNDLE__=${bundleJson};</script>\n  <script type="module">${js}</script>`
  );

const outPath = path.join(distDir, 'thevista-portal-standalone.html');
fs.writeFileSync(outPath, standalone, 'utf8');
if (!process.env.PORTAL_DIST_DIR) execFileSync(process.execPath, ['scripts/check-dist-isolation.mjs'], { cwd: ROOT, stdio: 'inherit' });
console.log(`Built full 133/133-code standalone portal: ${path.relative(ROOT, outPath)} (${(Buffer.byteLength(standalone) / 1024).toFixed(1)} KB)`);
