import { diffArrays, diffWordsWithSpace } from 'diff';
import { LABELS } from '../../../config/labels';
import { PATTERNS } from '../../../config/patterns';
import { formatLabel } from '../../../utils/format';
import type {
  FullLogDiffResult,
  FullLogDiffRow,
  FullLogDiffStats,
  InlineDiffSegment,
  PairCompareStatus,
} from '../../../types/folder';

const MAX_HUNK_ALIGN_CELLS = 400;
const MIN_MODIFIED_SIMILARITY = 0.18;

/**
 * Split full log text preserving 100% of lines without filtering any records.
 */
export function splitRawLogLines(content: string): string[] {
  return content.length === 0 ? [] : content.split(/\r?\n/);
}

/**
 * Split optional leading timestamp prefix (`YYYY-MM-DD HH:mm:ss(.SSS)` or `[HH:mm:ss(.SSS)]`)
 * from the rest of the line so comparison can ignore runtime timestamps while keeping original display.
 */
export function splitLeadingTimestamp(line: string): {
  prefix: string;
  body: string;
} {
  const fullMatch = PATTERNS.timestamps.fullDatetimePrefixRegex.exec(line);
  if (fullMatch) {
    return {
      prefix: fullMatch[0],
      body: line.slice(fullMatch[0].length),
    };
  }

  const timeMatch = PATTERNS.timestamps.timeOnlyPrefixRegex.exec(line);
  if (timeMatch) {
    return {
      prefix: timeMatch[0],
      body: line.slice(timeMatch[0].length),
    };
  }

  return { prefix: '', body: line };
}

function mergeSegments(segments: InlineDiffSegment[]): InlineDiffSegment[] {
  const merged: InlineDiffSegment[] = [];
  for (const seg of segments) {
    if (!seg.text) {
      continue;
    }
    const last = merged[merged.length - 1];
    if (last && last.changed === seg.changed) {
      last.text += seg.text;
    } else {
      merged.push({ text: seg.text, changed: seg.changed });
    }
  }
  return merged;
}

function buildModifiedLineSegments(
  rawLineA: string,
  rawLineB: string,
  ignoreTimestamp: boolean,
): {
  segmentsA: InlineDiffSegment[];
  segmentsB: InlineDiffSegment[];
} {
  const splitA = ignoreTimestamp
    ? splitLeadingTimestamp(rawLineA)
    : { prefix: '', body: rawLineA };
  const splitB = ignoreTimestamp
    ? splitLeadingTimestamp(rawLineB)
    : { prefix: '', body: rawLineB };

  const wordChanges = diffWordsWithSpace(splitA.body, splitB.body);
  const rawSegsA: InlineDiffSegment[] = splitA.prefix
    ? [{ text: splitA.prefix, changed: false }]
    : [];
  const rawSegsB: InlineDiffSegment[] = splitB.prefix
    ? [{ text: splitB.prefix, changed: false }]
    : [];

  for (const part of wordChanges) {
    if (!part.added) {
      rawSegsA.push({ text: part.value, changed: Boolean(part.removed) });
    }
    if (!part.removed) {
      rawSegsB.push({ text: part.value, changed: Boolean(part.added) });
    }
  }

  return {
    segmentsA: mergeSegments(rawSegsA),
    segmentsB: mergeSegments(rawSegsB),
  };
}

function lineTokenSimilarity(a: string, b: string): number {
  const wordsA = a.trim().split(/\s+/).filter(Boolean);
  const wordsB = b.trim().split(/\s+/).filter(Boolean);
  if (wordsA.length === 0 || wordsB.length === 0) {
    return 0;
  }
  const setA = new Set(wordsA);
  let overlap = 0;
  for (const word of new Set(wordsB)) {
    if (setA.has(word)) {
      overlap++;
    }
  }
  return (2 * overlap) / (wordsA.length + wordsB.length);
}

/**
 * Compute optimal monotone pairing between deleted and inserted lines in a multi-line hunk
 * so modified lines pair together cleanly while unrelated extra lines stay `ONLY_A` / `ONLY_B`.
 */
