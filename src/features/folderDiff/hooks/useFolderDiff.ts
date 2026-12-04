import { useCallback, useMemo, useState } from 'react';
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
 * React hook managing Batch Folder inputs, file matching, report aggregation,
 * and detail modal selection.
 */
export function useFolderDiff(): UseFolderDiffReturn {
  const [folderNameA, setFolderNameA] = useState('');
  const [folderNameB, setFolderNameB] = useState('');
  const [entriesA, setEntriesA] = useState<FolderFileEntry[]>([]);
  const [entriesB, setEntriesB] = useState<FolderFileEntry[]>([]);
  const [selectedDetailItem, setSelectedDetailItem] =
    useState<FolderCompareItem | null>(null);

  const hasFolderData = entriesA.length > 0 || entriesB.length > 0;

  const folderReport = useMemo<FolderReport | null>(() => {
    if (!hasFolderData) {
      return null;
    }
    const pairs = matchFolderFiles(entriesA, entriesB);
    return buildFolderReport(
      folderNameA || 'Folder A',
      folderNameB || 'Folder B',
      pairs,
    );
  }, [hasFolderData, entriesA, entriesB, folderNameA, folderNameB]);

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
    setSelectedDetailItem(null);
  }, []);

  const swapFolders = useCallback(() => {
    setFolderNameA(folderNameB);
    setFolderNameB(folderNameA);
    setEntriesA(entriesB);
    setEntriesB(entriesA);
    setSelectedDetailItem(null);
  }, [folderNameA, folderNameB, entriesA, entriesB]);

  return {
    folderNameA,
    folderNameB,
    entriesA,
    entriesB,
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
