import { useCallback, useMemo, useState } from 'react';
import { LABELS } from '../../../config/labels';
import type {
  FolderCompareItem,
  FolderFileEntry,
  FolderReport,
} from '../../../types/folder';
import { matchFolderFiles } from '../core/fileMatcher';
import { buildFolderReport } from '../core/folderReportBuilder';

export interface UseFolderDiffReturn {
  folderNameA: string;
  folderNameB: string;
  entriesA: FolderFileEntry[];
  entriesB: FolderFileEntry[];
  ignoreTimestamp: boolean;
  toggleIgnoreTimestamp: () => void;
  hasFolderData: boolean;
  folderReport: FolderReport | null;
  selectedDetailItem: FolderCompareItem | null;
  setSelectedDetailItem: (item: FolderCompareItem | null) => void;
  setFolderA: (name: string, entries: FolderFileEntry[]) => void;
  setFolderB: (name: string, entries: FolderFileEntry[]) => void;
  clearFolderA: () => void;
  clearFolderB: () => void;
  clearAllFolders: () => void;
  swapFolders: () => void;
}

/**
 * React hook managing Batch Folder inputs, file matching, timestamp normalization option,
 * full-log report aggregation, and detail modal selection.
 */
export function useFolderDiff(): UseFolderDiffReturn {
  const [folderNameA, setFolderNameA] = useState('');
  const [folderNameB, setFolderNameB] = useState('');
  const [entriesA, setEntriesA] = useState<FolderFileEntry[]>([]);
  const [entriesB, setEntriesB] = useState<FolderFileEntry[]>([]);
  const [ignoreTimestamp, setIgnoreTimestamp] = useState(true);
  const [selectedPairId, setSelectedPairId] = useState<string | null>(null);

  const hasFolderData = entriesA.length > 0 || entriesB.length > 0;

  const folderReport = useMemo<FolderReport | null>(() => {
    if (!hasFolderData) {
      return null;
    }
    const pairs = matchFolderFiles(entriesA, entriesB);
    return buildFolderReport(
      folderNameA || LABELS.sides.folderA,
      folderNameB || LABELS.sides.folderB,
      pairs,
      ignoreTimestamp,
    );
  }, [hasFolderData, entriesA, entriesB, folderNameA, folderNameB, ignoreTimestamp]);

  const selectedDetailItem = useMemo<FolderCompareItem | null>(() => {
    if (!selectedPairId || !folderReport) {
      return null;
    }
    return folderReport.items.find((item) => item.id === selectedPairId) ?? null;
  }, [selectedPairId, folderReport]);

  const setSelectedDetailItem = useCallback((item: FolderCompareItem | null) => {
    setSelectedPairId(item ? item.id : null);
  }, []);

  const toggleIgnoreTimestamp = useCallback(() => {
    setIgnoreTimestamp((prev) => !prev);
  }, []);

  const setFolderA = useCallback((name: string, entries: FolderFileEntry[]) => {
    setFolderNameA(name);
    setEntriesA(entries);
  }, []);

  const setFolderB = useCallback((name: string, entries: FolderFileEntry[]) => {
    setFolderNameB(name);
    setEntriesB(entries);
  }, []);

  const clearFolderA = useCallback(() => {
    setFolderNameA('');
    setEntriesA([]);
  }, []);

  const clearFolderB = useCallback(() => {
    setFolderNameB('');
    setEntriesB([]);
  }, []);

  const clearAllFolders = useCallback(() => {
    setFolderNameA('');
    setFolderNameB('');
    setEntriesA([]);
    setEntriesB([]);
    setSelectedPairId(null);
  }, []);

  const swapFolders = useCallback(() => {
    setFolderNameA(folderNameB);
    setFolderNameB(folderNameA);
    setEntriesA(entriesB);
    setEntriesB(entriesA);
    setSelectedPairId(null);
  }, [folderNameA, folderNameB, entriesA, entriesB]);

  return {
    folderNameA,
    folderNameB,
    entriesA,
    entriesB,
    ignoreTimestamp,
    toggleIgnoreTimestamp,
    hasFolderData,
    folderReport,
    selectedDetailItem,
    setSelectedDetailItem,
    setFolderA,
    setFolderB,
    clearFolderA,
    clearFolderB,
    clearAllFolders,
    swapFolders,
  };
}
