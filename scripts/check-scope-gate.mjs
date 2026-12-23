#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { VERSION_LOCK_FILES, verifyVersionBumpAgainstBase } from './policy-rules.mjs';

const args = process.argv.slice(2);
const isPrMode = args.includes('--pr');
const isStagedOnly = args.includes('--staged');
const allowSsotCli = args.includes('--allow-ssot-sync') || process.env.SSOT_SYNC_APPROVED === '1';

const PROTECTED_SSOT_PREFIXES = ['public/data/', 'public/config/'];

function runGit(gitArgs) {
  return execFileSync('git', gitArgs, { encoding: 'utf8' }).trim();
}

function getDiffRange(baseRef) {
  const candidates = [`origin/${baseRef}...HEAD`, `${baseRef}...HEAD`];
  for (const range of candidates) {
    try {
      runGit(['rev-parse', '--verify', range.split('...')[0]]);
      return range;
    } catch {
      // try next ref candidate
    }
  }
  return 'HEAD~1...HEAD';
}

function parseLabels(raw) {
  const txt = String(raw || '').trim();
  if (!txt) return [];
  if (txt.startsWith('[')) {
    try {
      const arr = JSON.parse(txt);
      return Array.isArray(arr) ? arr.map((x) => String(x).trim().toLowerCase()) : [];
    } catch {
      return [];
    }
  }
  return txt
    .split(',')
    .map((x) => x.trim().toLowerCase())
    .filter(Boolean);
}

let changedFiles = [];
let commitMessages = '';
let modeLabel = 'local';
let baseCommitRef = null;

if (isPrMode) {
  modeLabel = 'pr';
  const baseRef = process.env.GITHUB_BASE_REF || 'main';
  const range = getDiffRange(baseRef);
  baseCommitRef = range.split('...')[0];
  const diffOut = runGit(['diff', '--name-only', range]);
  changedFiles = diffOut ? diffOut.split(/\r?\n/).filter(Boolean) : [];
  commitMessages = runGit(['log', '--format=%B', range]);
} else {
  modeLabel = isStagedOnly ? 'staged' : 'local';
  const stagedOut = runGit(['diff', '--cached', '--name-only']);
  const files = new Set(stagedOut ? stagedOut.split(/\r?\n/).filter(Boolean) : []);
  if (!isStagedOnly) {
    const unstagedOut = runGit(['diff', '--name-only']);
    for (const f of unstagedOut ? unstagedOut.split(/\r?\n/).filter(Boolean) : []) files.add(f);
    const untrackedOut = runGit(['ls-files', '--others', '--exclude-standard']);
    for (const f of untrackedOut ? untrackedOut.split(/\r?\n/).filter(Boolean) : []) files.add(f);
  }
  changedFiles = [...files].sort();
}

const protectedChanged = changedFiles.filter((f) =>
  PROTECTED_SSOT_PREFIXES.some((prefix) => f.startsWith(prefix))
);

if (protectedChanged.length > 0) {
  let approved = allowSsotCli;
  if (isPrMode) {
    const labels = parseLabels(process.env.PR_LABELS);
    const prBody = process.env.PR_BODY || '';
    approved =
      labels.includes('ssot-sync') ||
      /\[x\]\s*SSOT_SYNC_APPROVED/i.test(prBody) ||
      /SSOT-Sync-Approved:\s*true/i.test(commitMessages);
  }

  if (!approved) {
    console.error(
      `SCOPE GATE FAILED (${modeLabel}): Protected SSOT/config files were modified without explicit SSOT-Sync approval (ADR-006 / ADR-011):\n` +
        protectedChanged.map((f) => ` - ${f}`).join('\n') +
        '\n\nTo approve an authorized SSOT sync:\n' +
        (isPrMode
          ? ' - Add PR label `ssot-sync`, check `[x] SSOT_SYNC_APPROVED` in PR description, or add commit trailer `SSOT-Sync-Approved: true`.'
          : ' - Run with `--allow-ssot-sync` or `SSOT_SYNC_APPROVED=1` after explicit user approval.')
    );
    process.exit(1);
  }
}

const governedSet = new Set(VERSION_LOCK_FILES);
const governedChanged = changedFiles.filter(
  (f) => governedSet.has(f) || (f.startsWith('skills/') && f.endsWith('.md'))
);
if (governedChanged.length > 0 && !changedFiles.includes('version-lock.json')) {
  console.error(
    `SCOPE GATE FAILED (${modeLabel}): Governed instruction file(s) changed without updating version-lock.json:\n` +
      governedChanged.map((f) => ` - ${f}`).join('\n')
  );
  process.exit(1);
}

if (isPrMode && baseCommitRef && governedChanged.length > 0 && fs.existsSync('version-lock.json')) {
  let baseLockObj = null;
  try {
    const baseRaw = runGit(['show', `${baseCommitRef}:version-lock.json`]);
    baseLockObj = JSON.parse(baseRaw);
  } catch {
    baseLockObj = null;
  }
  if (baseLockObj) {
    const headLockObj = JSON.parse(fs.readFileSync('version-lock.json', 'utf8'));
    const bumpRes = verifyVersionBumpAgainstBase({
      baseLockObj,
      headLockObj,
      changedFiles,
      governedFiles: VERSION_LOCK_FILES
    });
    if (!bumpRes.ok) {
      console.error(
        `SCOPE GATE FAILED (${modeLabel}): Governed file(s) changed without bumping version vs ${baseCommitRef}:\n` +
          bumpRes.errors.map((e) => ` - ${e}`).join('\n')
      );
      process.exit(1);
    }
  }
}

console.log(
  `[PASS] SCOPE GATE PASSED (${modeLabel}): ${changedFiles.length} changed file(s), ${protectedChanged.length} protected SSOT/config file(s), ${governedChanged.length} governed file(s).`
);
