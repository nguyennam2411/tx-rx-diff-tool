import { useMemo, useState, type ReactNode } from 'react';
import { DiffHighlightsList } from '../../../../components/shared/DiffHighlightsList';
import {
  FilterStatsBar,
  type FilterStatCard,
} from '../../../../components/shared/FilterStatsBar';
import { SearchInput } from '../../../../components/shared/SearchInput';
import { createStatusFilterCard } from '../../../../components/shared/statusMeta';
import { LABELS } from '../../../../config/labels';
import { THEME } from '../../../../config/theme';
import type { AutoTestAnalysisDetail } from '../../../../types/folder';

type DetailFilterMode = 'ALL' | 'DIFF' | 'MATCH';

interface ComparisonRow {
  label: string;
  leftValue: ReactNode;
  rightValue: ReactNode;
  isDiff: boolean;
  leftClassName?: string;
  rightClassName?: string;
}

function countSetMatchesAndDiffs(
  leftSet: Set<string>,
  rightSet: Set<string>,
  bothPresent: boolean,
): { total: number; diff: number; match: number } {
  const union = new Set([...leftSet, ...rightSet]);
  if (!bothPresent) {
    return { total: union.size, diff: 0, match: 0 };
  }
  let diff = 0;
  for (const item of union) {
    if (!(leftSet.has(item) && rightSet.has(item))) {
      diff++;
    }
  }
  return { total: union.size, diff, match: union.size - diff };
}

function matchesFilterAndSearch(
  label: string,
  isDiff: boolean,
  filterMode: DetailFilterMode,
  normalizedQuery: string,
  bothPresent: boolean,
): boolean {
  if (normalizedQuery && !label.toLowerCase().includes(normalizedQuery)) {
    return false;
  }
  if (filterMode === 'DIFF') {
    return isDiff;
  }
  if (filterMode === 'MATCH') {
    return bothPresent && !isDiff;
  }
  return true;
}

function renderStatusText(
  value: string | null | undefined,
  side: 'left' | 'right',
  isDiff: boolean,
): ReactNode {
  if (!value) {
    return <span className="text-slate-400">{LABELS.sides.empty}</span>;
  }

  if (isDiff) {
    return (
      <span
        className={`inline-block rounded border px-2 py-1 font-medium ${THEME.typography.statusDetailText} ${THEME.side[side].diffBadgeBox}`}
      >
        {value}
      </span>
    );
  }

  return (
    <span className={`inline-block text-slate-700 ${THEME.typography.statusDetailText}`}>
      {value}
    </span>
  );
}

function renderSystemTokens(
  systems: string[],
  otherSet: Set<string>,
  side: 'left' | 'right',
  bothPresent: boolean,
  filterMode: DetailFilterMode,
  normalizedQuery: string,
  hasActiveFilter: boolean,
): ReactNode {
  if (systems.length === 0) {
    return <span className="text-slate-400">{LABELS.sides.empty}</span>;
  }

  const visibleSystems = systems.filter((sys) => {
    const isOnlyThisSide = bothPresent && !otherSet.has(sys);
    return matchesFilterAndSearch(
      sys,
      isOnlyThisSide,
      filterMode,
      normalizedQuery,
      bothPresent,
    );
  });

  if (visibleSystems.length === 0) {
    return (
      <span className={`font-sans italic text-slate-400 ${THEME.typography.bodySmall}`}>
        {hasActiveFilter ? LABELS.detailViews.autoTest.filteredSystemsEmpty : LABELS.sides.empty}
      </span>
    );
  }

  return (
    <span className="font-mono text-slate-800">
      {visibleSystems.map((sys, idx) => {
        const isOnlyThisSide = bothPresent && !otherSet.has(sys);
        const highlightClass = isOnlyThisSide ? THEME.side[side].diffInlineToken : '';

        return (
          <span key={`${sys}-${idx}`}>
            <span className={highlightClass || undefined}>{sys}</span>
            {idx < visibleSystems.length - 1 ? ', ' : ''}
          </span>
        );
      })}
    </span>
  );
}

