import { useCallback, useMemo, useState } from 'react';
import type { TableFocusRequest } from '../../../components/shared/DataTableShell';
import { LABELS } from '../../../config/labels';
import {
  useKeywordSearch,
  type UseKeywordSearchReturn,
} from '../../../hooks/useKeywordSearch';
import type {
  CompareStatus,
  GroupedTx,
  LogStats,
  MergedTxRow,
} from '../../../types/log';
import { isEmptyRxPacket } from '../../../utils/hex';
import { matchesHexKeyword } from '../../../utils/keywordSearch';
import { groupTransactions, mergeGroupedLogs } from '../core/grouper';
import { buildMergedRows } from '../core/merger';
import { parseLog } from '../core/parser';

const NO_DATA_TIMEOUT_SEARCH = LABELS.singleDiff.noDataTimeoutBadge.toLowerCase();
const NO_DATA_SEARCH = LABELS.singleDiff.noDataBadge.toLowerCase();

function groupMatchesKeyword(group: GroupedTx | null, trimmedKeyword: string): boolean {
  if (!group) {
    return false;
  }
  const lowerQuery = trimmedKeyword.toLowerCase();
  return group.variants.some((variant) => {
    if (matchesHexKeyword(variant.rxFull, trimmedKeyword)) {
      return true;
    }
    if (variant.rxFull === '') {
      return NO_DATA_TIMEOUT_SEARCH.includes(lowerQuery);
    }
    if (isEmptyRxPacket(variant.rxFull)) {
      return NO_DATA_SEARCH.includes(lowerQuery);
    }
    return false;
  });
}

function inspectTxRxRowKeyword(row: MergedTxRow, trimmedKeyword: string) {
  const txMatched = matchesHexKeyword(row.tx, trimmedKeyword);
  return {
    id: row.id,
    hasLeft: (txMatched && row.left !== null) || groupMatchesKeyword(row.left, trimmedKeyword),
    hasRight: (txMatched && row.right !== null) || groupMatchesKeyword(row.right, trimmedKeyword),
  };
}

export interface UseLogDiffReturn {
  leftLogText: string;
  setLeftLogText: (value: string) => void;
  rightLogText: string;
  setRightLogText: (value: string) => void;
  leftFileName: string;
  setLeftFileName: (name: string) => void;
  rightFileName: string;
  setRightFileName: (name: string) => void;
  statusFilter: CompareStatus | 'ALL';
  setStatusFilter: (status: CompareStatus | 'ALL') => void;
  hideNoData: boolean;
  setHideNoData: (hide: boolean) => void;
  mergedRows: MergedTxRow[];
  filteredRows: MergedTxRow[];
  stats: LogStats;
  keywordSearch: UseKeywordSearchReturn;
  focusRequest: TableFocusRequest | null;
  clearFocusRequest: () => void;
  swapLogs: () => void;
  clearLogs: () => void;
  resetFilters: () => void;
}

/**
 * React hook managing raw log inputs, conditional-compare status / no-data filters,
 * shared keyword search navigation, and the memoized `parse -> group -> merge -> buildMergedRows` pipeline.
 */
