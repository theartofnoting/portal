#!/usr/bin/env node
/**
 * Công cụ kiểm tra hợp đồng dữ liệu Story B+ (bplus.private.1) độc lập ngoài Git dành cho Master / Người vận hành:
 *   node scripts/verify-story-contract.mjs --input /duong-dan-ngoai-repo/ownerPreview.json --sha256 <64hex-hoac-tep-sha256>
 *
 * Thực hiện trong một lượt duy nhất:
 *  1. Xác minh tệp đầu vào nằm ngoài kho portal (chống đưa dữ liệu riêng vào Git).
 *  2. Đối chiếu mã băm SHA-256 trên byte gốc với biên nhận độc lập trước khi phân tích JSON.
 *  3. Thu thập toàn bộ lỗi cấu trúc TKT-NAME-01 và Semantic Legal Layer (R3, R4, R6) trên mọi hồ sơ và mọi ý hỏi.
 *  4. Xuất bảng tổng hợp trạng thái chứng cứ từng mã và bảng đối chiếu khác biệt với danh mục công khai hiện hành.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  adaptStoryBundle,
  collectStoryContractIssues,
  computeBytesSha256,
  parseReceiptSha256
} from '../src/utils/storyAdapter.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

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

function assertOutsideRepo(targetPath, label) {
  const abs = path.resolve(targetPath);
  const rel = path.relative(ROOT, abs);
  if (!rel.startsWith('..') || path.isAbsolute(rel)) {
    console.error(`[BLOCKED] ${label} phải đặt bên ngoài kho Git portal: ${abs}`);
    process.exit(2);
  }
  return abs;
}

async function main() {
  const { inputPath, receiptArg, jsonReportPath } = parseArgs(process.argv.slice(2));
  if (!inputPath || !receiptArg) {
    console.error(
      'Cách dùng: node scripts/verify-story-contract.mjs --input <ngoai-repo/ownerPreview.json> --sha256 <64hex-hoac-tep-bien-nhan> [--json <ngoai-repo/report.json>]'
    );
    process.exit(2);
  }

  const absInput = assertOutsideRepo(inputPath, 'Tệp đầu vào (--input)');
  const absReport = jsonReportPath ? assertOutsideRepo(jsonReportPath, 'Báo cáo JSON (--json)') : '';

  let rawReceiptText = receiptArg;
  if (!/^[a-f0-9]{64}$/i.test(receiptArg.trim()) && fs.existsSync(receiptArg)) {
    const absReceipt = assertOutsideRepo(receiptArg, 'Tệp biên nhận (--sha256)');
    rawReceiptText = fs.readFileSync(absReceipt, 'utf8');
  }

  let expectedSha = '';
  try {
    expectedSha = parseReceiptSha256(rawReceiptText);
  } catch (err) {
    console.error(`[FAIL] Biên nhận SHA-256 không hợp lệ (${err.code || 'ERROR'}): ${err.message}`);
    process.exit(1);
  }

  const rawBytes = fs.readFileSync(absInput);
  const actualSha = await computeBytesSha256(rawBytes);
  if (actualSha !== expectedSha) {
    console.error(
      `[FAIL] SHA-256 không khớp biên nhận độc lập: thực tế=${actualSha} != biên nhận=${expectedSha}`
    );
    process.exit(1);
  }

  let payload = null;
  try {
    payload = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(rawBytes));
  } catch {
    console.error('[FAIL] Tệp đầu vào không phải JSON UTF-8 hợp lệ.');
    process.exit(1);
  }

  const issueGroups = JSON.parse(
    fs.readFileSync(path.join(ROOT, 'public/data/issue-groups.json'), 'utf8')
  );
  const contractIssues = collectStoryContractIssues(payload, issueGroups);

  if (contractIssues.length > 0) {
    if (absReport) {
      fs.writeFileSync(
        absReport,
        JSON.stringify({ ok: false, sha256: actualSha, issueCount: contractIssues.length, issues: contractIssues }, null, 2),
        'utf8'
      );
    }
    console.error(`[FAIL] Phát hiện ${contractIssues.length} điểm không tương thích hợp đồng FE / SLL:`);
    for (const item of contractIssues) {
      const ruleTag = item.ruleId ? ` [${item.ruleId}]` : '';
      console.error(`  - [${item.issueCode}] ${item.code}${ruleTag} @ ${item.location}: ${item.message}`);
    }
    process.exit(1);
  }

  const registry = adaptStoryBundle(payload, issueGroups, actualSha);
  const summary = {
    ok: true,
    schemaVersion: registry.schemaVersion,
    audience: registry.audience,
    asOf: registry.asOf,
    reviewDate: registry.reviewDate,
    sha256: registry.sha256,
    storyCount: registry.stories.length,
    stories: registry.stories.map((st) => ({
      issueCode: st.issueCode,
      portalRightId: st.portalRightId,
      portalRightLabel: st.portalRightLabel,
      primaryFigure: `${st.primaryFigure.label}: ${st.primaryFigure.valueText} (${st.primaryFigure.note})`,
      requestCount: st.requestEntries.length,
      confirmedAnswers: st.requestEntries.filter((r) => r.answer !== 'unconfirmed').length,
      confirmedDeliveries: st.requestEntries.filter((r) => r.deliveryVisible && r.delivery !== 'unconfirmed').length,
      sourceCount: st.story.sources.length,
      recordCount: st.story.records.length
    })),
    discrepancyCount: registry.discrepancies.length,
    discrepancies: registry.discrepancies
  };

  if (absReport) {
    fs.writeFileSync(absReport, JSON.stringify(summary, null, 2), 'utf8');
  }

  console.log(
    `[PASS] Hợp đồng bplus.private.1 hợp lệ: ${summary.storyCount} hồ sơ · asOf=${summary.reviewDate} · SHA-256=${actualSha.slice(0, 12)}… · ${summary.discrepancyCount} điểm khác biệt với danh mục công khai.`
  );
  for (const s of summary.stories) {
    console.log(
      `  • ${s.issueCode} (${s.portalRightId} · ${s.portalRightLabel}) — ${s.primaryFigure} | requests=${s.requestCount} (phản hồi xác nhận=${s.confirmedAnswers}, giao hồ sơ xác nhận=${s.confirmedDeliveries}) | nguồn=${s.sourceCount}, bản ghi=${s.recordCount}`
    );
  }
}

main();
