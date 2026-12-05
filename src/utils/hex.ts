import { PATTERNS } from '../config/patterns';

/**
 * Known empty PassThru RX polling/no-data frame signature (lowercase normalized).
 */
export const EMPTY_RX_PACKET = PATTERNS.txRx.emptyRxPacket;

const EMPTY_RX_PACKET_REGEX = new RegExp(`^(${EMPTY_RX_PACKET})+$`);

/**
 * Normalize a hex string by removing all whitespace and converting to lowercase.
 */
export function normalizeHex(raw: string): string {
  return raw.trim().replace(/\s+/g, '').toLowerCase();
}

/**
 * Split a hex string into an array of 2-character byte strings (e.g. `"ae5c"` -> `["ae", "5c"]`).
 * Returns an empty array for empty or whitespace-only inputs.
 */
export function splitHexBytes(hex: string): string[] {
  const normalized = normalizeHex(hex);
  if (!normalized) {
    return [];
  }
  return normalized.match(/.{1,2}/g) ?? [];
}

/**
 * Format a hex string as space-separated (or custom-separated) 2-char byte tokens.
 */
export function formatHexBytes(hex: string, separator = ' '): string {
  return splitHexBytes(hex).join(separator);
}

/**
 * Check whether an RX hex payload represents an empty / no-data PassThru packet
 * (such as `ea1f0600170200000000`, repeated empty polling frames, or an empty string).
 */
export function isEmptyRxPacket(hex: string): boolean {
  const normalized = normalizeHex(hex);
  if (!normalized) {
    return true;
  }
  return EMPTY_RX_PACKET_REGEX.test(normalized);
}

/**
 * Check whether every RX chunk in a list is an empty packet (or the list itself is empty).
 */
export function areAllRxChunksEmpty(chunks: string[]): boolean {
  if (chunks.length === 0) {
    return true;
  }
  return chunks.every((chunk) => isEmptyRxPacket(chunk));
}
