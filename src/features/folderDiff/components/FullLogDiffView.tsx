import { useVirtualizer } from '@tanstack/react-virtual';
import { ChevronDown, ChevronUp, Clock } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import {
  FilterStatsBar,
  type FilterStatCard,
} from '../../../components/shared/FilterStatsBar';
import { SearchInput } from '../../../components/shared/SearchInput';
import { createStatusFilterCard } from '../../../components/shared/statusMeta';
import { LABELS } from '../../../config/labels';
import { THEME } from '../../../config/theme';
import { formatLabel } from '../../../utils/format';
import type {
  FolderCompareItem,
  FullLogDiffRow,
  InlineDiffSegment,
} from '../../../types/folder';

type LineFilterMode = 'ALL' | 'DIFF' | 'MATCH';

interface FullLogDiffViewProps {
  item: FolderCompareItem;
  ignoreTimestamp: boolean;
  onToggleIgnoreTimestamp: () => void;
}

function renderSegments(
  rawText: string | null,
  segments: InlineDiffSegment[] | null,
) {
  if (rawText === null) {
    return null;
  }

  if (!segments || segments.length === 0) {
    return rawText === '' ? ' ' : rawText;
  }

  return segments.map((seg, idx) =>
    seg.changed ? (
      <mark key={idx} className={THEME.diff.fullLog.modifiedToken}>
        {seg.text}
      </mark>
    ) : (
      <span key={idx}>{seg.text}</span>
    ),
  );
}

function getSideStyles(
  row: FullLogDiffRow,
  side: 'left' | 'right',
): { gutterClass: string; cellClass: string } {
  const palette = THEME.diff.fullLog;

  if (row.status === 'ONLY_A') {
    return side === 'left'
      ? { gutterClass: palette.onlyAGutter, cellClass: palette.onlyARow }
      : { gutterClass: palette.emptyCell, cellClass: palette.emptyCell };
  }

  if (row.status === 'ONLY_B') {
    return side === 'right'
      ? { gutterClass: palette.onlyBGutter, cellClass: palette.onlyBRow }
      : { gutterClass: palette.emptyCell, cellClass: palette.emptyCell };
  }

  if (row.status === 'MODIFIED') {
    return { gutterClass: palette.modifiedGutter, cellClass: palette.modifiedRow };
  }

  return { gutterClass: palette.sameGutter, cellClass: palette.sameCell };
}

