import { EyeOff } from 'lucide-react';
import { FilterStatsBar } from '../../../components/shared/FilterStatsBar';
import type { FilterStatCard } from '../../../components/shared/FilterStatsBar';
import { KeywordSearchBar } from '../../../components/shared/KeywordSearchBar';
import { createStatusFilterCard } from '../../../components/shared/statusMeta';
import { LABELS } from '../../../config/labels';
import { THEME } from '../../../config/theme';
import type { UseKeywordSearchReturn } from '../../../hooks/useKeywordSearch';
import type { CompareStatus, LogStats } from '../../../types/log';

interface StatsFilterBarProps {
  stats: LogStats;
  statusFilter: CompareStatus | 'ALL';
  onStatusFilterChange: (status: CompareStatus | 'ALL') => void;
  hideNoData: boolean;
  onHideNoDataChange: (hide: boolean) => void;
  keywordSearch: UseKeywordSearchReturn;
}

export function StatsFilterBar({
  stats,
  statusFilter,
  onStatusFilterChange,
  hideNoData,
  onHideNoDataChange,
  keywordSearch,
}: StatsFilterBarProps) {
  const cards: FilterStatCard<CompareStatus | 'ALL'>[] = [
    {
      key: 'ALL',
      label: LABELS.filters.allTx,
      count: stats.total,
      dotClass: THEME.status.ALL_DOT,
    },
    createStatusFilterCard('MATCH', LABELS.filters.match, stats.match),
    createStatusFilterCard('DIFF', LABELS.filters.txDiff, stats.diff),
    createStatusFilterCard('MULTI_VARIANT', LABELS.filters.multiVariant, stats.multiVariant),
    createStatusFilterCard('ONLY_LEFT', LABELS.filters.onlyLeft, stats.onlyLeft),
    createStatusFilterCard('ONLY_RIGHT', LABELS.filters.onlyRight, stats.onlyRight),
  ];

  return (
    <FilterStatsBar<CompareStatus | 'ALL'>
      cards={cards}
      activeKey={statusFilter}
      onSelect={(next) => {
        onStatusFilterChange(next);
        keywordSearch.resetCursor();
      }}
      gridClassName="grid-cols-2 md:grid-cols-3 xl:grid-cols-6"
      leftToolbar={
        <span className={THEME.typography.bodyMuted}>
          {LABELS.singleDiff.filterHint}
        </span>
      }
      rightToolbar={
        <button
          type="button"
          onClick={() => {
            onHideNoDataChange(!hideNoData);
            keywordSearch.resetCursor();
          }}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 transition ${THEME.typography.button} ${
            hideNoData
              ? THEME.button.activeFilter
              : THEME.button.inactiveToggleSubtle
          }`}
          title={LABELS.singleDiff.hideNoDataTitle}
        >
          <EyeOff className="h-3.5 w-3.5" />
          {LABELS.singleDiff.hideNoDataLabel} ({stats.noData})
        </button>
      }
      bottomToolbar={
        <KeywordSearchBar
          search={keywordSearch}
          unitLabel={LABELS.singleDiff.keywordUnit}
          placeholder={LABELS.singleDiff.keywordSearchPlaceholder}
        />
      }
    />
  );
}
