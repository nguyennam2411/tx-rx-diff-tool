import { Clock, Eye } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DataTableShell } from '../../../components/shared/DataTableShell';
import { DiffHighlightsList } from '../../../components/shared/DiffHighlightsList';
import { EmptyStateCard } from '../../../components/shared/EmptyStateCard';
import { FilterStatsBar } from '../../../components/shared/FilterStatsBar';
import type { FilterStatCard } from '../../../components/shared/FilterStatsBar';
import { SearchInput } from '../../../components/shared/SearchInput';
import { StatusBadge } from '../../../components/shared/StatusBadge';
import { createStatusFilterCard, getStatusMeta } from '../../../components/shared/statusMeta';
import { LABELS } from '../../../config/labels';
import { THEME } from '../../../config/theme';
import type {
  FolderCompareItem,
  FolderReport,
  PairCompareStatus,
} from '../../../types/folder';

interface FolderReportTableProps {
  report: FolderReport | null;
  hasAnyFolder: boolean;
  ignoreTimestamp: boolean;
  onToggleIgnoreTimestamp: () => void;
  onSelectItem: (item: FolderCompareItem) => void;
}

export function FolderReportTable({
  report,
  hasAnyFolder,
  ignoreTimestamp,
  onToggleIgnoreTimestamp,
  onSelectItem,
}: FolderReportTableProps) {
  const [statusFilter, setStatusFilter] = useState<PairCompareStatus | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    if (!report) {
      return [];
    }
    const q = searchQuery.trim().toLowerCase();
    return report.items.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) {
        return false;
      }
      if (!q) {
        return true;
      }
      return (
        item.vehicleName.toLowerCase().includes(q) ||
        item.matchKey.toLowerCase().includes(q) ||
        (item.vin?.toLowerCase().includes(q) ?? false) ||
        (item.leftFile?.fileName.toLowerCase().includes(q) ?? false) ||
        (item.rightFile?.fileName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [report, statusFilter, searchQuery]);

  const filterCards: FilterStatCard<PairCompareStatus | 'ALL'>[] = [
    {
      key: 'ALL',
      label: LABELS.filters.allFiles,
      count: report?.totalPairs ?? 0,
      dotClass: THEME.status.ALL_DOT,
    },
    createStatusFilterCard('MATCH', LABELS.filters.match, report?.matchedCount ?? 0),
    createStatusFilterCard('DIFF', LABELS.filters.folderDiff, report?.diffCount ?? 0),
    createStatusFilterCard('ONLY_LEFT', LABELS.filters.onlyLeft, report?.onlyLeftCount ?? 0),
    createStatusFilterCard('ONLY_RIGHT', LABELS.filters.onlyRight, report?.onlyRightCount ?? 0),
  ];

  const handleResetFilters = () => {
    setStatusFilter('ALL');
    setSearchQuery('');
  };

  return (
    <div className="space-y-3">
      <FilterStatsBar<PairCompareStatus | 'ALL'>
        cards={filterCards}
        activeKey={statusFilter}
        onSelect={setStatusFilter}
        gridClassName="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
        leftToolbar={
          <div className="flex flex-wrap items-center gap-3">
            <span className={THEME.typography.bodyMuted}>
              {LABELS.folderDiff.filterHint}
            </span>
          </div>
        }
        rightToolbar={
          <div className="flex flex-wrap items-center gap-2">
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

            <SearchInput
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder={LABELS.folderDiff.searchPlaceholder}
            />
          </div>
        }
      />

      {!hasAnyFolder || !report || report.totalPairs === 0 ? (
        <EmptyStateCard
          title={LABELS.folderDiff.emptyTitle}
          description={LABELS.folderDiff.emptyDescription}
        />
      ) : (
        <DataTableShell
          items={filteredItems}
          itemLabel={LABELS.folderDiff.rowUnit}
          emptyFilterMessage={LABELS.folderDiff.emptyFilter}
          onResetFilters={handleResetFilters}
          headerRow={
            <>
              <th className={`w-[34%] px-3 py-2.5 ${THEME.border.cellRight}`}>
                {LABELS.folderDiff.columns.vehicleAndFile}
              </th>
              <th className={`w-[52%] px-3 py-2.5 ${THEME.border.cellRight}`}>
                {LABELS.folderDiff.columns.summary}
              </th>
              <th className="w-[14%] px-3 py-2.5 text-right">
                {LABELS.folderDiff.columns.detail}
              </th>
            </>
          }
          renderRow={(item, rowIndex) => {
            const statusMeta = getStatusMeta(item.status);

            return (
              <tr key={item.id} className={`align-top transition-colors ${statusMeta.rowTintClass}`}>
                <td className={`px-3 py-2.5 ${THEME.border.cellRight}`}>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`${THEME.typography.codeMicro} text-slate-400`}>
                        #{rowIndex + 1}
                      </span>
                      <StatusBadge status={item.status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className={THEME.typography.itemTitle}>
                        {item.vehicleName}
                      </span>
                      {item.vin && (
                        <span
                          className={`px-1.5 py-0.5 font-medium ${THEME.typography.codeCompact} ${THEME.badge.vinPill}`}
                        >
                          {item.vin}
                        </span>
                      )}
                    </div>

                    <div className={`space-y-0.5 ${THEME.typography.codeCompact} text-slate-500`}>
                      <div className="truncate" title={item.leftFile?.fileName}>
                        <span className={`font-semibold ${THEME.side.left.labelText}`}>A:</span>{' '}
                        {item.leftFile ? item.leftFile.fileName : LABELS.sides.empty}
                      </div>
                      <div className="truncate" title={item.rightFile?.fileName}>
                        <span className={`font-semibold ${THEME.side.right.labelText}`}>B:</span>{' '}
                        {item.rightFile ? item.rightFile.fileName : LABELS.sides.empty}
                      </div>
                    </div>
                  </div>
                </td>

                <td className={`px-3 py-2.5 ${THEME.border.cellRight}`}>
                  <div className="flex flex-col gap-1.5">
                    <span className={`leading-relaxed ${THEME.typography.body}`}>
                      {item.summaryText}
                    </span>
                    <DiffHighlightsList highlights={item.diffHighlights} />
                  </div>
                </td>

                <td className="px-3 py-2.5 text-right">
                  <button
                    type="button"
                    onClick={() => onSelectItem(item)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 px-2.5 py-1.5 hover:text-slate-900 ${THEME.typography.button} ${THEME.button.secondary}`}
                  >
                    <Eye className="h-3.5 w-3.5 text-slate-500" />
                    {LABELS.app.actions.viewDetail}
                  </button>
                </td>
              </tr>
            );
          }}
        />
      )}
    </div>
  );
}
