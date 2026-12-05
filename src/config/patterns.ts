/**
 * Centralized business & log-format regex patterns for easy maintenance.
 * Note: Patterns here intentionally omit the global `g` flag so `.exec()` / `.test()`
 * remain stateless across calls.
 */
export const PATTERNS = {
  txRx: {
    /** Matches `TX: <hex>` or `RX: <hex>` lines in InnovaSDK communication logs */
    logLineRegex: /\b(TX|RX)\s*:\s*([0-9a-fA-F]{2,})\b/i,
    /** Known empty PassThru RX polling / no-data frame signature (lowercase normalized) */
    emptyRxPacket: 'ea1f0600170200000000',
    /** HTML `<input accept>` attribute matching supported single log files */
    inputAccept: '.log,.txt,text/plain',
  },

  fileMatcher: {
    /** Supported log file extensions when scanning folders */
    supportedLogExtRegex: /\.(txt|log)$/i,
    /** Leading `YYYYMMDD_HHMMSS_` run timestamp stripped when pairing files across folders */
    leadingDatetimeRegex: /^\d{8}_\d{6}_/,
    /** Simulation JSON filename indicator inside AutoTest logs */
    preparingAppRegex: /Preparing app for\s+([^\r\n]+?)\.json/i,
    /** Standard 17-character VIN (excluding I, O, Q) */
    vinRegex:
      /(?:^|[^A-Za-z0-9])((?=[A-HJ-NPR-Z0-9]{17}(?:$|[^A-Za-z0-9]))(?=.*[A-HJ-NPR-Z])[A-HJ-NPR-Z0-9]{17})/,
  },

  timestamps: {
    /** Full date-time prefix (`YYYY-MM-DD HH:mm:ss(.SSS)` or `[...]`) */
    fullDatetimePrefixRegex:
      /^\[?\d{4}-\d{2}-\d{2}[T\s]+\d{2}:\d{2}:\d{2}(?:[.,]\d+)?\]?(?:\s*-\s*|\s+)?/,
    /** Bracketed time-only prefix (`[HH:mm:ss(.SSS)]`) */
    timeOnlyPrefixRegex: /^\[\d{2}:\d{2}:\d{2}(?:[.,]\d+)?\](?:\s*-\s*|\s+)?/,
  },
} as const;
