import type {
  FolderCompareItem,
  FolderReport,
  MatchedFilePair,
} from '../../../types/folder';
import {
  escapeCsvCell,
  escapeMarkdownCell,
  getReportTimestamp,
  triggerBrowserDownload,
} from '../../../utils/exportHelpers';
import { analyzeLogPair } from './analyzers';

function extractItemReportColumns(item: FolderCompareItem): {
  versionA: string;
  versionB: string;
  errorsA: string;
  errorsB: string;
  durationA: string;
  durationB: string;
  diffSummary: string;
} {
  if (item.detail.kind === 'AUTOTEST') {
    const l = item.detail.left;
    const r = item.detail.right;
    return {
      versionA: l?.appFwVersion ?? '—',
      versionB: r?.appFwVersion ?? '—',
      errorsA: l ? String(l.errors.length) : '—',
      errorsB: r ? String(r.errors.length) : '—',
      durationA: l?.durationText ?? '—',
      durationB: r?.durationText ?? '—',
      diffSummary:
        item.diffHighlights.length > 0
          ? item.diffHighlights.join('; ')
          : item.summaryText,
    };
  }

  if (item.detail.kind === 'TX_RX') {
    return {
      versionA: 'TX-RX',
      versionB: 'TX-RX',
      errorsA: String(item.detail.stats.diff),
      errorsB: String(item.detail.stats.multiVariant),
      durationA: '—',
      durationB: '—',
      diffSummary:
        item.diffHighlights.length > 0
          ? item.diffHighlights.join('; ')
          : item.summaryText,
    };
  }

  return {
    versionA: 'General',
    versionB: 'General',
    errorsA: String(item.detail.changedLinesCount),
    errorsB: '—',
    durationA: '—',
    durationB: '—',
    diffSummary:
      item.diffHighlights.length > 0
        ? item.diffHighlights.join('; ')
        : item.summaryText,
  };
}

/**
 * Aggregate matched file pairs into a single `FolderReport` summary object.
 */
export function buildFolderReport(
  folderNameA: string,
  folderNameB: string,
  pairs: MatchedFilePair[],
): FolderReport {
  let matchedCount = 0;
  let diffCount = 0;
  let onlyLeftCount = 0;
  let onlyRightCount = 0;

  const items: FolderCompareItem[] = pairs.map((pair) => {
    const analysis = analyzeLogPair(
      pair.left?.content ?? null,
      pair.right?.content ?? null,
    );

    switch (analysis.status) {
      case 'MATCH':
        matchedCount += 1;
        break;
      case 'DIFF':
        diffCount += 1;
        break;
      case 'ONLY_LEFT':
        onlyLeftCount += 1;
        break;
      case 'ONLY_RIGHT':
        onlyRightCount += 1;
        break;
    }

    return {
      id: pair.matchKey,
      matchKey: pair.matchKey,
      vehicleName: pair.vehicleName ?? pair.matchKey,
      vin: pair.vin,
      leftFile: pair.left,
      rightFile: pair.right,
      status: analysis.status,
      logKind: analysis.logKind,
      summaryText: analysis.summaryText,
      diffHighlights: analysis.diffHighlights,
      detail: analysis.detail,
    };
  });

  return {
    folderNameA,
    folderNameB,
    totalPairs: items.length,
    matchedCount,
    diffCount,
    onlyLeftCount,
    onlyRightCount,
    items,
  };
}

export function generateFolderMarkdownReport(report: FolderReport): string {
  const lines: string[] = [
    '# Batch Folder Comparison Report',
    '',
    `- **Folder A:** \`${report.folderNameA}\``,
    `- **Folder B:** \`${report.folderNameB}\``,
    `- **Tổng cặp / file:** ${report.totalPairs}`,
    `- **MATCH:** ${report.matchedCount}`,
    `- **DIFF:** ${report.diffCount}`,
    `- **ONLY_LEFT:** ${report.onlyLeftCount}`,
    `- **ONLY_RIGHT:** ${report.onlyRightCount}`,
    '',
    '| # | Status | Vehicle / Sim | VIN | Log Kind | Version A | Version B | Errors A | Errors B | Duration A | Duration B | Tóm tắt sai lệch |',
    '| ---: | --- | --- | --- | --- | --- | --- | ---: | ---: | --- | --- | --- |',
  ];

  report.items.forEach((item, idx) => {
    const cols = extractItemReportColumns(item);
    lines.push(
      `| ${idx + 1} | ${item.status} | ${escapeMarkdownCell(item.vehicleName)} | ${escapeMarkdownCell(item.vin ?? '—')} | ${item.logKind} | ${escapeMarkdownCell(cols.versionA)} | ${escapeMarkdownCell(cols.versionB)} | ${cols.errorsA} | ${cols.errorsB} | ${escapeMarkdownCell(cols.durationA)} | ${escapeMarkdownCell(cols.durationB)} | ${escapeMarkdownCell(cols.diffSummary)} |`,
    );
  });

  return lines.join('\n');
}

export function generateFolderCsvReport(report: FolderReport): string {
  const headers = [
    'Index',
    'Status',
    'Vehicle / Sim',
    'VIN',
    'Log Kind',
    'File A',
    'File B',
    'Version A',
    'Version B',
    'Errors A',
    'Errors B',
    'Duration A',
    'Duration B',
    'Diff Summary',
  ];

  const csvLines: string[] = [headers.map(escapeCsvCell).join(',')];

  report.items.forEach((item, idx) => {
    const cols = extractItemReportColumns(item);
    const cells = [
      String(idx + 1),
      item.status,
      item.vehicleName,
      item.vin ?? '',
      item.logKind,
      item.leftFile?.fileName ?? '',
      item.rightFile?.fileName ?? '',
      cols.versionA,
      cols.versionB,
      cols.errorsA,
      cols.errorsB,
      cols.durationA,
      cols.durationB,
      cols.diffSummary,
    ];
    csvLines.push(cells.map(escapeCsvCell).join(','));
  });

  return `\uFEFF${csvLines.join('\r\n')}`;
}

export function exportFolderReportToMarkdown(
  report: FolderReport,
  filename = `folder-diff-report-${getReportTimestamp()}.md`,
): string {
  const content = generateFolderMarkdownReport(report);
  triggerBrowserDownload(content, filename, 'text/markdown;charset=utf-8');
  return content;
}

export function exportFolderReportToCsv(
  report: FolderReport,
  filename = `folder-diff-report-${getReportTimestamp()}.csv`,
): string {
  const content = generateFolderCsvReport(report);
  triggerBrowserDownload(content, filename, 'text/csv;charset=utf-8');
  return content;
}