export function useLogDiff(): UseLogDiffReturn {
  const [leftLogText, setLeftLogText] = useState('');
  const [rightLogText, setRightLogText] = useState('');
  const [leftFileName, setLeftFileName] = useState('');
  const [rightFileName, setRightFileName] = useState('');
  const [statusFilter, setStatusFilter] = useState<CompareStatus | 'ALL'>('ALL');
  const [hideNoData, setHideNoData] = useState(false);
  const [focusRequest, setFocusRequest] = useState<TableFocusRequest | null>(null);

  const leftTransactions = useMemo(() => parseLog(leftLogText), [leftLogText]);
  const rightTransactions = useMemo(() => parseLog(rightLogText), [rightLogText]);

  const leftGrouped = useMemo(
    () => groupTransactions(leftTransactions),
    [leftTransactions],
  );
  const rightGrouped = useMemo(
    () => groupTransactions(rightTransactions),
    [rightTransactions],
  );

  const mergedEntries = useMemo(
    () => mergeGroupedLogs(leftGrouped, rightGrouped),
    [leftGrouped, rightGrouped],
  );

  const mergedRows = useMemo(
    () => buildMergedRows(mergedEntries),
    [mergedEntries],
  );

  const stats = useMemo<LogStats>(() => {
    let match = 0;
    let diff = 0;
    let multiVariant = 0;
    let onlyLeft = 0;
    let onlyRight = 0;
    let noData = 0;

    for (const row of mergedRows) {
      if (row.isNoData) {
        noData += 1;
      }
      switch (row.status) {
        case 'MATCH':
          match += 1;
          break;
        case 'DIFF':
          diff += 1;
          break;
        case 'MULTI_VARIANT':
          multiVariant += 1;
          break;
        case 'ONLY_LEFT':
          onlyLeft += 1;
          break;
        case 'ONLY_RIGHT':
          onlyRight += 1;
          break;
      }
    }

    return {
      total: mergedRows.length,
      match,
      diff,
      multiVariant,
      onlyLeft,
      onlyRight,
      noData,
      leftTxCount: leftTransactions.length,
      rightTxCount: rightTransactions.length,
      leftUniqueTxCount: leftGrouped.size,
      rightUniqueTxCount: rightGrouped.size,
    };
  }, [
    mergedRows,
    leftTransactions.length,
    rightTransactions.length,
    leftGrouped.size,
    rightGrouped.size,
  ]);

  const filteredRows = useMemo(() => {
    return mergedRows.filter((row) => {
      if (statusFilter !== 'ALL' && row.status !== statusFilter) {
        return false;
      }
      if (hideNoData && row.isNoData) {
        return false;
      }
      return true;
    });
  }, [mergedRows, statusFilter, hideNoData]);

  const handleNavigateToRow = useCallback((visibleIdx: number) => {
    setFocusRequest((prev) => ({
      index: visibleIdx,
      nonce: (prev?.nonce ?? 0) + 1,
    }));
  }, []);

  const clearFocusRequest = useCallback(() => {
    setFocusRequest(null);
  }, []);

  const keywordSearch = useKeywordSearch({
    items: filteredRows,
    inspectItem: inspectTxRxRowKeyword,
    onNavigate: handleNavigateToRow,
    onResetNavigation: clearFocusRequest,
  });
  const { handleKeywordChange, resetCursor } = keywordSearch;

  const swapLogs = useCallback(() => {
    setLeftLogText(rightLogText);
    setRightLogText(leftLogText);
    setLeftFileName(rightFileName);
    setRightFileName(leftFileName);
    setFocusRequest(null);
  }, [leftLogText, rightLogText, leftFileName, rightFileName]);

  const clearLogs = useCallback(() => {
    setLeftLogText('');
    setRightLogText('');
    setLeftFileName('');
    setRightFileName('');
    setStatusFilter('ALL');
    setHideNoData(false);
    setFocusRequest(null);
    handleKeywordChange('');
  }, [handleKeywordChange]);

  const resetFilters = useCallback(() => {
    setStatusFilter('ALL');
    setHideNoData(false);
    setFocusRequest(null);
    resetCursor();
  }, [resetCursor]);

  return {
    leftLogText,
    setLeftLogText,
    rightLogText,
    setRightLogText,
    leftFileName,
    setLeftFileName,
    rightFileName,
    setRightFileName,
    statusFilter,
    setStatusFilter,
    hideNoData,
    setHideNoData,
    mergedRows,
    filteredRows,
    stats,
    keywordSearch,
    focusRequest,
    clearFocusRequest,
    swapLogs,
    clearLogs,
    resetFilters,
  };
}
