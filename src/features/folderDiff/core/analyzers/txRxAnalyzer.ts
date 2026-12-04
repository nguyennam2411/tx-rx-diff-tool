import type {
  PairCompareStatus,
  TxRxAnalysisDetail,
  TxRxStatsSummary,
} from '../../../../types/folder';
import { groupTransactions, mergeGroupedLogs } from '../../../txRxDiff/core/grouper';
import { buildMergedRows } from '../../../txRxDiff/core/merger';
import { parseLog } from '../../../txRxDiff/core/parser';

export function analyzeTxRxPair(
  contentA: string | null,
  contentB: string | null,
): {
  status: PairCompareStatus;
  summaryText: string;
  diffHighlights: string[];
  detail: TxRxAnalysisDetail;
} {
  const txA = contentA !== null ? parseLog(contentA) : [];
  const txB = contentB !== null ? parseLog(contentB) : [];

  const grpA = groupTransactions(txA);
  const grpB = groupTransactions(txB);
  const rows = buildMergedRows(mergeGroupedLogs(grpA, grpB));

  const stats: TxRxStatsSummary = {
    total: rows.length,
    match: 0,
    diff: 0,
    multiVariant: 0,
    onlyLeft: 0,
    onlyRight: 0,
  };

  for (const row of rows) {
    switch (row.status) {
      case 'MATCH':
        stats.match += 1;
        break;
      case 'DIFF':
        stats.diff += 1;
        break;
      case 'MULTI_VARIANT':
        stats.multiVariant += 1;
        break;
      case 'ONLY_LEFT':
        stats.onlyLeft += 1;
        break;
      case 'ONLY_RIGHT':
        stats.onlyRight += 1;
        break;
    }
  }

  const diffHighlights: string[] = [];
  if (contentA !== null && contentB !== null) {
    if (stats.diff > 0) {
      diffHighlights.push(`Khác RX: ${stats.diff} TX`);
    }
    if (stats.multiVariant > 0) {
      diffHighlights.push(`Đa biến thể: ${stats.multiVariant} TX`);
    }
    if (stats.onlyLeft > 0) {
      diffHighlights.push(`Chỉ A: ${stats.onlyLeft} TX`);
    }
    if (stats.onlyRight > 0) {
      diffHighlights.push(`Chỉ B: ${stats.onlyRight} TX`);
    }
  }

  let status: PairCompareStatus;
  if (contentA !== null && contentB === null) {
    status = 'ONLY_LEFT';
  } else if (contentA === null && contentB !== null) {
    status = 'ONLY_RIGHT';
  } else {
    status = diffHighlights.length === 0 ? 'MATCH' : 'DIFF';
  }

  const summaryText =
    status === 'ONLY_LEFT'
      ? `Chỉ có Folder A • ${stats.total} TX duy nhất (${txA.length} lượt)`
      : status === 'ONLY_RIGHT'
        ? `Chỉ có Folder B • ${stats.total} TX duy nhất (${txB.length} lượt)`
        : `TX: ${stats.total} • Match: ${stats.match} • Diff: ${stats.diff}${
            stats.multiVariant > 0 ? ` • Multi-RX: ${stats.multiVariant}` : ''
          }`;

  return {
    status,
    summaryText,
    diffHighlights,
    detail: {
      kind: 'TX_RX',
      rows,
      stats,
      diffHighlights,
    },
  };
}
