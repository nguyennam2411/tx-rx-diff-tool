import { LABELS } from '../../../config/labels';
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
import { compareFullLogs } from './fullLogDiff';

/**
 * Aggregate matched file pairs into a single `FolderReport` summary object
 * using full-log comparison (no log lines filtered).
 */
export function buildFolderReport(
  folderNameA: string,
  folderNameB: string,
  pairs: MatchedFilePair[],
  ignoreTimestamp = true,
): FolderReport {
  let matchedCount = 0;
  let diffCount = 0;
  let onlyLeftCount = 0;
  let onlyRightCount = 0;

  const items: FolderCompareItem[] = pairs.map((pair) => {
    const analysis = compareFullLogs(
      pair.left?.content ?? null,
      pair.right?.content ?? null,
      ignoreTimestamp,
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
      summaryText: analysis.summaryText,
      diffHighlights: analysis.diffHighlights,
      diffResult: analysis.diffResult,
    };
  });

  return {
    folderNameA,
    folderNameB,
    ignoreTimestamp,
    totalPairs: items.length,
    matchedCount,
    diffCount,
    onlyLeftCount,
    onlyRightCount,
    items,
  };
}

export function generateFolderMarkdownReport(report: FolderReport): string {
  const reportCopy = LABELS.reports.folder;
  const lines: string[] = [
    reportCopy.markdownTitle,
    '',
    `- **${LABELS.sides.folderA}:** \`${report.folderNameA}\``,
    `- **${LABELS.sides.folderB}:** \`${report.folderNameB}\``,
    `- **${reportCopy.ignoreTimestampLabel}** ${report.ignoreTimestamp ? reportCopy.enabled : reportCopy.disabled}`,
    `- **${reportCopy.totalPairsLabel}** ${report.totalPairs}`,
    `- **MATCH:** ${report.matchedCount}`,
    `- **DIFF:** ${report.diffCount}`,
    `- **ONLY_LEFT:** ${report.onlyLeftCount}`,
    `- **ONLY_RIGHT:** ${report.onlyRightCount}`,
    '',
    `| # | Status | Vehicle / File Key | VIN | File A | File B | Lines A | Lines B | Modified | Only A | Only B | ${reportCopy.summaryColHeader} |`,
    '| ---: | --- | --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | --- |',
  ];

  report.items.forEach((item, idx) => {
    const stats = item.diffResult.stats;
    const summary =
      item.diffHighlights.length > 0
        ? item.diffHighlights.join('; ')
        : item.summaryText;

    lines.push(
      `| ${idx + 1} | ${item.status} | ${escapeMarkdownCell(item.vehicleName)} | ${escapeMarkdownCell(item.vin ?? LABELS.sides.empty)} | ${escapeMarkdownCell(item.leftFile?.fileName ?? LABELS.sides.empty)} | ${escapeMarkdownCell(item.rightFile?.fileName ?? LABELS.sides.empty)} | ${stats.totalLinesA} | ${stats.totalLinesB} | ${stats.modifiedCount} | ${stats.onlyACount} | ${stats.onlyBCount} | ${escapeMarkdownCell(summary)} |`,
    );
  });

  return lines.join('\n');
}

export function generateFolderCsvReport(report: FolderReport): string {
  const reportCopy = LABELS.reports.folder;
  const csvLines: string[] = [reportCopy.csvHeaders.map(escapeCsvCell).join(',')];

  report.items.forEach((item, idx) => {
    const stats = item.diffResult.stats;
    const summary =
      item.diffHighlights.length > 0
        ? item.diffHighlights.join('; ')
        : item.summaryText;

    const cells = [
      String(idx + 1),
      item.status,
      report.ignoreTimestamp ? reportCopy.csvYes : reportCopy.csvNo,
      item.vehicleName,
      item.vin ?? '',
      item.leftFile?.fileName ?? '',
      item.rightFile?.fileName ?? '',
      String(stats.totalLinesA),
      String(stats.totalLinesB),
      String(stats.sameCount),
      String(stats.modifiedCount),
      String(stats.onlyACount),
      String(stats.onlyBCount),
      summary,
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
