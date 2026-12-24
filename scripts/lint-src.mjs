/**
 * Zero-dependency static source linter (W1.2).
 * - Parses every .js/.jsx/.mjs file in src/ and scripts/ via Vite's bundled esbuild
 * - Verifies all relative ES imports resolve to existing files
 * - Blocks console.log, debugger, and dangerous DOM/eval sinks in src/
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const esbuild = require('esbuild');

const ROOT = process.cwd();
const SCAN_DIRS = ['src', 'scripts'];
const EXTENSIONS = new Set(['.js', '.jsx', '.mjs']);

const IMPORT_RE =
  /(?:^|\n)\s*(?:import\s+(?:[\s\S]*?\s+from\s+)?|export\s+(?:[\s\S]*?\s+from\s+)?)['"](\.[^'"]+)['"]/g;

const FORBIDDEN_SRC_PATTERNS = [
  { id: 'no-debugger', re: /\bdebugger\b/, message: 'debugger statement is forbidden in src/' },
  { id: 'no-console-log', re: /\bconsole\.log\s*\(/, message: 'console.log() is forbidden in src/' },
  { id: 'no-dangerous-html', re: /dangerouslySetInnerHTML/, message: 'dangerouslySetInnerHTML is forbidden' },
  { id: 'no-inner-html', re: /\.innerHTML\b/, message: '.innerHTML is forbidden' },
  { id: 'no-eval', re: /\beval\s*\(/, message: 'eval() is forbidden' },
  { id: 'no-new-function', re: /\bnew\s+Function\s*\(/, message: 'new Function() is forbidden' }
];

function walkFiles(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules' || entry.name === 'dist') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full));
    } else if (EXTENSIONS.has(path.extname(entry.name))) {
      out.push(full);
    }
  }
  return out;
}

function resolveRelativeImport(fromFile, spec) {
  const base = path.resolve(path.dirname(fromFile), spec);
  const candidates = [
    base,
    `${base}.js`,
    `${base}.jsx`,
    `${base}.mjs`,
    `${base}.css`,
    path.join(base, 'index.js'),
    path.join(base, 'index.jsx')
  ];
  return candidates.some((c) => fs.existsSync(c) && fs.statSync(c).isFile());
}

async function main() {
  const files = SCAN_DIRS.flatMap((d) => walkFiles(path.join(ROOT, d)));
  const errors = [];

  for (const file of files) {
    const rel = path.relative(ROOT, file).replace(/\\/g, '/');
    const code = fs.readFileSync(file, 'utf8');
    const ext = path.extname(file);
    const loader = ext === '.jsx' ? 'jsx' : 'js';

    try {
      await esbuild.transform(code, {
        loader,
        sourcefile: rel,
        format: 'esm',
        target: 'es2022'
      });
    } catch (err) {
      errors.push(`[SYNTAX] ${rel}: ${err.message}`);
      continue;
    }

    IMPORT_RE.lastIndex = 0;
    let m;
    while ((m = IMPORT_RE.exec(code)) !== null) {
      const spec = m[1];
      if (!resolveRelativeImport(file, spec)) {
        errors.push(`[IMPORT] ${rel}: unresolved relative import "${spec}"`);
      }
    }

    if (rel.startsWith('src/')) {
      for (const rule of FORBIDDEN_SRC_PATTERNS) {
        if (rule.re.test(code)) {
          errors.push(`[${rule.id}] ${rel}: ${rule.message}`);
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error(`LINT FAILED (${errors.length} issue(s)):`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }

  console.log(`LINT PASS (${files.length} files verified: syntax, relative imports, src hygiene)`);
}

main();