function SideComparisonTable({
  title,
  labelHeader,
  rows,
  emptyMessage,
  onResetFilters,
}: {
  title: string;
  labelHeader: string;
  rows: ComparisonRow[];
  emptyMessage?: string;
  onResetFilters?: () => void;
}) {
  return (
    <div className={THEME.surface.detailTableShell}>
      <div
        className={`px-3 py-2 ${THEME.surface.tableSectionHeader} ${THEME.typography.tableCaption}`}
      >
        {title}
      </div>
      {rows.length === 0 && emptyMessage ? (
        <div className={`flex flex-wrap items-center justify-between gap-2 px-3 py-4 ${THEME.typography.bodyMuted}`}>
          <span>{emptyMessage}</span>
          {onResetFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className={`cursor-pointer px-2.5 py-1 font-medium ${THEME.typography.bodySmall} ${THEME.button.compactOutline}`}
            >
              {LABELS.app.actions.resetFilters}
            </button>
          )}
        </div>
      ) : (
        <table className={`w-full table-fixed border-collapse text-left ${THEME.typography.body}`}>
          <thead className={`${THEME.surface.detailTableHead} ${THEME.typography.detailTableHeader}`}>
            <tr>
              <th className={`w-44 px-3 py-2 ${THEME.border.cellRight}`}>{labelHeader}</th>
              <th className={`px-3 py-2 ${THEME.border.cellRight}`}>{LABELS.sides.folderACol}</th>
              <th className="px-3 py-2">{LABELS.sides.folderBCol}</th>
            </tr>
          </thead>
          <tbody className={THEME.border.dividerY}>
            {rows.map((row) => (
              <tr key={row.label} className={row.isDiff ? THEME.diff.rowBg : ''}>
                <td
                  className={`px-3 py-2 align-top font-medium whitespace-normal break-words text-slate-700 ${THEME.border.cellRight}`}
                >
                  {row.label}
                </td>
                <td
                  className={`px-3 py-2 align-top font-mono text-slate-800 whitespace-normal break-words ${THEME.border.cellRight} ${row.leftClassName ?? ''}`}
                >
                  {row.leftValue}
                </td>
                <td
                  className={`px-3 py-2 align-top font-mono text-slate-800 whitespace-normal break-words ${row.rightClassName ?? ''}`}
                >
                  {row.rightValue}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

export function AutoTestDetailView({ detail }: { detail: AutoTestAnalysisDetail }) {
  const [filterMode, setFilterMode] = useState<DetailFilterMode>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const { left, right } = detail;
  const bothPresent = Boolean(left && right);
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const hasActiveFilter = filterMode !== 'ALL' || normalizedQuery.length > 0;
  const copy = LABELS.detailViews.autoTest;

  const handleResetFilters = () => {
    setFilterMode('ALL');
    setSearchQuery('');
  };

  const leftOemMap = useMemo(
    () => new Map(left?.oemSystems.map((s) => [s.name, s.status]) ?? []),
    [left],
  );
  const rightOemMap = useMemo(
    () => new Map(right?.oemSystems.map((s) => [s.name, s.status]) ?? []),
    [right],
  );
  const allOemNames = useMemo(
    () => Array.from(new Set([...leftOemMap.keys(), ...rightOemMap.keys()])),
    [leftOemMap, rightOemMap],
  );

  const leftJsonSet = useMemo(
    () => new Set(left?.sysLv1.jsonSystems ?? []),
    [left],
  );
  const rightJsonSet = useMemo(
    () => new Set(right?.sysLv1.jsonSystems ?? []),
    [right],
  );
  const leftAppSet = useMemo(
    () => new Set(left?.sysLv1.appSystems ?? []),
    [left],
  );
  const rightAppSet = useMemo(
    () => new Set(right?.sysLv1.appSystems ?? []),
    [right],
  );

  const metadataRows: ComparisonRow[] = [
    {
      label: copy.metadataRows.appFwVersion,
      leftValue: left?.appFwVersion ?? LABELS.sides.empty,
      rightValue: right?.appFwVersion ?? LABELS.sides.empty,
      isDiff: false,
    },
    {
      label: copy.metadataRows.duration,
      leftValue: left?.durationText ?? LABELS.sides.empty,
      rightValue: right?.durationText ?? LABELS.sides.empty,
      isDiff: false,
    },
    {
      label: copy.metadataRows.completed,
      leftValue: left
        ? left.completed
          ? copy.metadataRows.yes
          : copy.metadataRows.no
        : LABELS.sides.empty,
      rightValue: right
        ? right.completed
          ? copy.metadataRows.yes
          : copy.metadataRows.no
        : LABELS.sides.empty,
      isDiff: bothPresent && left?.completed !== right?.completed,
    },
    {
      label: copy.metadataRows.sysLv1Passed,
      leftValue: left?.sysLv1.passed ?? LABELS.sides.empty,
      rightValue: right?.sysLv1.passed ?? LABELS.sides.empty,
      isDiff: bothPresent && left?.sysLv1.passed !== right?.sysLv1.passed,
      leftClassName: 'font-semibold text-slate-900',
      rightClassName: 'font-semibold text-slate-900',
    },
    {
      label: copy.metadataRows.onlyInLog,
      leftValue: left?.sysLv1.onlyInLog ?? LABELS.sides.empty,
      rightValue: right?.sysLv1.onlyInLog ?? LABELS.sides.empty,
      isDiff: bothPresent && left?.sysLv1.onlyInLog !== right?.sysLv1.onlyInLog,
    },
    {
      label: copy.metadataRows.onlyInApp,
      leftValue: left?.sysLv1.onlyInApp ?? LABELS.sides.empty,
      rightValue: right?.sysLv1.onlyInApp ?? LABELS.sides.empty,
      isDiff: bothPresent && left?.sysLv1.onlyInApp !== right?.sysLv1.onlyInApp,
    },
  ];

  const oemRows: ComparisonRow[] = allOemNames.map((name) => {
    const stateA = leftOemMap.get(name);
    const stateB = rightOemMap.get(name);
    const isDiff = bothPresent && stateA !== stateB;
    return {
      label: name,
      isDiff,
      leftValue: renderStatusText(stateA, 'left', isDiff),
      rightValue: renderStatusText(stateB, 'right', isDiff),
    };
  });

  const filteredOemRows = oemRows.filter((row) =>
    matchesFilterAndSearch(
      row.label,
      row.isDiff,
      filterMode,
      normalizedQuery,
      bothPresent,
    ),
  );

  const workshopRows: ComparisonRow[] = (
    [
      [copy.workshopLabels.routines, 'routines'],
      [copy.workshopLabels.resets, 'resets'],
      [copy.workshopLabels.relearns, 'relearns'],
      [copy.workshopLabels.calibrations, 'calibrations'],
    ] as const
  ).map(([label, key]) => {
    const valA = left?.workshopTools[key] ?? null;
    const valB = right?.workshopTools[key] ?? null;
    const isDiff = bothPresent && valA !== valB;
    return {
      label,
      isDiff,
      leftValue: renderStatusText(valA, 'left', isDiff),
      rightValue: renderStatusText(valB, 'right', isDiff),
    };
  });

  const filteredWorkshopRows = workshopRows.filter((row) =>
    matchesFilterAndSearch(
      row.label,
      row.isDiff,
      filterMode,
      normalizedQuery,
      bothPresent,
    ),
  );

  const hasSystemLists =
    (left?.sysLv1.jsonSystems.length ?? 0) > 0 ||
    (right?.sysLv1.jsonSystems.length ?? 0) > 0 ||
    (left?.sysLv1.appSystems.length ?? 0) > 0 ||
    (right?.sysLv1.appSystems.length ?? 0) > 0;

  const sides = [
    {
      key: 'a',
      side: 'left' as const,
      label: LABELS.sides.folderA,
      data: left,
      otherJsonSet: rightJsonSet,
      otherAppSet: rightAppSet,
    },
    {
      key: 'b',
      side: 'right' as const,
      label: LABELS.sides.folderB,
      data: right,
      otherJsonSet: leftJsonSet,
      otherAppSet: leftAppSet,
    },
  ];

  const oemCountLabel = hasActiveFilter
    ? `${filteredOemRows.length}/${oemRows.length}`
    : `${oemRows.length}`;
  const workshopCountLabel = hasActiveFilter
    ? `${filteredWorkshopRows.length}/${workshopRows.length}`
    : `${workshopRows.length}`;

  const jsonCounts = countSetMatchesAndDiffs(leftJsonSet, rightJsonSet, bothPresent);
  const appCounts = countSetMatchesAndDiffs(leftAppSet, rightAppSet, bothPresent);
  const oemDiffCount = oemRows.filter((row) => row.isDiff).length;
  const workshopDiffCount = workshopRows.filter((row) => row.isDiff).length;

  const totalFilterItems =
    oemRows.length + workshopRows.length + jsonCounts.total + appCounts.total;
  const totalDiffItems =
    oemDiffCount + workshopDiffCount + jsonCounts.diff + appCounts.diff;
  const totalMatchItems = bothPresent ? totalFilterItems - totalDiffItems : 0;

  const filterCards: FilterStatCard<DetailFilterMode>[] = [
    {
      key: 'ALL',
      label: LABELS.filters.allItems,
      count: totalFilterItems,
      dotClass: THEME.status.ALL_DOT,
    },
    createStatusFilterCard('DIFF', LABELS.filters.detailDiff, totalDiffItems),
    createStatusFilterCard('MATCH', LABELS.filters.match, totalMatchItems),
  ];

  return (
    <div className="space-y-5">
      <FilterStatsBar<DetailFilterMode>
        cards={filterCards}
        activeKey={filterMode}
        onSelect={setFilterMode}
        gridClassName="grid-cols-1 sm:grid-cols-3"
        leftToolbar={
          <span className={THEME.typography.bodyMuted}>
            {copy.filterHint}
          </span>
        }
        rightToolbar={
          <SearchInput
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder={copy.searchPlaceholder}
            className="min-w-[240px] sm:w-80"
          />
        }
      />

      {detail.diffHighlights.length > 0 && (
        <div className={`p-3 ${THEME.surface.diffBanner}`}>
          <div className={`mb-1.5 ${THEME.typography.bodySemibold} ${THEME.diff.bannerTitle}`}>
            {copy.diffHighlightsTitle}
          </div>
          <DiffHighlightsList
            highlights={detail.diffHighlights}
            pillClassName={THEME.diff.bannerPill}
          />
        </div>
      )}

      <SideComparisonTable
        title={copy.metadataTableTitle}
        labelHeader={copy.metadataLabelHeader}
        rows={metadataRows}
      />

      {hasSystemLists && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {sides.map(({ key, side, label, data, otherJsonSet, otherAppSet }) => (
            <div key={`sys-${key}`} className={THEME.surface.cardPadding}>
              <div className={`mb-2 ${THEME.typography.sectionTitle}`}>
                {label} — {copy.jsonAppCardSuffix}
              </div>
              <div className={`space-y-1.5 ${THEME.typography.body}`}>
                <div>
                  <span className="font-medium text-slate-600">{copy.jsonLabel}</span>{' '}
                  {renderSystemTokens(
                    data?.sysLv1.jsonSystems ?? [],
                    otherJsonSet,
                    side,
                    bothPresent,
                    filterMode,
                    normalizedQuery,
                    hasActiveFilter,
                  )}
                </div>
                <div>
                  <span className="font-medium text-slate-600">{copy.appLabel}</span>{' '}
                  {renderSystemTokens(
                    data?.sysLv1.appSystems ?? [],
                    otherAppSet,
                    side,
                    bothPresent,
                    filterMode,
                    normalizedQuery,
                    hasActiveFilter,
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SideComparisonTable
        title={`${copy.oemTableTitlePrefix} (${oemCountLabel})`}
        labelHeader={copy.oemLabelHeader}
        rows={filteredOemRows}
        emptyMessage={oemRows.length === 0 ? copy.oemNoLinesEmpty : copy.oemFilteredEmpty}
        onResetFilters={oemRows.length > 0 && hasActiveFilter ? handleResetFilters : undefined}
      />

      <SideComparisonTable
        title={`${copy.workshopTableTitlePrefix} (${workshopCountLabel})`}
        labelHeader={copy.workshopLabelHeader}
        rows={filteredWorkshopRows}
        emptyMessage={copy.workshopFilteredEmpty}
        onResetFilters={hasActiveFilter ? handleResetFilters : undefined}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {sides.map(({ key, label, data }) => (
          <div key={`ew-${key}`} className={THEME.surface.cardPadding}>
            <div className={`mb-2 ${THEME.typography.sectionTitle}`}>
              {label} — {copy.errorTag} ({data?.errors.length ?? 0}) &amp; {copy.warningTag} ({data?.warnings.length ?? 0})
            </div>
            <div className={`max-h-48 space-y-1.5 overflow-y-auto ${THEME.typography.codeCompact}`}>
              {!data || (data.errors.length === 0 && data.warnings.length === 0) ? (
                <span className="font-sans text-slate-400">{copy.noErrorsOrWarnings}</span>
              ) : (
                <>
                  {data.errors.map((err, i) => (
                    <div
                      key={`err-${key}-${i}`}
                      className={`rounded px-2 py-1 ${THEME.diff.errorLine}`}
                    >
                      {err}
                    </div>
                  ))}
                  {data.warnings.map((warn, i) => (
                    <div
                      key={`warn-${key}-${i}`}
                      className={`rounded px-2 py-1 ${THEME.diff.warningLine}`}
                    >
                      {warn}
                    </div>
                  ))}
                </>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