function alignHunkPairs(
  delIndices: number[],
  insIndices: number[],
  keysA: string[],
  keysB: string[],
): Array<[number, number]> {
  const n = delIndices.length;
  const m = insIndices.length;

  if (n === 1 && m === 1) {
    return [[delIndices[0], insIndices[0]]];
  }

  if (n * m > MAX_HUNK_ALIGN_CELLS) {
    const count = Math.min(n, m);
    const pairs: Array<[number, number]> = [];
    for (let i = 0; i < count; i++) {
      pairs.push([delIndices[i], insIndices[i]]);
    }
    return pairs;
  }

  const dp = new Float64Array((n + 1) * (m + 1));
  const sim = new Float64Array(n * m);
  const stride = m + 1;

  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      const score = lineTokenSimilarity(
        keysA[delIndices[i]],
        keysB[insIndices[j]],
      );
      sim[i * m + j] = score;

      let best = Math.max(dp[(i + 1) * stride + j], dp[i * stride + (j + 1)]);
      if (score >= MIN_MODIFIED_SIMILARITY) {
        const matchScore = score + 0.01 + dp[(i + 1) * stride + (j + 1)];
        if (matchScore > best) {
          best = matchScore;
        }
      }
      dp[i * stride + j] = best;
    }
  }

  const pairs: Array<[number, number]> = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    const score = sim[i * m + j];
    if (
      score >= MIN_MODIFIED_SIMILARITY &&
      Math.abs(dp[i * stride + j] - (score + 0.01 + dp[(i + 1) * stride + (j + 1)])) < 1e-9
    ) {
      pairs.push([delIndices[i], insIndices[j]]);
      i++;
      j++;
    } else if (dp[(i + 1) * stride + j] >= dp[i * stride + (j + 1)]) {
      i++;
    } else {
      j++;
    }
  }

  return pairs;
}

function createSingleSideResult(
  lines: string[],
  side: 'left' | 'right',
): {
  status: PairCompareStatus;
  summaryText: string;
  diffHighlights: string[];
  diffResult: FullLogDiffResult;
} {
  const isLeft = side === 'left';
  const rows: FullLogDiffRow[] = lines.map((line, idx) => ({
    index: idx,
    lineNumberA: isLeft ? idx + 1 : null,
    lineNumberB: isLeft ? null : idx + 1,
    rawTextA: isLeft ? line : null,
    rawTextB: isLeft ? null : line,
    status: isLeft ? 'ONLY_A' : 'ONLY_B',
    segmentsA: null,
    segmentsB: null,
  }));

  return {
    status: isLeft ? 'ONLY_LEFT' : 'ONLY_RIGHT',
    summaryText: formatLabel(LABELS.fullLogDiff.onlySideSummaryTemplate, {
      side: isLeft ? LABELS.sides.folderA : LABELS.sides.folderB,
      count: lines.length.toLocaleString(),
    }),
    diffHighlights: [],
    diffResult: {
      rows,
      stats: {
        totalLinesA: isLeft ? lines.length : 0,
        totalLinesB: isLeft ? 0 : lines.length,
        sameCount: 0,
        modifiedCount: 0,
        onlyACount: isLeft ? lines.length : 0,
        onlyBCount: isLeft ? 0 : lines.length,
        diffCount: lines.length,
      },
    },
  };
}

/**
 * Perform full-log aligned line-by-line & inline word diff on two log files,
 * keeping 100% of original lines while optionally ignoring leading timestamps.
 */
