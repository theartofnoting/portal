#!/usr/bin/env node
/**
 * Điểm vào duy nhất để nhận gói thật theo D-025 (QA_PROCESS.md#story-integration):
 *   node scripts/verify-d025-intake.mjs --mode D025 --input <tep> --sha256 <tep-bien-nhan> --catalog <tep> --scope <tep> [--json <bao-cao-moi>]
 *
 * Bắt buộc đủ --mode D025 và bốn tệp. Thiếu bất kỳ mục nào thì BLOCKED, không lùi về danh mục trong kho.
 * Nội dung do scripts/verify-story-contract.mjs kiểm; tệp này không có quy tắc kiểm riêng và không mở trình duyệt.
 * Mã thoát: 0 đạt kỹ thuật · 1 đầu vào sai · 2 thiếu đầu vào hoặc không chạy được.
 */
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REQUIRED_FILES = ['--input', '--sha256', '--catalog', '--scope'];
const ALLOWED = new Set(['--mode', ...REQUIRED_FILES, '--json']);
const VALIDATOR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'verify-story-contract.mjs');

function block(reason, exitCode = 2) {
  console.error(`[D025 BLOCKED] ${reason} Chưa mở trình duyệt.`);
  process.exit(exitCode);
}

function isRegularFile(target) {
  try {
    return fs.statSync(target).isFile();
  } catch {
    return false;
  }
}

const argv = process.argv.slice(2);
const values = new Map();
for (let i = 0; i < argv.length; i += 2) {
  const flag = argv[i];
  const value = argv[i + 1];
  if (!ALLOWED.has(flag) || values.has(flag) || !value?.trim() || value.startsWith('--')) {
    block('INVALID_ARGUMENT: Tham số không hợp lệ, lặp hoặc thiếu giá trị.');
  }
  values.set(flag, value);
}

if (values.get('--mode') !== 'D025') block('MODE_REQUIRED: Cần --mode D025.');
const missing = REQUIRED_FILES.filter((flag) => !values.has(flag));
if (missing.length > 0) block(`MISSING_INPUT: Thiếu ${missing.join(', ')}.`);
const unreadable = REQUIRED_FILES.filter((flag) => !isRegularFile(values.get(flag)));
if (unreadable.length > 0) block(`INPUT_FILE_NOT_FOUND: Không có tệp cho ${unreadable.join(', ')}.`);

// The validator falls back to these variables; an intake must use only the files named above.
const env = { ...process.env };
delete env.PRIVATE_INPUT;
delete env.PRIVATE_SHA256;

const args = [...REQUIRED_FILES, '--json'].flatMap((flag) => (values.has(flag) ? [flag, values.get(flag)] : []));
const run = spawnSync(process.execPath, [VALIDATOR, ...args], { encoding: 'utf8', env });
if (run.stdout) process.stdout.write(run.stdout);
if (run.stderr) process.stderr.write(run.stderr);

if (run.error || run.status === null) block('VALIDATOR_NOT_RUN: Không chạy được công cụ kiểm.');
if (run.status !== 0) block('VALIDATOR_REJECTED: Công cụ kiểm từ chối bộ đầu vào.', run.status);
if (!run.stdout.includes('catalog=candidate')) block('NOT_CANDIDATE_MODE: Kết quả không thuộc danh mục đích.', 1);

console.log('[D025 PASS] Đủ bốn đầu vào và khớp hợp đồng. Chưa phải nghiệm thu nội dung hay quyền phát hành.');
