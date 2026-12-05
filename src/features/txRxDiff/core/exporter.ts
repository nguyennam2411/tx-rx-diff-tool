import { LABELS } from '../../../config/labels';
import type { MergedTxRow, RxVariant } from '../../../types/log';
import {
  escapeCsvCell,
  escapeMarkdownCell,
  getReportTimestamp,
  triggerBrowserDownload,
} from '../../../utils/exportHelpers';

function formatVariantPayload(variant: RxVariant): string {
  if (variant.rxFull === '') {
    return LABELS.reports.txRx.timeoutEmptyText;
  }
  return variant.rxChunks.length > 1
    ? variant.rxChunks.join(' + ')
    : variant.rxFull;
}

function formatRxSummary(variants: RxVariant[] | undefined): string {
  if (!variants || variants.length === 0) {
    return '';
  }
  if (variants.length === 1) {
    const v = variants[0];
    const payload = formatVariantPayload(v);
    return v.count > 1 ? `(x${v.count}) ${payload}` : payload;
  }
  return variants
    .map((v, idx) => `#${idx + 1} (x${v.count}): ${formatVariantPayload(v)}`)
    .join(' | ');
}

/**
 * Build a GitHub-Flavored Markdown report string for TX-RX comparisons.
 */
export function generateMarkdownReport(rows: MergedTxRow[]): string {
  let matchCount = 0;
  let diffCount = 0;
  let multiVariantCount = 0;
  let onlyLeftCount = 0;
  let onlyRightCount = 0;

  for (const row of rows) {
    switch (row.status) {
      case 'MATCH':
        matchCount += 1;
        break;
      case 'DIFF':
        diffCount += 1;
        break;
      case 'MULTI_VARIANT':
        multiVariantCount += 1;
        break;
      case 'ONLY_LEFT':
        onlyLeftCount += 1;
        break;
      case 'ONLY_RIGHT':
        onlyRightCount += 1;
        break;
    }
  }

  const reportCopy = LABELS.reports.txRx;
  const lines: string[] = [
    reportCopy.markdownTitle,
    '',
    `- **${reportCopy.totalTxLabel}** ${rows.length}`,
    `- **MATCH:** ${matchCount}`,
    `- **DIFF:** ${diffCount}`,
    `- **MULTI_VARIANT:** ${multiVariantCount}`,
    `- **ONLY_LEFT:** ${onlyLeftCount}`,
    `- **ONLY_RIGHT:** ${onlyRightCount}`,
    '',
    `| ${reportCopy.colStatus} | ${reportCopy.colTx} | ${LABELS.sides.toolACol} | ${LABELS.sides.toolBCol} |`,
    '| --- | --- | --- | --- |',
  ];

  for (const row of rows) {
    const leftRx = formatRxSummary(row.left?.variants) || LABELS.sides.empty;
    const rightRx = formatRxSummary(row.right?.variants) || LABELS.sides.empty;

    lines.push(
      `| ${row.status} | \`${escapeMarkdownCell(row.tx)}\` | \`${escapeMarkdownCell(leftRx)}\` | \`${escapeMarkdownCell(rightRx)}\` |`,
    );
  }

  return lines.join('\n');
}

/**
 * Build a UTF-8 CSV report string for TX-RX comparisons.
 */
export function generateCsvReport(rows: MergedTxRow[]): string {
  const reportCopy = LABELS.reports.txRx;
  const headers = [
    reportCopy.colStatus,
    reportCopy.colTx,
    LABELS.sides.toolACol,
    LABELS.sides.toolBCol,
  ];
  const csvLines: string[] = [headers.map(escapeCsvCell).join(',')];

  for (const row of rows) {
    const cells = [
      row.status,
      row.tx,
      formatRxSummary(row.left?.variants),
      formatRxSummary(row.right?.variants),
    ];
    csvLines.push(cells.map(escapeCsvCell).join(','));
  }

  return `\uFEFF${csvLines.join('\r\n')}`;
}

export function exportToMarkdown(
  rows: MergedTxRow[],
  filename = `tx-rx-report-${getReportTimestamp()}.md`,
): string {
  const content = generateMarkdownReport(rows);
  triggerBrowserDownload(content, filename, 'text/markdown;charset=utf-8');
  return content;
}

export function exportToCsv(
  rows: MergedTxRow[],
  filename = `tx-rx-report-${getReportTimestamp()}.csv`,
): string {
  const content = generateCsvReport(rows);
  triggerBrowserDownload(content, filename, 'text/csv;charset=utf-8');
  return content;
}
