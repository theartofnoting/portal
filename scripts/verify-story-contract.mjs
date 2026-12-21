#!/usr/bin/env node
/**
 * Công cụ kiểm tra hợp đồng dữ liệu Story B+ (bplus.private.1) độc lập ngoài Git dành cho Master / Người vận hành:
 *   node scripts/verify-story-contract.mjs --input <ngoai-repo/ownerPreview.json> --sha256 <64hex-hoac-tep-bien-nhan> [--json <ngoai-repo/bao-cao-moi.json>]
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
  let inputPath = process.env.PRIVATE_INPUT || '';
  let receiptArg = process.env.PRIVATE_SHA256 || '';
  let jsonReportPath = '';

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--input' && argv[i + 1]) {
      inputPath = argv[i + 1];
      i += 1;
    } else if (arg === '--sha256' && argv[i + 1]) {
      receiptArg = argv[i + 1];
      i += 1;
    } else if (arg === '--json' && argv[i + 1]) {
      jsonReportPath = argv[i + 1];
      i += 1;
    }
  }
  return { inputPath, receiptArg, jsonReportPath };
}

function isOutsideDir(candidatePath, baseDir) {
  const rel = path.relative(baseDir, candidatePath);
  return rel !== '' && rel.startsWith('..') && !path.isAbsolute(rel);
}

function existsOrSymlink(targetPath) {
  try {
    fs.lstatSync(targetPath);
    return true;
  } catch {
    return false;
  }
}

function resolveRealAncestorPath(targetAbsPath) {
  const trailing = [];
  let cursor = targetAbsPath;
  while (!existsOrSymlink(cursor)) {
    const parent = path.dirname(cursor);
    if (parent === cursor) break;
    trailing.unshift(path.basename(cursor));
    cursor = parent;
  }
  const realBase = fs.realpathSync(cursor);
  return path.join(realBase, ...trailing);
}

function abortNoReport(code, message, exitCode = 1) {
  console.error(`[${code}] ${message} Lượt hiện tại chưa tạo báo cáo.`);
  process.exit(exitCode);
}

function resolveExistingOutsideRepo(targetPath, flagLabel) {
  const abs = path.resolve(targetPath);
  if (!isOutsideDir(abs, ROOT) || !isOutsideDir(abs, REAL_ROOT)) {
    abortNoReport('BLOCKED', `Đường dẫn ${flagLabel} phải nằm ngoài kho mã portal.`, 2);
  }
  if (!existsOrSymlink(abs)) {
    abortNoReport('FAIL', `Không tìm thấy tệp cho ${flagLabel}.`, 2);
  }
  let realPath = '';
  try {
    realPath = fs.realpathSync(abs);
  } catch {
    abortNoReport('FAIL', `Không thể đọc đường dẫn thực cho ${flagLabel}.`, 2);
  }
  if (!isOutsideDir(realPath, ROOT) || !isOutsideDir(realPath, REAL_ROOT)) {
    abortNoReport('BLOCKED', `Đường dẫn thực của ${flagLabel} trỏ vào bên trong kho mã portal.`, 2);
  }
  return realPath;
}

function resolveNewReportOutsideRepo(targetPath, protectedRealPaths) {
  const abs = path.resolve(targetPath);
  if (!isOutsideDir(abs, ROOT) || !isOutsideDir(abs, REAL_ROOT)) {
    abortNoReport('BLOCKED', 'Đường dẫn --json phải nằm ngoài kho mã portal.', 2);
  }
  if (existsOrSymlink(abs)) {
    abortNoReport('BLOCKED', 'Tệp đích --json đã tồn tại; từ chối ghi đè.', 2);
  }

  let canonicalTarget = '';
  try {
    canonicalTarget = resolveRealAncestorPath(abs);
  } catch {
    abortNoReport('FAIL', 'Không thể xác định thư mục đích cho --json.', 2);
  }

  if (!isOutsideDir(canonicalTarget, ROOT) || !isOutsideDir(canonicalTarget, REAL_ROOT)) {
    abortNoReport('BLOCKED', 'Thư mục đích của --json trỏ vào bên trong kho mã portal.', 2);
  }
  if (existsOrSymlink(canonicalTarget)) {
    abortNoReport('BLOCKED', 'Tệp đích --json đã tồn tại theo đường dẫn thực; từ chối ghi đè.', 2);
  }
  if (protectedRealPaths.includes(canonicalTarget)) {
    abortNoReport('BLOCKED', 'Đường dẫn --json trùng với tệp đầu vào hoặc biên nhận; từ chối ghi đè.', 2);
  }

  return canonicalTarget;
}

function writeNewReportAtomic(reportPath, reportObject) {
  const targetDir = path.dirname(reportPath);
  fs.mkdirSync(targetDir, { recursive: true });
  const realDir = fs.realpathSync(targetDir);
  if (!isOutsideDir(realDir, ROOT) || !isOutsideDir(realDir, REAL_ROOT)) {
    abortNoReport('BLOCKED', 'Thư mục đích của --json nằm trong kho mã portal.', 2);
  }
  const safePath = path.join(realDir, path.basename(reportPath));
  try {
    fs.writeFileSync(safePath, `${JSON.stringify(reportObject, null, 2)}\n`, {
      encoding: 'utf8',
      flag: 'wx'
    });
  } catch (err) {
    if (err?.code === 'EEXIST') {
      abortNoReport('BLOCKED', 'Tệp đích --json đã tồn tại; từ chối ghi đè.', 2);
    }
    abortNoReport('FAIL', 'Không thể ghi tệp báo cáo mới cho --json.', 2);
  }
}

async function main() {
  const { inputPath, receiptArg, jsonReportPath } = parseArgs(process.argv.slice(2));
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
  if (!isHexReceipt && existsOrSymlink(path.resolve(receiptArg))) {
    realReceipt = resolveExistingOutsideRepo(receiptArg, '--sha256');
    rawReceiptText = fs.readFileSync(realReceipt, 'utf8');
  }

  const protectedPaths = [realInput, ...(realReceipt ? [realReceipt] : [])];
  const safeReportPath = jsonReportPath
    ? resolveNewReportOutsideRepo(jsonReportPath, protectedPaths)
    : '';

  let expectedSha = '';
  try {
    expectedSha = parseReceiptSha256(rawReceiptText);
  } catch (err) {
    abortNoReport('FAIL', `Biên nhận SHA-256 không hợp lệ (${err?.code || 'RECEIPT_INVALID'}).`, 1);
  }

  const rawBytes = fs.readFileSync(realInput);
  const actualSha = await computeBytesSha256(rawBytes);
  if (actualSha !== expectedSha) {
    abortNoReport('FAIL', 'SHA256_MISMATCH: Mã băm tệp đầu vào không khớp biên nhận độc lập.', 1);
  }

  let payload = null;
  try {
    payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(rawBytes));
  } catch {
    abortNoReport('FAIL', 'JSON_PARSE_ERROR: Tệp đầu vào không phải JSON UTF-8 hợp lệ.', 1);
  }

  const issueGroups = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/data/issue-groups.json'), 'utf8')
  );
  const contractIssues = collectStoryContractIssues(payload, issueGroups);

  if (contractIssues.length > 0) {
    if (safeReportPath) {
      writeNewReportAtomic(safeReportPath, {
        ok: false,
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
    `[PASS] Hợp đồng bplus.private.1 hợp lệ: stories=${summary.storyCount} · requests=${totals.totalRequests} · answers_confirmed=${totals.confirmedAnswers} · delivery(scheduled=${d.scheduled}, viewed=${d.viewed}, partial=${d.partial}, complete=${d.complete}, unconfirmed=${d.unconfirmed}, not_applicable=${d.not_applicable}) · discrepancies=${summary.discrepancyCount}.`
  );
  if (safeReportPath) {
    console.log('[INFO] Đã ghi báo cáo chi tiết mới vào tệp --json ngoài kho mã.');
  }
}

main();