export function FullLogDiffView({
  item,
  ignoreTimestamp,
  onToggleIgnoreTimestamp,
}: FullLogDiffViewProps) {
  const [filterMode, setFilterMode] = useState<LineFilterMode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDiffCursor, setActiveDiffCursor] = useState(-1);

  const scrollParentRef = useRef<HTMLDivElement>(null);

  const { rows, stats } = item.diffResult;
  const copy = LABELS.fullLogDiff;
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleRows = useMemo(() => {
    return rows.filter((row) => {
      if (filterMode === 'DIFF' && row.status === 'SAME') {
        return false;
      }
      if (filterMode === 'MATCH' && row.status !== 'SAME') {
        return false;
      }
      if (!normalizedQuery) {
        return true;
      }
      const inA = row.rawTextA?.toLowerCase().includes(normalizedQuery) ?? false;
      const inB = row.rawTextB?.toLowerCase().includes(normalizedQuery) ?? false;
      return inA || inB;
    });
  }, [rows, filterMode, normalizedQuery]);

  // TanStack Virtual intentionally returns non-memoizable imperative helpers
  // oxlint-disable-next-line react/incompatible-library
  const rowVirtualizer = useVirtualizer({
    count: visibleRows.length,
    getScrollElement: () => scrollParentRef.current,
    estimateSize: () => 25,
    overscan: 20,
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

  const handleResetFilters = () => {
    setFilterMode('ALL');
    setSearchQuery('');
    setActiveDiffCursor(-1);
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

  const activeJumpIndex =
    activeDiffCursor >= 0 && activeDiffCursor < visibleDiffTargets.length
      ? visibleDiffTargets[activeDiffCursor].rowIndex
      : -1;

  return (
    <div className="space-y-3">
      <FilterStatsBar<LineFilterMode>
        cards={filterCards}
        activeKey={filterMode}
        onSelect={(next) => {
          setFilterMode(next);
          setActiveDiffCursor(-1);
        }}
        gridClassName="grid-cols-1 sm:grid-cols-3"
        leftToolbar={
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleIgnoreTimestamp}
              title={LABELS.folderDiff.ignoreTimestampTitle}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 transition ${THEME.typography.button} ${
                ignoreTimestamp
                  ? THEME.button.activeFilter
                  : THEME.button.inactiveToggleSubtle
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {LABELS.folderDiff.ignoreTimestampLabel}
            </button>

            <div className={`flex flex-wrap items-center gap-3 ${THEME.typography.bodySmall} text-slate-600`}>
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
          <div className="flex flex-wrap items-center gap-2">
            {visibleDiffTargets.length > 0 && (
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
            )}

            <SearchInput
              value={searchQuery}
              onChange={(value) => {
                setSearchQuery(value);
                setActiveDiffCursor(-1);
              }}
              placeholder={copy.searchPlaceholder}
              className="min-w-[220px] sm:w-64"
            />
          </div>
        }
      />

      <div className={THEME.surface.tableShell}>
        <div ref={scrollParentRef} className="max-h-[62vh] overflow-auto">
          <div className="min-w-[720px]">
            {/* Sticky Split Pane Header */}
            <div className={`sticky top-0 z-10 grid grid-cols-2 ${THEME.surface.tableStickyHead}`}>
              <div
                className={`flex min-w-0 items-center justify-between gap-2 px-3 py-2 ${THEME.border.cellRight}`}
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${THEME.side.left.dot}`} />
                  <span className={`${THEME.typography.sectionTitle} truncate`}>
                    {copy.leftPaneHeader}
                  </span>
                  {item.leftFile && (
                    <span
                      className={`truncate ${THEME.typography.codeCompact} text-slate-500`}
                      title={item.leftFile.fileName}
                    >
                      {item.leftFile.fileName}
                    </span>
                  )}
                </div>
                <span className={`shrink-0 ${THEME.typography.codeCompact} text-slate-500`}>
                  {formatLabel(copy.lineCountTemplate, {
                    count: stats.totalLinesA.toLocaleString(),
                  })}
                </span>
              </div>

              <div className="flex min-w-0 items-center justify-between gap-2 px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${THEME.side.right.dot}`} />
                  <span className={`${THEME.typography.sectionTitle} truncate`}>
                    {copy.rightPaneHeader}
                  </span>
                  {item.rightFile && (
                    <span
                      className={`truncate ${THEME.typography.codeCompact} text-slate-500`}
                      title={item.rightFile.fileName}
                    >
                      {item.rightFile.fileName}
                    </span>
                  )}
                </div>
                <span className={`shrink-0 ${THEME.typography.codeCompact} text-slate-500`}>
                  {formatLabel(copy.lineCountTemplate, {
                    count: stats.totalLinesB.toLocaleString(),
                  })}
                </span>
              </div>
            </div>

            {/* Side-by-Side Full Log Lines */}
            {visibleRows.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 px-6 py-10 text-center">
                <p className={THEME.typography.bodyMuted}>
                  {filterMode === 'DIFF' && !normalizedQuery
                    ? copy.emptyMatchedDiff
                    : copy.emptyFiltered}
                </p>
                {(filterMode !== 'ALL' || normalizedQuery) && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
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
                  const leftStyle = getSideStyles(row, 'left');
                  const rightStyle = getSideStyles(row, 'right');
                  const isFocusedDiff = row.index === activeJumpIndex;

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
                      className={`grid grid-cols-2 border-b border-slate-100 ${THEME.typography.codeInline} leading-5 ${
                        isFocusedDiff ? 'ring-2 ring-slate-900 ring-inset' : ''
                      }`}
                    >
                      {/* Left Log File A */}
                      <div className={`flex min-w-0 ${THEME.border.cellRight}`}>
                        <div
                          className={`w-13 shrink-0 border-r border-slate-200/80 px-2 py-0.5 text-right tabular-nums select-none ${THEME.typography.codeCompact} ${leftStyle.gutterClass}`}
                        >
                          {row.lineNumberA ?? ''}
                        </div>
                        <div
                          className={`min-w-0 flex-1 px-2.5 py-0.5 whitespace-pre-wrap break-all ${leftStyle.cellClass}`}
                        >
                          {renderSegments(row.rawTextA, row.segmentsA)}
                        </div>
                      </div>

                      {/* Right Log File B */}
                      <div className="flex min-w-0">
                        <div
                          className={`w-13 shrink-0 border-r border-slate-200/80 px-2 py-0.5 text-right tabular-nums select-none ${THEME.typography.codeCompact} ${rightStyle.gutterClass}`}
                        >
                          {row.lineNumberB ?? ''}
                        </div>
                        <div
                          className={`min-w-0 flex-1 px-2.5 py-0.5 whitespace-pre-wrap break-all ${rightStyle.cellClass}`}
                        >
                          {renderSegments(row.rawTextB, row.segmentsB)}
                        </div>
                      </div>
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
