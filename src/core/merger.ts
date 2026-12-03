import type {
  ByteDiffPart,
  CompareStatus,
  GroupedTx,
  MergedTxRow,
} from '../types/log';
import { isEmptyRxPacket, normalizeHex, splitHexBytes } from '../utils/hex';
import type { MergedTxEntry } from './grouper';

/**
 * Compare two byte arrays directly by index (`0..maxLength - 1`).
 */
export function diffBytesByPosition(
  bytesA: string[],
  bytesB: string[],
): ByteDiffPart[] {
  const maxLength = Math.max(bytesA.length, bytesB.length);
  const parts: ByteDiffPart[] = [];

  for (let i = 0; i < maxLength; i++) {
    const hasA = i < bytesA.length;
    const hasB = i < bytesB.length;

    if (hasA && hasB) {
      parts.push({
        index: i,
        leftByte: bytesA[i],
        rightByte: bytesB[i],
        status: bytesA[i] === bytesB[i] ? 'match' : 'diff',
      });
    } else if (hasA) {
      parts.push({
        index: i,
        leftByte: bytesA[i],
        rightByte: null,
        status: 'only_left',
      });
    } else {
      parts.push({
        index: i,
        leftByte: null,
        rightByte: bytesB[i],
        status: 'only_right',
      });
    }
  }

  return parts;
}

/**
 * Check whether an entire GroupedTx only produced empty / no-data RX packets.
 */
function isGroupNoData(group: GroupedTx): boolean {
  if (group.variants.length === 0) {
    return true;
  }
  return group.variants.every((variant) => isEmptyRxPacket(variant.rxFull));
}

/**
 * Check whether a GroupedTx contains at least one empty / no-data RX packet.
 */
function hasGroupEmptyRx(group: GroupedTx): boolean {
  if (group.variants.length === 0) {
    return true;
  }
  return group.variants.some((variant) => isEmptyRxPacket(variant.rxFull));
}

/**
 * Build merged rows using Conditional Compare:
 * - Only runs byte-by-byte comparison when both Tool A and Tool B have exactly 1 RX variant.
 * - Marks `MULTI_VARIANT` (no byte diff) if both sides have the TX and either side has 2+ RX variants.
 * - Marks `ONLY_LEFT` / `ONLY_RIGHT` (no byte diff) when only one side sent the TX.
 */
export function buildMergedRows(mergedEntries: MergedTxEntry[]): MergedTxRow[] {
  return mergedEntries.map((entry) => {
    const { tx, left, right } = entry;

    let status: CompareStatus;
    let byteDiff: ByteDiffPart[] | null = null;

    if (left && right) {
      if (left.variants.length === 1 && right.variants.length === 1) {
        const leftHex = normalizeHex(left.variants[0].rxFull);
        const rightHex = normalizeHex(right.variants[0].rxFull);
        const bytesA = splitHexBytes(leftHex);
        const bytesB = splitHexBytes(rightHex);

        status = leftHex === rightHex ? 'MATCH' : 'DIFF';
        byteDiff = diffBytesByPosition(bytesA, bytesB);
      } else {
        status = 'MULTI_VARIANT';
      }
    } else if (left) {
      status = 'ONLY_LEFT';
    } else {
      status = 'ONLY_RIGHT';
    }

    const leftEmpty = left ? hasGroupEmptyRx(left) : false;
    const rightEmpty = right ? hasGroupEmptyRx(right) : false;
    const hasEmptyRx = leftEmpty || rightEmpty;

    const leftNoData = left ? isGroupNoData(left) : true;
    const rightNoData = right ? isGroupNoData(right) : true;
    const isNoData = leftNoData && rightNoData;

    return {
      id: tx,
      tx,
      left,
      right,
      status,
      byteDiff,
      hasEmptyRx,
      isNoData,
    };
  });
}
