import type { MergedTxRow } from './log';

/**
 * Supported log formats automatically detected during folder batch analysis.
 */
export type LogKind = 'AUTOTEST' | 'TX_RX' | 'GENERAL';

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

export interface SysLv1Summary {
  passed: number | null;
  onlyInLog: number | null;
  onlyInApp: number | null;
  jsonSystems: string[];
  appSystems: string[];
}

export interface OemSystemEntry {
  name: string;
  status: string;
  rawLine: string;
}

export interface WorkshopToolStatus {
  routines: string | null;
  resets: string | null;
  relearns: string | null;
  calibrations: string | null;
}

export interface AutoTestParsed {
  appFwVersion: string | null;
  durationText: string | null;
  durationSeconds: number | null;
  sysLv1: SysLv1Summary;
  oemSystems: OemSystemEntry[];
  workshopTools: WorkshopToolStatus;
  errors: string[];
  warnings: string[];
  completed: boolean;
}

export interface AutoTestAnalysisDetail {
  kind: 'AUTOTEST';
  left: AutoTestParsed | null;
  right: AutoTestParsed | null;
  diffHighlights: string[];
}

export interface TxRxStatsSummary {
  total: number;
  match: number;
  diff: number;
  multiVariant: number;
  onlyLeft: number;
  onlyRight: number;
}

export interface TxRxAnalysisDetail {
  kind: 'TX_RX';
  rows: MergedTxRow[];
  stats: TxRxStatsSummary;
  diffHighlights: string[];
}

export interface GeneralLineDiff {
  lineNumberA: number | null;
  lineNumberB: number | null;
  textA: string | null;
  textB: string | null;
  status: 'SAME' | 'DIFF' | 'ONLY_A' | 'ONLY_B';
}

export interface GeneralAnalysisDetail {
  kind: 'GENERAL';
  totalLinesA: number;
  totalLinesB: number;
  changedLinesCount: number;
  lineDiffs: GeneralLineDiff[];
  diffHighlights: string[];
}

export type LogAnalysisDetail =
  | AutoTestAnalysisDetail
  | TxRxAnalysisDetail
  | GeneralAnalysisDetail;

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
  logKind: LogKind;
  summaryText: string;
  diffHighlights: string[];
  detail: LogAnalysisDetail;
}

/**
 * Aggregated batch comparison report across Folder A and Folder B.
 */
export interface FolderReport {
  folderNameA: string;
  folderNameB: string;
  totalPairs: number;
  matchedCount: number;
  diffCount: number;
  onlyLeftCount: number;
  onlyRightCount: number;
  items: FolderCompareItem[];
}
