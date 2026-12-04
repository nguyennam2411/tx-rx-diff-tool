import type {
  GeneralAnalysisDetail,
  GeneralLineDiff,
  PairCompareStatus,
} from '../../../../types/folder';
import { stripLogTimestamp } from './autoTestAnalyzer';

function normalizeGeneralLines(content: string): string[] {
  return content
    .split(/\r?\n/)
    .map((line) => stripLogTimestamp(line))
    .filter((line, idx, arr) => !(idx === arr.length - 1 && line === ''));
}

export function analyzeGeneralPair(
  contentA: string | null,
  contentB: string | null,
): {
  status: PairCompareStatus;
  summaryText: string;
  diffHighlights: string[];
  detail: GeneralAnalysisDetail;
} {
  const linesA = contentA !== null ? normalizeGeneralLines(contentA) : [];
  const linesB = contentB !== null ? normalizeGeneralLines(contentB) : [];

  if (contentA !== null && contentB === null) {
    const lineDiffs: GeneralLineDiff[] = linesA.map((text, idx) => ({
      lineNumberA: idx + 1,
      lineNumberB: null,
      textA: text,
      textB: null,
      status: 'ONLY_A',
    }));
    return {
      status: 'ONLY_LEFT',
      summaryText: `Chỉ có Folder A • ${linesA.length} dòng`,
      diffHighlights: [],
      detail: {
        kind: 'GENERAL',
        totalLinesA: linesA.length,
        totalLinesB: 0,
        changedLinesCount: linesA.length,
        lineDiffs,
        diffHighlights: [],
      },
    };
  }

  if (contentA === null && contentB !== null) {
    const lineDiffs: GeneralLineDiff[] = linesB.map((text, idx) => ({
      lineNumberA: null,
      lineNumberB: idx + 1,
      textA: null,
      textB: text,
      status: 'ONLY_B',
    }));
    return {
      status: 'ONLY_RIGHT',
      summaryText: `Chỉ có Folder B • ${linesB.length} dòng`,
      diffHighlights: [],
      detail: {
        kind: 'GENERAL',
        totalLinesA: 0,
        totalLinesB: linesB.length,
        changedLinesCount: linesB.length,
        lineDiffs,
        diffHighlights: [],
      },
    };
  }

  const maxLines = Math.max(linesA.length, linesB.length);
  const lineDiffs: GeneralLineDiff[] = [];
  let changedLinesCount = 0;

  for (let i = 0; i < maxLines; i++) {
    const hasA = i < linesA.length;
    const hasB = i < linesB.length;

    if (hasA && hasB) {
      const same = linesA[i] === linesB[i];
      if (!same) {
        changedLinesCount += 1;
      }
      lineDiffs.push({
        lineNumberA: i + 1,
        lineNumberB: i + 1,
        textA: linesA[i],
        textB: linesB[i],
        status: same ? 'SAME' : 'DIFF',
      });
    } else if (hasA) {
      changedLinesCount += 1;
      lineDiffs.push({
        lineNumberA: i + 1,
        lineNumberB: null,
        textA: linesA[i],
        textB: null,
        status: 'ONLY_A',
      });
    } else {
      changedLinesCount += 1;
      lineDiffs.push({
        lineNumberA: null,
        lineNumberB: i + 1,
        textA: null,
        textB: linesB[i],
        status: 'ONLY_B',
      });
    }
  }

  const diffHighlights: string[] = [];
  if (changedLinesCount > 0) {
    diffHighlights.push(`Lệch ${changedLinesCount} dòng (đã bỏ timestamp)`);
  }
  if (linesA.length !== linesB.length) {
    diffHighlights.push(`Số dòng: ${linesA.length} vs ${linesB.length}`);
  }

  const status: PairCompareStatus = changedLinesCount === 0 ? 'MATCH' : 'DIFF';
  const summaryText =
    status === 'MATCH'
      ? `Giống nhau 100% (${linesA.length} dòng sau chuẩn hóa)`
      : `Lệch ${changedLinesCount} dòng • A: ${linesA.length} dòng / B: ${linesB.length} dòng`;

  return {
    status,
    summaryText,
    diffHighlights,
    detail: {
      kind: 'GENERAL',
      totalLinesA: linesA.length,
      totalLinesB: linesB.length,
      changedLinesCount,
      lineDiffs,
      diffHighlights,
    },
  };
}
