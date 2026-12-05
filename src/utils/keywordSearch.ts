import type { InlineDiffSegment } from '../types/folder';

export interface KeywordMatchTarget {
  visibleIdx: number;
  rowId: string | number;
}

export interface KeywordSearchResult {
  targets: KeywordMatchTarget[];
  totalMatched: number;
  leftMatched: number;
  rightMatched: number;
}

export interface HighlightedSegment {
  text: string;
  changed: boolean;
  isKeyword: boolean;
}

/**
 * Find all case-insensitive `[start, end)` substring ranges of `trimmedKeyword` inside `text`.
 */
export function findTextKeywordRanges(
  text: string,
  trimmedKeyword: string,
): Array<[number, number]> {
  const lowerQuery = trimmedKeyword.toLowerCase();
  if (!lowerQuery || !text) {
    return [];
  }

  const lowerText = text.toLowerCase();
  const ranges: Array<[number, number]> = [];
  let searchFrom = 0;

  while (searchFrom < lowerText.length) {
    const foundAt = lowerText.indexOf(lowerQuery, searchFrom);
    if (foundAt === -1) {
      break;
    }
    ranges.push([foundAt, foundAt + lowerQuery.length]);
    searchFrom = foundAt + lowerQuery.length;
  }

  return ranges;
}

/**
 * Find keyword ranges inside formatted hex text (e.g. `"ae 03 02"`),
 * supporting both spaced queries (`"ae 03"`) and compact hex queries (`"ae03"`).
 */
export function findHexKeywordRanges(
  formattedHex: string,
  trimmedKeyword: string,
): Array<[number, number]> {
  if (!formattedHex || !trimmedKeyword) {
    return [];
  }

  const directRanges = findTextKeywordRanges(formattedHex, trimmedKeyword);
  if (directRanges.length > 0) {
    return directRanges;
  }

  const compactQuery = trimmedKeyword.replace(/\s+/g, '').toLowerCase();
  if (!compactQuery) {
    return [];
  }

  const compactChars: string[] = [];
  const origPositions: number[] = [];
  for (let i = 0; i < formattedHex.length; i++) {
    const ch = formattedHex[i];
    if (!/\s/.test(ch)) {
      compactChars.push(ch.toLowerCase());
      origPositions.push(i);
    }
  }

  const compactText = compactChars.join('');
  const ranges: Array<[number, number]> = [];
  let searchFrom = 0;

  while (searchFrom < compactText.length) {
    const foundAt = compactText.indexOf(compactQuery, searchFrom);
    if (foundAt === -1) {
      break;
    }
    const startOrig = origPositions[foundAt];
    const endOrig = origPositions[foundAt + compactQuery.length - 1] + 1;
    ranges.push([startOrig, endOrig]);
    searchFrom = foundAt + compactQuery.length;
  }

  return ranges;
}

/**
 * Check whether an unspaced hex payload matches `trimmedKeyword`
 * (accepts either spaced `"ea 3c"` or unspaced `"ea3c"` queries).
 */
export function matchesHexKeyword(rawHex: string, trimmedKeyword: string): boolean {
  if (!rawHex || !trimmedKeyword) {
    return false;
  }
  const compactQuery = trimmedKeyword.replace(/\s+/g, '').toLowerCase();
  if (!compactQuery) {
    return false;
  }
  return rawHex.toLowerCase().includes(compactQuery);
}

/**
 * Locate all items matching `keyword` across generic rows (used by both Folder Full-Log and TX/RX Diff).
 */
export function findKeywordMatches<T>(
  items: T[],
  keyword: string,
  inspectItem: (
    item: T,
    trimmedKeyword: string,
  ) => { id: string | number; hasLeft: boolean; hasRight: boolean },
): KeywordSearchResult {
  const trimmed = keyword.trim();
  if (!trimmed) {
    return {
      targets: [],
      totalMatched: 0,
      leftMatched: 0,
      rightMatched: 0,
    };
  }

  const targets: KeywordMatchTarget[] = [];
  let leftMatched = 0;
  let rightMatched = 0;

  for (let i = 0; i < items.length; i++) {
    const { id, hasLeft, hasRight } = inspectItem(items[i], trimmed);
    if (hasLeft) {
      leftMatched += 1;
    }
    if (hasRight) {
      rightMatched += 1;
    }
    if (hasLeft || hasRight) {
      targets.push({ visibleIdx: i, rowId: id });
    }
  }

  return {
    targets,
    totalMatched: targets.length,
    leftMatched,
    rightMatched,
  };
}

/**
 * Overlay `[start, end)` highlight ranges onto plain text or existing inline diff segments.
 */
export function applyKeywordRangesToSegments(
  rawText: string | null,
  segments: InlineDiffSegment[] | null,
  matchRanges: Array<[number, number]>,
): HighlightedSegment[] {
  if (rawText === null) {
    return [];
  }

  const baseSegments: InlineDiffSegment[] =
    segments && segments.length > 0
      ? segments
      : [{ text: rawText === '' ? ' ' : rawText, changed: false }];

  if (matchRanges.length === 0 || rawText === '') {
    return baseSegments.map((seg) => ({
      text: seg.text,
      changed: seg.changed,
      isKeyword: false,
    }));
  }

  const result: HighlightedSegment[] = [];
  let segStart = 0;
  let matchPtr = 0;

  for (const seg of baseSegments) {
    const segEnd = segStart + seg.text.length;

    while (matchPtr < matchRanges.length && matchRanges[matchPtr][1] <= segStart) {
      matchPtr++;
    }

    let cursor = segStart;
    let scanPtr = matchPtr;

    while (scanPtr < matchRanges.length && matchRanges[scanPtr][0] < segEnd) {
      const [mStart, mEnd] = matchRanges[scanPtr];
      const overlapStart = Math.max(cursor, mStart);
      const overlapEnd = Math.min(segEnd, mEnd);

      if (overlapStart > cursor) {
        result.push({
          text: seg.text.slice(cursor - segStart, overlapStart - segStart),
          changed: seg.changed,
          isKeyword: false,
        });
      }

      if (overlapEnd > overlapStart) {
        result.push({
          text: seg.text.slice(overlapStart - segStart, overlapEnd - segStart),
          changed: seg.changed,
          isKeyword: true,
        });
      }

      cursor = overlapEnd;
      if (mEnd <= segEnd) {
        scanPtr++;
      } else {
        break;
      }
    }

    if (cursor < segEnd) {
      result.push({
        text: seg.text.slice(cursor - segStart),
        changed: seg.changed,
        isKeyword: false,
      });
    }

    segStart = segEnd;
  }

  return result;
}
