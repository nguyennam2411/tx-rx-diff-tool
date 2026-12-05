import { useVirtualizer } from '@tanstack/react-virtual';
import { ChevronDown, ChevronUp, Palette } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  FilterStatsBar,
  type FilterStatCard,
} from '../../../components/shared/FilterStatsBar';
import { HighlightedText } from '../../../components/shared/HighlightedText';
import { KeywordSearchBar } from '../../../components/shared/KeywordSearchBar';
import { createStatusFilterCard } from '../../../components/shared/statusMeta';
import { LABELS } from '../../../config/labels';
import { THEME } from '../../../config/theme';
import { useKeywordSearch } from '../../../hooks/useKeywordSearch';
import type {
  FolderCompareItem,
  FullLogDiffRow,
  InlineDiffSegment,
} from '../../../types/folder';
import { formatLabel } from '../../../utils/format';

type LineFilterMode = 'ALL' | 'DIFF' | 'MATCH';

interface FullLogDiffViewProps {
  item: FolderCompareItem;
}

function getSideStyles(
  row: FullLogDiffRow,
  side: 'left' | 'right',
  showDiffColors: boolean,
): { gutterClass: string; cellClass: string } {
  const palette = THEME.diff.fullLog;

  if (
    (row.status === 'ONLY_A' && side === 'right') ||
    (row.status === 'ONLY_B' && side === 'left')
  ) {
    return { gutterClass: palette.emptyCell, cellClass: palette.emptyCell };
  }

  if (!showDiffColors) {
    return { gutterClass: palette.sameGutter, cellClass: palette.sameCell };
  }

  if (row.status === 'ONLY_A') {
    return { gutterClass: palette.onlyAGutter, cellClass: palette.onlyARow };
  }

  if (row.status === 'ONLY_B') {
    return { gutterClass: palette.onlyBGutter, cellClass: palette.onlyBRow };
  }

  if (row.status === 'MODIFIED') {
    return { gutterClass: palette.modifiedGutter, cellClass: palette.modifiedRow };
  }

  return { gutterClass: palette.sameGutter, cellClass: palette.sameCell };
}

function inspectLogRowKeyword(row: FullLogDiffRow, trimmedKeyword: string) {
  const lowerQuery = trimmedKeyword.toLowerCase();
  return {
    id: row.index,
    hasLeft: row.rawTextA ? row.rawTextA.toLowerCase().includes(lowerQuery) : false,
    hasRight: row.rawTextB ? row.rawTextB.toLowerCase().includes(lowerQuery) : false,
  };
}

interface LogPaneHeaderProps {
  dotClass: string;
  label: string;
  fileName?: string;
  lineCount: number;
  className?: string;
}

