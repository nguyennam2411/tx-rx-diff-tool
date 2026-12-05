/**
 * Pairwise file matching status across Folder A and Folder B.
 */
export type FileMatchGroup = 'PAIRED' | 'ONLY_LEFT' | 'ONLY_RIGHT';

/**
 * Final comparison status of a file pair in the folder report.
 */
export type PairCompareStatus = 'MATCH' | 'DIFF' | 'ONLY_LEFT' | 'ONLY_RIGHT';

/**
 * Single parsed log file loaded from a selected folder.
 */
export interface FolderFileEntry {
  /** Base filename (e.g. `20261127_184025_Honda_2HGFE2F52NH564264_2022_Honda_Civic.txt`) */
  fileName: string;
  /** Relative path within the selected folder */
  relativePath: string;
  /** Raw UTF-8 text contents */
  content: string;
  /** Normalized matching key with leading timestamp and extension stripped */
  matchKey: string;
  /** Extracted 17-character VIN if detected */
  vin: string | null;
  /** Clean vehicle / simulation name for display */
  vehicleName: string | null;
}

/**
 * Files paired by `matchKey` across Folder A and Folder B.
 */
export interface MatchedFilePair {
  matchKey: string;
  matchGroup: FileMatchGroup;
  vin: string | null;
  vehicleName: string | null;
  left: FolderFileEntry | null;
  right: FolderFileEntry | null;
}

export type FullLogLineStatus = 'SAME' | 'MODIFIED' | 'ONLY_A' | 'ONLY_B';

export interface InlineDiffSegment {
  text: string;
  changed: boolean;
}

export interface FullLogDiffRow {
  index: number;
  lineNumberA: number | null;
  lineNumberB: number | null;
  rawTextA: string | null;
  rawTextB: string | null;
  status: FullLogLineStatus;
  segmentsA: InlineDiffSegment[] | null;
  segmentsB: InlineDiffSegment[] | null;
}

export interface FullLogDiffStats {
  totalLinesA: number;
  totalLinesB: number;
  sameCount: number;
  modifiedCount: number;
  onlyACount: number;
  onlyBCount: number;
  diffCount: number;
}

export interface FullLogDiffResult {
  rows: FullLogDiffRow[];
  stats: FullLogDiffStats;
}

/**
 * Single row item inside the aggregated `FolderReport`.
 */
export interface FolderCompareItem {
  id: string;
  matchKey: string;
  vehicleName: string;
  vin: string | null;
  leftFile: FolderFileEntry | null;
  rightFile: FolderFileEntry | null;
  status: PairCompareStatus;
  summaryText: string;
  diffHighlights: string[];
  diffResult: FullLogDiffResult;
}

/**
 * Aggregated batch comparison report across Folder A and Folder B.
 */
export interface FolderReport {
  folderNameA: string;
  folderNameB: string;
  ignoreTimestamp: boolean;
  totalPairs: number;
  matchedCount: number;
  diffCount: number;
  onlyLeftCount: number;
  onlyRightCount: number;
  items: FolderCompareItem[];
}
