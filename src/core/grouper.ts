import type { GroupedTx, RawTransaction, RxVariant } from '../types/log';

/**
 * Paired TX entry produced by a Full Outer Join across Left and Right grouped logs.
 */
export interface MergedTxEntry {
  tx: string;
  left: GroupedTx | null;
  right: GroupedTx | null;
}

/**
 * Group transactions by identical normalized `tx` within a single log.
 *
 * Preserves first-appearance order of `tx` keys via `Map` insertion order,
 * counts total occurrences, records original 1-based line numbers, and aggregates
 * distinct `rxFull` variants with their individual `count`, `rxChunks`, and `lineNumbers`.
 */
export function groupTransactions(
  transactions: RawTransaction[],
): Map<string, GroupedTx> {
  const grouped = new Map<string, GroupedTx>();
  const variantMapsByTx = new Map<string, Map<string, RxVariant>>();

  for (const item of transactions) {
    let group = grouped.get(item.tx);
    let variantMap = variantMapsByTx.get(item.tx);

    if (!group || !variantMap) {
      group = {
        tx: item.tx,
        count: 0,
        variants: [],
        lineNumbers: [],
      };
      variantMap = new Map<string, RxVariant>();
      grouped.set(item.tx, group);
      variantMapsByTx.set(item.tx, variantMap);
    }

    group.count += 1;
    group.lineNumbers.push(item.lineNumber);

    let variant = variantMap.get(item.rxFull);
    if (!variant) {
      variant = {
        rxFull: item.rxFull,
        rxChunks: [...item.rxChunks],
        count: 0,
        lineNumbers: [],
      };
      variantMap.set(item.rxFull, variant);
      group.variants.push(variant);
    }

    variant.count += 1;
    variant.lineNumbers.push(item.lineNumber);
  }

  for (const group of grouped.values()) {
    if (group.variants.length > 1) {
      group.variants.sort((a, b) => b.count - a.count);
    }
  }

  return grouped;
}

/**
 * Perform a Full Outer Join on `tx` keys between Left and Right grouped logs.
 *
 * Preserves the natural appearance order of `TX` commands: iterates through
 * Left keys in order while interleaving Right-only keys at their relative
 * position before each matching shared anchor, then appends remaining Right-only keys.
 */
export function mergeGroupedLogs(
  leftMap: Map<string, GroupedTx>,
  rightMap: Map<string, GroupedTx>,
): MergedTxEntry[] {
  const rightKeys = Array.from(rightMap.keys());
  const rightIndexMap = new Map<string, number>();
  for (let i = 0; i < rightKeys.length; i++) {
    rightIndexMap.set(rightKeys[i], i);
  }

  const merged: MergedTxEntry[] = [];
  const emitted = new Set<string>();
  let rightCursor = 0;

  const flushRightOnlyUpTo = (endIndexExclusive: number) => {
    while (rightCursor < endIndexExclusive) {
      const rKey = rightKeys[rightCursor];
      rightCursor += 1;

      if (!emitted.has(rKey) && !leftMap.has(rKey)) {
        emitted.add(rKey);
        merged.push({
          tx: rKey,
          left: null,
          right: rightMap.get(rKey) ?? null,
        });
      }
    }
  };

  for (const [tx, leftGroup] of leftMap.entries()) {
    const rightIdx = rightIndexMap.get(tx);
    if (rightIdx !== undefined && rightIdx >= rightCursor) {
      flushRightOnlyUpTo(rightIdx);
      rightCursor = rightIdx + 1;
    }

    if (!emitted.has(tx)) {
      emitted.add(tx);
      merged.push({
        tx,
        left: leftGroup,
        right: rightMap.get(tx) ?? null,
      });
    }
  }

  flushRightOnlyUpTo(rightKeys.length);

  return merged;
}
