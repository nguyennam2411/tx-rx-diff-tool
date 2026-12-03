import type { MergedTxRow, RxVariant } from '../types/log';

function getReportTimestamp(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

function triggerBrowserDownload(
  content: string,
  filename: string,
  mimeType: string,
): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }

  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

function escapeMarkdownCell(value: string): string {
  return value.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function formatVariantPayload(variant: RxVariant): string {
  if (variant.rxFull === '') {
    return '(timeout/empty)';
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
 * Build a GitHub-Flavored Markdown report string with columns:
 * `Status`, `TX`, `RX — Tool A`, and `RX — Tool B`.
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

  const lines: string[] = [
    '# TX-RX Report',
    '',
    `- **Tổng TX:** ${rows.length}`,
    `- **MATCH:** ${matchCount}`,
    `- **DIFF:** ${diffCount}`,
    `- **MULTI_VARIANT:** ${multiVariantCount}`,
    `- **ONLY_LEFT:** ${onlyLeftCount}`,
    `- **ONLY_RIGHT:** ${onlyRightCount}`,
    '',
    '| Status | TX | RX — Tool A | RX — Tool B |',
    '| --- | --- | --- | --- |',
  ];

  for (const row of rows) {
    const leftRx = formatRxSummary(row.left?.variants) || '—';
    const rightRx = formatRxSummary(row.right?.variants) || '—';

    lines.push(
      `| ${row.status} | \`${escapeMarkdownCell(row.tx)}\` | \`${escapeMarkdownCell(leftRx)}\` | \`${escapeMarkdownCell(rightRx)}\` |`,
    );
  }

  return lines.join('\n');
}

/**
 * Build a UTF-8 CSV report string with columns:
 * `Status`, `TX`, `RX — Tool A`, and `RX — Tool B`.
 */
export function generateCsvReport(rows: MergedTxRow[]): string {
  const headers = ['Status', 'TX', 'RX — Tool A', 'RX — Tool B'];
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

/**
 * Generate a Markdown report and trigger a browser download.
 * Returns the generated Markdown string.
 */
export function exportToMarkdown(
  rows: MergedTxRow[],
  filename = `tx-rx-report-${getReportTimestamp()}.md`,
): string {
  const content = generateMarkdownReport(rows);
  triggerBrowserDownload(content, filename, 'text/markdown;charset=utf-8');
  return content;
}

/**
 * Generate a CSV report and trigger a browser download.
 * Returns the generated CSV string.
 */
export function exportToCsv(
  rows: MergedTxRow[],
  filename = `tx-rx-report-${getReportTimestamp()}.csv`,
): string {
  const content = generateCsvReport(rows);
  triggerBrowserDownload(content, filename, 'text/csv;charset=utf-8');
  return content;
}