export function compareFullLogs(
  contentA: string | null,
  contentB: string | null,
  ignoreTimestamp: boolean,
): {
  status: PairCompareStatus;
  summaryText: string;
  diffHighlights: string[];
  diffResult: FullLogDiffResult;
} {
  const rawA = contentA !== null ? splitRawLogLines(contentA) : [];
  const rawB = contentB !== null ? splitRawLogLines(contentB) : [];

  if (contentA !== null && contentB === null) {
    return createSingleSideResult(rawA, 'left');
  }
  if (contentA === null && contentB !== null) {
    return createSingleSideResult(rawB, 'right');
  }

  const keysA = ignoreTimestamp
    ? rawA.map((line) => splitLeadingTimestamp(line).body)
    : rawA;
  const keysB = ignoreTimestamp
    ? rawB.map((line) => splitLeadingTimestamp(line).body)
    : rawB;

  const lineChanges = diffArrays(keysA, keysB);
  const rows: FullLogDiffRow[] = [];

  let sameCount = 0;
  let modifiedCount = 0;
  let onlyACount = 0;
  let onlyBCount = 0;

  let cursorA = 0;
  let cursorB = 0;
  let pendingDeletes: number[] = [];
  let pendingInserts: number[] = [];

  const pushOnlyA = (idxA: number) => {
    onlyACount++;
    rows.push({
      index: rows.length,
      lineNumberA: idxA + 1,
      lineNumberB: null,
      rawTextA: rawA[idxA],
      rawTextB: null,
      status: 'ONLY_A',
      segmentsA: null,
      segmentsB: null,
    });
  };

  const pushOnlyB = (idxB: number) => {
    onlyBCount++;
    rows.push({
      index: rows.length,
      lineNumberA: null,
      lineNumberB: idxB + 1,
      rawTextA: null,
      rawTextB: rawB[idxB],
      status: 'ONLY_B',
      segmentsA: null,
      segmentsB: null,
    });
  };

  const pushModified = (idxA: number, idxB: number) => {
    const lineA = rawA[idxA];
    const lineB = rawB[idxB];
    const { segmentsA, segmentsB } = buildModifiedLineSegments(
      lineA,
      lineB,
      ignoreTimestamp,
    );

    modifiedCount++;
    rows.push({
      index: rows.length,
      lineNumberA: idxA + 1,
      lineNumberB: idxB + 1,
      rawTextA: lineA,
      rawTextB: lineB,
      status: 'MODIFIED',
      segmentsA,
      segmentsB,
    });
  };

  const flushPendingHunk = () => {
    if (pendingDeletes.length === 0 && pendingInserts.length === 0) {
      return;
    }

    if (pendingDeletes.length > 0 && pendingInserts.length === 0) {
      pendingDeletes.forEach(pushOnlyA);
      pendingDeletes = [];
      return;
    }

    if (pendingInserts.length > 0 && pendingDeletes.length === 0) {
      pendingInserts.forEach(pushOnlyB);
      pendingInserts = [];
      return;
    }

    const pairs = alignHunkPairs(pendingDeletes, pendingInserts, keysA, keysB);
    let delPtr = 0;
    let insPtr = 0;

    for (const [matchA, matchB] of pairs) {
      while (delPtr < pendingDeletes.length && pendingDeletes[delPtr] < matchA) {
        pushOnlyA(pendingDeletes[delPtr++]);
      }
      while (insPtr < pendingInserts.length && pendingInserts[insPtr] < matchB) {
        pushOnlyB(pendingInserts[insPtr++]);
      }
      pushModified(matchA, matchB);
      delPtr++;
      insPtr++;
    }

    while (delPtr < pendingDeletes.length) {
      pushOnlyA(pendingDeletes[delPtr++]);
    }
    while (insPtr < pendingInserts.length) {
      pushOnlyB(pendingInserts[insPtr++]);
    }

    pendingDeletes = [];
    pendingInserts = [];
  };

  for (const change of lineChanges) {
    const count = change.value.length;
    if (change.removed) {
      for (let k = 0; k < count; k++) {
        pendingDeletes.push(cursorA++);
      }
    } else if (change.added) {
      for (let k = 0; k < count; k++) {
        pendingInserts.push(cursorB++);
      }
    } else {
      flushPendingHunk();
      for (let k = 0; k < count; k++) {
        sameCount++;
        rows.push({
          index: rows.length,
          lineNumberA: cursorA + 1,
          lineNumberB: cursorB + 1,
          rawTextA: rawA[cursorA],
          rawTextB: rawB[cursorB],
          status: 'SAME',
          segmentsA: null,
          segmentsB: null,
        });
        cursorA++;
        cursorB++;
      }
    }
  }
  flushPendingHunk();

  const diffCount = modifiedCount + onlyACount + onlyBCount;
  const stats: FullLogDiffStats = {
    totalLinesA: rawA.length,
    totalLinesB: rawB.length,
    sameCount,
    modifiedCount,
    onlyACount,
    onlyBCount,
    diffCount,
  };

  const diffHighlights: string[] = [];
  if (modifiedCount > 0) {
    diffHighlights.push(
      formatLabel(LABELS.fullLogDiff.highlights.modifiedTemplate, {
        count: modifiedCount.toLocaleString(),
      }),
    );
  }
  if (onlyACount > 0) {
    diffHighlights.push(
      formatLabel(LABELS.fullLogDiff.highlights.onlyATemplate, {
        count: onlyACount.toLocaleString(),
      }),
    );
  }
  if (onlyBCount > 0) {
    diffHighlights.push(
      formatLabel(LABELS.fullLogDiff.highlights.onlyBTemplate, {
        count: onlyBCount.toLocaleString(),
      }),
    );
  }

  const status: PairCompareStatus = diffCount === 0 ? 'MATCH' : 'DIFF';
  const compareModeNote = ignoreTimestamp
    ? LABELS.fullLogDiff.compareMode.ignoredTimestamp
    : LABELS.fullLogDiff.compareMode.exactRaw;
  const summaryText =
    status === 'MATCH'
      ? formatLabel(LABELS.fullLogDiff.summary.matchedTemplate, {
          count: rawA.length.toLocaleString(),
          mode: compareModeNote,
        })
      : formatLabel(LABELS.fullLogDiff.summary.diffTemplate, {
          diffCount: diffCount.toLocaleString(),
          linesA: rawA.length.toLocaleString(),
          linesB: rawB.length.toLocaleString(),
          mode: compareModeNote,
        });

  return {
    status,
    summaryText,
    diffHighlights,
    diffResult: { rows, stats },
  };
}
