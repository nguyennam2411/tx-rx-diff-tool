/**
 * A single TX -> RX(s) transaction parsed sequentially from a raw log.
 */
export interface RawTransaction {
  /** 0-based sequential index of this transaction in the log */
  index: number;
  /** 1-based line number in the source log where the TX line appeared */
  lineNumber: number;
  /** Normalized lowercase hex string of the transmitted (TX) frame */
  tx: string;
  /** Array of normalized lowercase hex RX response chunks received for this TX */
  rxChunks: string[];
  /** Concatenated normalized hex string of all RX chunks */
  rxFull: string;
}

/**
 * A distinct RX response variant observed for a grouped TX, along with its
 * occurrence count and original source line numbers.
 */
export interface RxVariant {
  /** Concatenated normalized lowercase RX hex string (empty string on timeout) */
  rxFull: string;
  /** Individual BLE RX chunks belonging to this variant */
  rxChunks: string[];
  /** Number of times this exact RX variant was returned for the TX */
  count: number;
  /** 1-based source line numbers where this RX variant occurred */
  lineNumbers: number[];
}

/**
 * Transactions grouped by identical TX frame within a single log.
 */
export interface GroupedTx {
  /** Normalized lowercase TX hex string */
  tx: string;
  /** Total number of times this TX appeared in the log */
  count: number;
  /** Distinct RX response variants observed for this TX */
  variants: RxVariant[];
  /** 1-based source line numbers where this TX occurred */
  lineNumbers: number[];
}

/**
 * Conditional comparison status for a merged TX row.
 */
export type CompareStatus =
  | 'MATCH'
  | 'DIFF'
  | 'MULTI_VARIANT'
  | 'ONLY_LEFT'
  | 'ONLY_RIGHT';

/**
 * Positional comparison outcome for a single byte index between two single-variant RXs.
 */
export type ByteCompareStatus = 'match' | 'diff' | 'only_left' | 'only_right';

/**
 * A single byte position entry produced by index-by-index RX comparison.
 */
export interface ByteDiffPart {
  /** 0-based byte index within the compared RX byte arrays */
  index: number;
  /** 2-character hex byte at `index` on Tool A, or null if Tool A is shorter */
  leftByte: string | null;
  /** 2-character hex byte at `index` on Tool B, or null if Tool B is shorter */
  rightByte: string | null;
  /** Positional comparison outcome at this byte index */
  status: ByteCompareStatus;
}

/**
 * A single merged TX row displayed in the table.
 * When both sides have exactly 1 RX variant, `byteDiff` contains byte-by-byte diff results;
 * otherwise `byteDiff` is null and all RX variants are listed without diff highlighting.
 */
export interface MergedTxRow {
  /** Unique identifier for rendering and keying */
  id: string;
  /** Normalized lowercase TX hex string */
  tx: string;
  /** Grouped TX details from Tool A, or null if absent */
  left: GroupedTx | null;
  /** Grouped TX details from Tool B, or null if absent */
  right: GroupedTx | null;
  /** Conditional comparison status */
  status: CompareStatus;
  /** Positional byte diff when both sides have 1 variant (`MATCH` / `DIFF`), else null */
  byteDiff: ByteDiffPart[] | null;
  /** True if either side's RX contains empty/no-data packets */
  hasEmptyRx: boolean;
  /** True if all present RX responses on both sides are empty or no-data (`ea1f0600170200000000`) */
  isNoData: boolean;
}

/**
 * Aggregated counts across all merged TX rows and parsed transactions.
 */
export interface LogStats {
  total: number;
  match: number;
  diff: number;
  multiVariant: number;
  onlyLeft: number;
  onlyRight: number;
  noData: number;
  leftTxCount: number;
  rightTxCount: number;
  leftUniqueTxCount: number;
  rightUniqueTxCount: number;
}

/**
 * UI filter controls applied to the merged TX table.
 */
export interface FilterState {
  /** Filter by comparison status, or `'ALL'` to include every row */
  status: CompareStatus | 'ALL';
  /** Hide rows where all RX responses are empty / no-data frames */
  hideEmptyRx: boolean;
}
