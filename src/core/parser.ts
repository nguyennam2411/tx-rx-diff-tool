import type { RawTransaction } from '../types/log';
import { normalizeHex } from '../utils/hex';

/**
 * Matches `[InnovaSDK] TX: <hex>` or `[InnovaSDK] RX: <hex>` log lines.
 */
// const INNOVA_LOG_REGEX = /\[InnovaSDK\]\s+(TX|RX):\s*([0-9a-fA-F]+)/i;
const INNOVA_LOG_REGEX = /\b(TX|RX)\s*:\s*([0-9a-fA-F]{2,})\b/i;

/**
 * Parse a raw multi-line communication log into sequential TX -> RX transactions.
 *
 * Consecutive `RX` lines immediately following a `TX` line are merged into
 * `rxChunks` and concatenated into `rxFull`. A `TX` with no subsequent `RX`
 * (e.g. timeout) results in `rxChunks = []` and `rxFull = ''`.
 * Any leading `RX` lines before the first `TX` are ignored.
 */
export function parseLog(rawLog: string): RawTransaction[] {
  if (!rawLog) {
    return [];
  }

  const lines = rawLog.split(/\r?\n/);
  const transactions: RawTransaction[] = [];
  let current: RawTransaction | null = null;

  for (let i = 0; i < lines.length; i++) {
    const match = INNOVA_LOG_REGEX.exec(lines[i]);
    if (!match) {
      continue;
    }

    const direction = match[1].toUpperCase();
    const payload = normalizeHex(match[2]);

    if (direction === 'TX') {
      if (current !== null) {
        current.rxFull = current.rxChunks.join('');
        transactions.push(current);
      }

      current = {
        index: transactions.length,
        lineNumber: i + 1,
        tx: payload,
        rxChunks: [],
        rxFull: '',
      };
    } else if (current !== null) {
      current.rxChunks.push(payload);
    }
  }

  if (current !== null) {
    current.rxFull = current.rxChunks.join('');
    transactions.push(current);
  }

  return transactions;
}