function LogPaneHeader({
  dotClass,
  label,
  fileName,
  lineCount,
  className = '',
}: LogPaneHeaderProps) {
  return (
    <div className={`flex min-w-0 items-center justify-between gap-2 px-3 py-2 ${className}`}>
      <div className="flex min-w-0 items-center gap-2">
        <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dotClass}`} />
        <span className={`${THEME.typography.sectionTitle} truncate`}>{label}</span>
        {fileName && (
          <span
            className={`truncate ${THEME.typography.codeCompact} text-slate-500`}
            title={fileName}
          >
            {fileName}
          </span>
        )}
      </div>
      <span className={`shrink-0 ${THEME.typography.codeCompact} text-slate-500`}>
        {formatLabel(LABELS.fullLogDiff.lineCountTemplate, {
          count: lineCount.toLocaleString(),
        })}
      </span>
    </div>
  );
}

interface LogLineCellProps {
  lineNumber: number | null;
  text: string | null;
  segments: InlineDiffSegment[] | null;
  style: { gutterClass: string; cellClass: string };
  keyword: string;
  showDiffColors: boolean;
  className?: string;
}

function LogLineCell({
  lineNumber,
  text,
  segments,
  style,
  keyword,
  showDiffColors,
  className = '',
}: LogLineCellProps) {
  return (
    <div className={`flex min-w-0 ${className}`}>
      <div
        className={`w-13 shrink-0 border-r border-slate-200/80 px-2 py-0.5 text-right tabular-nums select-none ${THEME.typography.codeCompact} ${style.gutterClass}`}
      >
        {lineNumber ?? ''}
      </div>
      <div
        className={`min-w-0 flex-1 px-2.5 py-0.5 whitespace-pre-wrap break-all ${style.cellClass}`}
      >
        <HighlightedText
          text={text}
          segments={segments}
          keyword={keyword}
          showDiffColors={showDiffColors}
        />
      </div>
    </div>
  );
}

export function FullLogDiffView({ item }: FullLogDiffViewProps) {
  const [filterMode, setFilterMode] = useState<LineFilterMode>('ALL');
  const [showDiffColors, setShowDiffColors] = useState(true);
  const [activeDiffCursor, setActiveDiffCursor] = useState(-1);

  const scrollParentRef = useRef<HTMLDivElement>(null);

  const { rows, stats } = item.diffResult;
  const copy = LABELS.fullLogDiff;

  const visibleRows = useMemo(() => {
    if (filterMode === 'ALL') {
      return rows;
    }
    return rows.filter((row) =>
      filterMode === 'DIFF' ? row.status !== 'SAME' : row.status === 'SAME',
    );
  }, [rows, filterMode]);

  // TanStack Virtual intentionally returns non-memoizable imperative helpers
  // oxlint-disable-next-line react/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: visibleRows.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 25,
    overscan: 20,
  });

  const handleNavigateToRow = useCallback(
    (visibleIdx: number) => {
      rowVirtualizer.scrollToIndex(visibleIdx, { align: 'center' });
    },
    [rowVirtualizer],
  );

  const keywordSearch = useKeywordSearch({
    items: visibleRows,
    inspectItem: inspectLogRowKeyword,
    onNavigate: handleNavigateToRow,
  });

  const visibleDiffTargets = useMemo(() => {
    const targets: Array<{ visibleIdx: number; rowIndex: number }> = [];
    for (let i = 0; i < visibleRows.length; i++) {
      if (visibleRows[i].status !== 'SAME') {
        targets.push({ visibleIdx: i, rowIndex: visibleRows[i].index });
      }
    }
    return targets;
  }, [visibleRows]);

  const activeDiffJumpIndex =
    activeDiffCursor >= 0 && activeDiffCursor < visibleDiffTargets.length
      ? visibleDiffTargets[activeDiffCursor].rowIndex
      : -1;

  const jumpToDiff = (direction: 'prev' | 'next') => {
    if (visibleDiffTargets.length === 0) {
      return;
    }

    let nextCursor: number;
    if (activeDiffCursor === -1) {
      nextCursor = direction === 'next' ? 0 : visibleDiffTargets.length - 1;
    } else if (direction === 'next') {
      nextCursor = (activeDiffCursor + 1) % visibleDiffTargets.length;
    } else {
      nextCursor =
        (activeDiffCursor - 1 + visibleDiffTargets.length) % visibleDiffTargets.length;
    }

    setActiveDiffCursor(nextCursor);
    const target = visibleDiffTargets[nextCursor];
    rowVirtualizer.scrollToIndex(target.visibleIdx, { align: 'center' });
  };

  const handleResetFilterMode = () => {
    setFilterMode('ALL');
    setActiveDiffCursor(-1);
    keywordSearch.resetCursor();
    scrollParentRef.current?.scrollTo({ top: 0 });
  };

  const filterCards: FilterStatCard<LineFilterMode>[] = [
    {
      key: 'ALL',
      label: copy.allLines,
      count: rows.length,
      dotClass: THEME.status.ALL_DOT,
    },
    createStatusFilterCard('DIFF', copy.diffLines, stats.diffCount),
    createStatusFilterCard('MATCH', copy.sameLines, stats.sameCount),
  ];

  return (
    <div className="space-y-3">
      <FilterStatsBar<LineFilterMode>
        cards={filterCards}
        activeKey={filterMode}
        onSelect={(next) => {
          setFilterMode(next);
          setActiveDiffCursor(-1);
          keywordSearch.resetCursor();
        }}
        gridClassName="grid-cols-1 sm:grid-cols-3"
        leftToolbar={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowDiffColors((prev) => !prev)}
              title={copy.toggleDiffColorsTitle}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 transition ${THEME.typography.button} ${
                showDiffColors
                  ? THEME.button.activeFilter
                  : THEME.button.inactiveToggleSubtle
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              {copy.toggleDiffColorsLabel}
            </button>

            <div
              className={`flex flex-wrap items-center gap-3 ${THEME.typography.bodySmall} text-slate-600 ${
                showDiffColors ? '' : 'opacity-50'
              }`}
            >
              <span className="inline-flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${THEME.diff.fullLog.modifiedDot}`} />
                {copy.modifiedLines}: <strong>{stats.modifiedCount.toLocaleString()}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${THEME.diff.fullLog.onlyADot}`} />
                {copy.onlyALines}: <strong>{stats.onlyACount.toLocaleString()}</strong>
              </span>
              <span className="inline-flex items-center gap-1">
                <span className={`h-2 w-2 rounded-full ${THEME.diff.fullLog.onlyBDot}`} />
                {copy.onlyBLines}: <strong>{stats.onlyBCount.toLocaleString()}</strong>
              </span>
            </div>
          </div>
        }
        rightToolbar={
          visibleDiffTargets.length > 0 ? (
            <div className="inline-flex items-center rounded-md shadow-2xs">
              <button
                type="button"
                onClick={() => jumpToDiff('prev')}
                title={copy.prevDiffTitle}
                className={`inline-flex cursor-pointer items-center gap-1 px-2 py-1 ${THEME.typography.button} ${THEME.button.exportLeft}`}
              >
                <ChevronUp className="h-3.5 w-3.5" />
                {copy.prevDiffLabel}
              </button>
              <button
                type="button"
                onClick={() => jumpToDiff('next')}
                title={copy.nextDiffTitle}
                className={`inline-flex cursor-pointer items-center gap-1 px-2 py-1 ${THEME.typography.button} ${THEME.button.exportRight}`}
              >
                {copy.nextDiffLabel}
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : null
        }
        bottomToolbar={
          <KeywordSearchBar
            search={keywordSearch}
            unitLabel={copy.keywordUnit}
            placeholder={copy.keywordSearchPlaceholder}
          />
        }
      />

      <div className={THEME.surface.tableShell}>
        <div ref={scrollParentRef} className="max-h-[62vh] overflow-auto">
          <div className="min-w-[720px]">
            {/* Sticky Split Pane Header */}
            <div className={`sticky top-0 z-10 grid grid-cols-2 ${THEME.surface.tableStickyHead}`}>
              <LogPaneHeader
                dotClass={THEME.side.left.dot}
                label={copy.leftPaneHeader}
                fileName={item.leftFile?.fileName}
                lineCount={stats.totalLinesA}
                className={THEME.border.cellRight}
              />
              <LogPaneHeader
                dotClass={THEME.side.right.dot}
                label={copy.rightPaneHeader}
                fileName={item.rightFile?.fileName}
                lineCount={stats.totalLinesB}
              />
            </div>

            {/* Side-by-Side Full Log Lines */}
            {visibleRows.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <p className={THEME.typography.bodyMuted}>
                  {filterMode === 'DIFF' ? copy.emptyMatchedDiff : copy.emptyFiltered}
                </p>
                {filterMode !== 'ALL' && (
                  <button
                    type="button"
                    onClick={handleResetFilterMode}
                    className={`cursor-pointer px-3 py-1.5 ${THEME.typography.button} ${THEME.button.secondary}`}
                  >
                    {LABELS.app.actions.resetFilters}
                  </button>
                )}
              </div>
            ) : (
              <div
                style={{
                  height: `${rowVirtualizer.getTotalSize()}px`,
                  width: '100%',
                  position: 'relative',
                }}
              >
                {rowVirtualizer.getVirtualItems().map((virtualRow) => {
                  const row = visibleRows[virtualRow.index];
                  const leftStyle = getSideStyles(row, 'left', showDiffColors);
                  const rightStyle = getSideStyles(row, 'right', showDiffColors);
                  const isActiveKeywordRow = row.index === keywordSearch.activeMatchRowId;
                  const isFocusedDiff = row.index === activeDiffJumpIndex;

                  const rowHighlightClass = isActiveKeywordRow
                    ? THEME.keywordSearch.activeRow
                    : isFocusedDiff
                      ? THEME.diff.fullLog.diffFocusRow
                      : '';

                  return (
                    <div
                      key={row.index}
                      data-index={virtualRow.index}
                      ref={rowVirtualizer.measureElement}
                      style={{
                        position: 'absolute',
                        top: 0,
                        left: 0,
                        width: '100%',
                        transform: `translateY(${virtualRow.start}px)`,
                      }}
                      className={`grid grid-cols-2 border-b border-slate-100 ${THEME.typography.codeInline} leading-5 ${rowHighlightClass}`}
                    >
                      <LogLineCell
                        lineNumber={row.lineNumberA}
                        text={row.rawTextA}
                        segments={row.segmentsA}
                        style={leftStyle}
                        keyword={keywordSearch.trimmedKeyword}
                        showDiffColors={showDiffColors}
                        className={THEME.border.cellRight}
                      />
                      <LogLineCell
                        lineNumber={row.lineNumberB}
                        text={row.rawTextB}
                        segments={row.segmentsB}
                        style={rightStyle}
                        keyword={keywordSearch.trimmedKeyword}
                        showDiffColors={showDiffColors}
                      />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
