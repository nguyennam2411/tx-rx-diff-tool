import type {
  LogAnalysisDetail,
  LogKind,
  PairCompareStatus,
} from '../../../../types/folder';
import { parseLog } from '../../../txRxDiff/core/parser';
import { analyzeAutoTestPair } from './autoTestAnalyzer';
import { analyzeGeneralPair } from './generalAnalyzer';
import { analyzeTxRxPair } from './txRxAnalyzer';

const AUTOTEST_DETECT_REGEX = /AutoTest Log File|\[Compare Sys Lv1\]/i;

/**
 * Auto-detect the log type (`AUTOTEST`, `TX_RX`, or `GENERAL`) from either file's content.
 */
export function detectLogKind(
  contentA: string | null,
  contentB: string | null,
): LogKind {
  const combined = `${contentA ?? ''}\n${contentB ?? ''}`;
  if (AUTOTEST_DETECT_REGEX.test(combined)) {
    return 'AUTOTEST';
  }
  const hasTxA = contentA ? parseLog(contentA).length > 0 : false;
  const hasTxB = contentB ? parseLog(contentB).length > 0 : false;
  if (hasTxA || hasTxB) {
    return 'TX_RX';
  }
  return 'GENERAL';
}

/**
 * Auto-detect log format and run the corresponding comparison analyzer on a file pair.
 */
export function analyzeLogPair(
  contentA: string | null,
  contentB: string | null,
): {
  logKind: LogKind;
  status: PairCompareStatus;
  summaryText: string;
  diffHighlights: string[];
  detail: LogAnalysisDetail;
} {
  const logKind = detectLogKind(contentA, contentB);

  switch (logKind) {
    case 'AUTOTEST':
      return { logKind, ...analyzeAutoTestPair(contentA, contentB) };
    case 'TX_RX':
      return { logKind, ...analyzeTxRxPair(contentA, contentB) };
    case 'GENERAL':
    default:
      return { logKind, ...analyzeGeneralPair(contentA, contentB) };
  }
}
