#!/usr/bin/env node
/**
 * Công cụ kiểm tra hợp đồng dữ liệu Story B+ (bplus.private.1) độc lập ngoài Git dành cho Master / Người vận hành:
 *   node scripts/verify-story-contract.mjs --input <ngoai-repo/ownerPreview.json> --sha256 <64hex-hoac-tep-bien-nhan> [--catalog <file> --scope <file>] [--json <ngoai-repo/bao-cao-moi.json>]
 *
 * Quy tắc an toàn:
 *  1. Kiểm tra đường dẫn thực (realpath) của đầu vào, biên nhận và thư mục đích — bắt buộc nằm ngoài kho Git portal.
 *  2. Từ chối ghi đè tệp đích --json ở cả nhánh đạt lẫn lỗi (kiểm tra trùng đường dẫn thực và ghi nguyên tử flag 'wx').
 *  3. Mặc định chỉ in kết quả tổng hợp, mã lỗi và vị trí trường ra stdout/stderr; không in nội dung riêng hay đường dẫn riêng.
 *  4. Dùng chung bộ kiểm tra collectStoryContractIssues với trình đọc FE và thống kê riêng từng trạng thái phản hồi / tiếp cận hồ sơ.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  adaptStoryBundle,
  collectStoryContractIssues,
  computeBytesSha256,
  parseReceiptSha256,
  summarizeStoryRequestStatuses
} from '../src/utils/storyAdapter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const REAL_ROOT = fs.realpathSync(ROOT);

function parseArgs(argv) {
  const flags = new Set(['--input', '--sha256', '--json', '--catalog', '--scope']);
  const values = new Map();
  for (let i = 0; i < argv.length; i += 2) {
    const flag = argv[i];
    const value = argv[i + 1];
    if (!flags.has(flag) || values.has(flag) || !value || value.startsWith('--')) {
      abortNoReport('USAGE', 'INVALID_ARGUMENT: Tham số không hợp lệ, lặp hoặc thiếu giá trị.', 2);
    }
    values.set(flag, value);
  }
  if (values.has('--catalog') !== values.has('--scope')) {
    abortNoReport('USAGE', 'INCOMPLETE_SCOPE: Cần cả --catalog và --scope.', 2);
  }
  return {
    inputPath: values.get('--input') || process.env.PRIVATE_INPUT,
    receiptArg: values.get('--sha256') || process.env.PRIVATE_SHA256,
    jsonReportPath: values.get('--json'),
    catalogPath: values.get('--catalog'),
    scopePath: values.get('--scope')
  };
}

function readJson(bytes, label) {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    abortNoReport('FAIL', 'JSON_PARSE_ERROR: JSON không hợp lệ ở ' + label + '.', 1);
  }
}

function uniqueCodes(codes) {
  return Array.isArray(codes) && codes.length > 0 &&
    codes.every(code => typeof code === 'string' && code.trim() && code.trim() === code) &&
    new Set(codes).size === codes.length;
}

function requireScope(expected, actual, errorCode) {
  if (!uniqueCodes(expected) || !uniqueCodes(actual) ||
      expected.length !== actual.length || !expected.every(code => actual.includes(code))) {
    abortNoReport('FAIL', errorCode + ': Tập mã khác phạm vi dự kiến hoặc có mã lặp.', 1);
  }
}

function verifyCandidate(scope, digest, catalog, payload) {
  if (typeof scope?.catalogSha256 !== 'string' || scope.catalogSha256.toLowerCase() !== digest) {
    abortNoReport('FAIL', 'CATALOG_SHA256_MISMATCH: Sai phiên bản danh mục.', 1);
  }
  const groups = Array.isArray(catalog?.groups) ? catalog.groups.map(g => g?.id) : [];
  const codes = Array.isArray(catalog?.items) ? catalog.items.map(item => item?.code) : [];
  if (!uniqueCodes(groups) || !uniqueCodes(codes) ||
      !catalog.items.every(item => groups.includes(item.rightId))) {
    abortNoReport('FAIL', 'INVALID_CATALOG: Mã hoặc liên kết nhóm không hợp lệ.', 1);
  }
  requireScope(scope.pilotCopyCodes, catalog.publishGateSummary?.pilotCopyCodes, 'PILOT_SCOPE_MISMATCH');
  if (!scope.pilotCopyCodes.every(code => codes.includes(code))) {
    abortNoReport('FAIL', 'UNKNOWN_PILOT_CODE: Mã dự kiến thiếu trong danh mục.', 1);
  }
  const stories = Array.isArray(payload?.stories) ? payload.stories.map(story => story?.issueCode) : [];
  requireScope(scope.storyCodes, stories, 'STORY_SCOPE_MISMATCH');
}

export function isOutsideDir(candidatePath, baseDir) {
  if (
    typeof candidatePath !== 'string' ||
    !candidatePath ||
    typeof baseDir !== 'string' ||
    !baseDir
  ) {
    return false;
  }
  const resolvedBase = path.resolve(baseDir);
  const resolvedCandidate = path.resolve(candidatePath);
  const rel = path.relative(resolvedBase, resolvedCandidate);
  if (rel === '') return false;
  if (path.isAbsolute(rel)) return true;
  return rel === '..' || rel.startsWith(`..${path.sep}`);
}

export function isPathOutsideRepo(candidatePath, repoRoot = ROOT, realRepoRoot = REAL_ROOT) {
  return isOutsideDir(candidatePath, repoRoot) && isOutsideDir(candidatePath, realRepoRoot);
}

function inspectLstat(targetPath) {
  try {
    return { exists: true, stat: fs.lstatSync(targetPath), errorCode: null };
  } catch (err) {
    if (err?.code === 'ENOENT') {
      return { exists: false, stat: null, errorCode: null };
    }
    return {
      exists: false,
      stat: null,
      errorCode: typeof err?.code === 'string' ? err.code : 'LSTAT_FAILED'
    };
  }
}

function resolveRealAncestorPath(targetAbsPath) {
  const trailing = [];
  let cursor = targetAbsPath;
  while (true) {
    const info = inspectLstat(cursor);
    if (info.errorCode) {
      const err = new Error('LSTAT_FAILED');
      err.code = info.errorCode;
      throw err;
    }
    if (info.exists) break;
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    trailing.unshift(path.basename(cursor));
    cursor = parent;
  }
  const realBase = fs.realpathSync(cursor);
  if (trailing.length > 0) {
    const baseStat = fs.statSync(realBase);
    if (!baseStat.isDirectory()) {
      const err = new Error('PARENT_NOT_DIRECTORY');
      err.code = 'ENOTDIR';
      throw err;
    }
  }
  return path.join(realBase, ...trailing);
}

function abortNoReport(code, message, exitCode = 1) {
  console.error(`[${code}] ${message} Lượt hiện tại chưa tạo báo cáo.`);
  process.exit(exitCode);
}

function readFileSafe(realPath, flagLabel, encoding) {
  try {
    return encoding ? fs.readFileSync(realPath, encoding) : fs.readFileSync(realPath);
  } catch (err) {
    const code = typeof err?.code === 'string' ? err.code : 'READ_FAILED';
    abortNoReport('FAIL', `${code}: Không thể đọc tệp cho ${flagLabel}.`, 2);
  }
}

function resolveExistingOutsideRepo(targetPath, flagLabel) {
  const abs = path.resolve(targetPath);
  if (!isPathOutsideRepo(abs)) {
    abortNoReport('BLOCKED', `PATH_INSIDE_REPO: Đường dẫn ${flagLabel} phải nằm ngoài kho mã portal.`, 2);
  }
  const lstatInfo = inspectLstat(abs);
  if (!lstatInfo.exists) {
    const code = lstatInfo.errorCode || 'ENOENT';
    abortNoReport('FAIL', `${code}: Không thể truy cập tệp cho ${flagLabel}.`, 2);
  }
  let realPath = '';
  try {
    realPath = fs.realpathSync(abs);
  } catch (err) {
    const code = typeof err?.code === 'string' ? err.code : 'REALPATH_FAILED';
    abortNoReport('FAIL', `${code}: Không thể đọc đường dẫn thực cho ${flagLabel}.`, 2);
  }
  if (!isPathOutsideRepo(realPath)) {
    abortNoReport('BLOCKED', `PATH_INSIDE_REPO: Đường dẫn thực của ${flagLabel} trỏ vào bên trong kho mã portal.`, 2);
  }
  let stat;
  try {
    stat = fs.statSync(realPath);
  } catch (err) {
    const code = typeof err?.code === 'string' ? err.code : 'STAT_FAILED';
    abortNoReport('FAIL', `${code}: Không thể kiểm tra trạng thái tệp cho ${flagLabel}.`, 2);
  }
  if (stat.isDirectory()) {
    abortNoReport('FAIL', `EISDIR: Tham số ${flagLabel} trỏ tới thư mục thay vì tệp.`, 2);
  }
  if (!stat.isFile()) {
    abortNoReport('FAIL', `INVALID_FILE_TYPE: Tham số ${flagLabel} không phải tệp thường.`, 2);
  }
  return realPath;
}

function resolveNewReportOutsideRepo(targetPath, protectedRealPaths) {
  const abs = path.resolve(targetPath);
  if (!isPathOutsideRepo(abs)) {
    abortNoReport('BLOCKED', 'PATH_INSIDE_REPO: Đường dẫn --json phải nằm ngoài kho mã portal.', 2);
  }
  const absLstat = inspectLstat(abs);
  if (absLstat.exists) {
    abortNoReport('BLOCKED', 'EEXIST: Tệp đích --json đã tồn tại; từ chối ghi đè.', 2);
  }
  if (absLstat.errorCode) {
    abortNoReport('FAIL', `${absLstat.errorCode}: Không thể truy cập đường dẫn đích cho --json.`, 2);
  }

  let canonicalTarget = '';
  try {
    canonicalTarget = resolveRealAncestorPath(abs);
  } catch (err) {
    const code = typeof err?.code === 'string' ? err.code : 'REALPATH_FAILED';
    abortNoReport('FAIL', `${code}: Không thể xác định thư mục đích cho --json.`, 2);
  }

  if (!isPathOutsideRepo(canonicalTarget)) {
    abortNoReport('BLOCKED', 'PATH_INSIDE_REPO: Thư mục đích của --json trỏ vào bên trong kho mã portal.', 2);
  }
  const canonicalLstat = inspectLstat(canonicalTarget);
  if (canonicalLstat.exists) {
    abortNoReport('BLOCKED', 'EEXIST: Tệp đích --json đã tồn tại theo đường dẫn thực; từ chối ghi đè.', 2);
  }
  if (canonicalLstat.errorCode) {
    abortNoReport('FAIL', `${canonicalLstat.errorCode}: Không thể truy cập đường dẫn thực của --json.`, 2);
  }
  if (protectedRealPaths.includes(canonicalTarget)) {
    abortNoReport('BLOCKED', 'TARGET_COLLISION: Đường dẫn --json trùng với tệp đầu vào hoặc biên nhận; từ chối ghi đè.', 2);
  }

  return canonicalTarget;
}

function writeNewReportAtomic(reportPath, reportObject) {
  const targetDir = path.dirname(reportPath);
  try {
    fs.mkdirSync(targetDir, { recursive: true });
  } catch (err) {
    const code = typeof err?.code === 'string' ? err.code : 'MKDIR_FAILED';
    abortNoReport('FAIL', `${code}: Không thể tạo thư mục đích cho --json.`, 2);
  }
  let realDir = '';
  try {
    realDir = fs.realpathSync(targetDir);
  } catch (err) {
    const code = typeof err?.code === 'string' ? err.code : 'REALPATH_FAILED';
    abortNoReport('FAIL', `${code}: Không thể xác định đường dẫn thực cho --json.`, 2);
  }
  if (!isPathOutsideRepo(realDir)) {
    abortNoReport('BLOCKED', 'PATH_INSIDE_REPO: Thư mục đích của --json nằm trong kho mã portal.', 2);
  }
  const safePath = path.join(realDir, path.basename(reportPath));
  try {
    fs.writeFileSync(safePath, `${JSON.stringify(reportObject, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx'
    });
  } catch (err) {
    if (err?.code === 'EEXIST') {
      abortNoReport('BLOCKED', 'EEXIST: Tệp đích --json đã tồn tại; từ chối ghi đè.', 2);
    }
    const code = typeof err?.code === 'string' ? err.code : 'WRITE_FAILED';
    abortNoReport('FAIL', `${code}: Không thể ghi tệp báo cáo mới cho --json.`, 2);
  }
}

async function main() {
  const { inputPath, receiptArg, jsonReportPath, catalogPath, scopePath } = parseArgs(process.argv.slice(2));
  if (!inputPath || !receiptArg) {
    abortNoReport(
      'USAGE',
      'Thiếu tham số bắt buộc --input và --sha256 (tùy chọn --json cho báo cáo mới ngoài kho).',
      2
    );
  }

  const realInput = resolveExistingOutsideRepo(inputPath, '--input');

  const isHexReceipt = /^[a-f0-9]{64}$/i.test(receiptArg.trim());
  let realReceipt = '';
  let rawReceiptText = receiptArg;
  if (!isHexReceipt) {
    const receiptAbs = path.resolve(receiptArg);
    const receiptLstat = inspectLstat(receiptAbs);
    const looksLikePath =
      receiptArg.includes(path.sep) ||
      receiptArg.includes('/') ||
      receiptArg.startsWith('.');
    if (receiptLstat.exists || receiptLstat.errorCode || (looksLikePath && !isPathOutsideRepo(receiptAbs))) {
      realReceipt = resolveExistingOutsideRepo(receiptArg, '--sha256');
      rawReceiptText = readFileSafe(realReceipt, '--sha256', 'utf8');
    }
  }

  const protectedPaths = [realInput, ...(realReceipt ? [realReceipt] : [])];
  const catalogFile = catalogPath
    ? resolveExistingOutsideRepo(catalogPath, '--catalog')
    : path.join(ROOT, 'public/data/issue-groups.json');
  const scopeFile = scopePath && resolveExistingOutsideRepo(scopePath, '--scope');
  if (scopeFile) protectedPaths.push(catalogFile, scopeFile);
  const safeReportPath = jsonReportPath
    ? resolveNewReportOutsideRepo(jsonReportPath, protectedPaths)
    : '';

  let expectedSha = '';
  try {
    expectedSha = parseReceiptSha256(rawReceiptText);
  } catch (err) {
    abortNoReport('FAIL', `Biên nhận SHA-256 không hợp lệ cho --sha256 (${err?.code || 'RECEIPT_INVALID'}).`, 1);
  }

  const rawBytes = readFileSafe(realInput, '--input');
  const actualSha = await computeBytesSha256(rawBytes);
  if (actualSha !== expectedSha) {
    abortNoReport('FAIL', 'SHA256_MISMATCH: Mã băm tệp --input không khớp biên nhận --sha256.', 1);
  }

  const payload = readJson(rawBytes, '--input');
  const catalogBytes = readFileSafe(catalogFile, '--catalog');
  const catalogSha256 = await computeBytesSha256(catalogBytes);
  const issueGroups = readJson(catalogBytes, '--catalog');
  const catalogMode = scopeFile ? 'candidate' : 'repository';
  if (scopeFile) {
    const scope = readJson(readFileSafe(scopeFile, '--scope'), '--scope');
    verifyCandidate(scope, catalogSha256, issueGroups, payload);
  }

  const contractIssues = collectStoryContractIssues(payload, issueGroups);

  if (contractIssues.length > 0) {
    if (safeReportPath) {
      writeNewReportAtomic(safeReportPath, {
        ok: false,
        catalogMode,
        catalogSha256,
        sha256: actualSha,
        issueCount: contractIssues.length,
        issues: contractIssues
      });
    }
    console.error(`[FAIL] Phát hiện ${contractIssues.length} điểm không tương thích hợp đồng FE / SLL:`);
    for (const item of contractIssues) {
      const ruleTag = item.ruleId ? ` [${item.ruleId}]` : '';
      const locTag = item.location ? ` @ ${item.location}` : '';
      console.error(`  - ${item.code}${ruleTag}${locTag}`);
    }
    if (safeReportPath) {
      console.error('[INFO] Đã ghi báo cáo lỗi mới vào tệp --json ngoài kho mã.');
    } else {
      console.error('[INFO] Lượt hiện tại chưa tạo báo cáo.');
    }
    process.exit(1);
  }

  const registry = adaptStoryBundle(payload, issueGroups, actualSha);
  const allRequestEntries = registry.stories.flatMap((st) => st.requestEntries);
  const totals = summarizeStoryRequestStatuses(allRequestEntries);

  const summary = {
    ok: true,
    catalogMode,
    catalogSha256,
    schemaVersion: registry.schemaVersion,
    audience: registry.audience,
    asOf: registry.asOf,
    reviewDate: registry.reviewDate,
    sha256: registry.sha256,
    storyCount: registry.stories.length,
    totals,
    stories: registry.stories.map((st) => {
      const stStats = summarizeStoryRequestStatuses(st.requestEntries);
      return {
        issueCode: st.issueCode,
        portalRightId: st.portalRightId,
        portalRightLabel: st.portalRightLabel,
        primaryFigure: `${st.primaryFigure.label}: ${st.primaryFigure.valueText} (${st.primaryFigure.note})`,
        requestCount: stStats.totalRequests,
        confirmedAnswers: stStats.confirmedAnswers,
        answers: stStats.answers,
        deliveries: stStats.deliveries,
        sourceCount: st.story.sources.length,
        recordCount: st.story.records.length
      };
    }),
    discrepancyCount: registry.discrepancies.length,
    discrepancies: registry.discrepancies
  };

  if (safeReportPath) {
    writeNewReportAtomic(safeReportPath, summary);
  }

  const d = totals.deliveries;
  console.log(
    `[PASS] Hợp đồng bplus.private.1 hợp lệ: catalog=${catalogMode} · stories=${summary.storyCount} · requests=${totals.totalRequests} · answers_confirmed=${totals.confirmedAnswers} · delivery(scheduled=${d.scheduled}, viewed=${d.viewed}, partial=${d.partial}, complete=${d.complete}, unconfirmed=${d.unconfirmed}, not_applicable=${d.not_applicable}) · discrepancies=${summary.discrepancyCount}.`
  );
  if (safeReportPath) {
    console.log('[INFO] Đã ghi báo cáo chi tiết mới vào tệp --json ngoài kho mã.');
  }
}

function isCliEntrypoint() {
  if (!process.argv[1]) return false;
  try {
    return fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
  }
}

if (isCliEntrypoint()) {
  main().catch((err) => {
    const errCode = typeof err?.code === 'string' ? err.code : 'UNEXPECTED_ERROR';
    abortNoReport('FAIL', `${errCode}: Lỗi không mong đợi khi thực thi bộ kiểm hợp đồng.`, 1);
  });
}
