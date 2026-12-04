import { CopyButton } from '../../../components/shared/CopyButton';
import { DataTableShell } from '../../../components/shared/DataTableShell';
import { EmptyStateCard } from '../../../components/shared/EmptyStateCard';
import { StatusBadge } from '../../../components/shared/StatusBadge';
import { getStatusMeta } from '../../../components/shared/statusMeta';
import { LABELS } from '../../../config/labels';
import { THEME } from '../../../config/theme';
import type { MergedTxRow } from '../../../types/log';
import { formatLineNumbers } from '../../../utils/format';
import { formatHexBytes } from '../../../utils/hex';
import { RxListCell } from './RxListCell';

interface DiffTableProps {
  rows: MergedTxRow[];
  totalRowsCount: number;
  hasInput: boolean;
  onResetFilters: () => void;
}

export function DiffTable({
  rows,
  totalRowsCount,
  hasInput,
  onResetFilters,
}: DiffTableProps) {
  if (!hasInput) {
    return (
      <EmptyStateCard
        title={
          <>
            {LABELS.singleDiff.emptyInputPrefix}{' '}
            <code className={`${THEME.typography.codeInline} text-slate-900`}>.log</code> /{' '}
            <code className={`${THEME.typography.codeInline} text-slate-900`}>.txt</code>{' '}
            {LABELS.singleDiff.emptyInputSuffix}
          </>
        }
        description={LABELS.singleDiff.emptyInputDescription}
      />
    );
  }

  if (totalRowsCount === 0) {
    return (
      <div className={`px-6 py-10 text-center ${THEME.surface.warningBanner}`}>
        <p className={THEME.typography.warningTitle}>
          {LABELS.singleDiff.noTxPrefix}{' '}
          <code className={THEME.typography.codeInline}>TX: ...</code>{' '}
          {LABELS.singleDiff.noTxSuffix}
        </p>
        <p className={`mt-1 ${THEME.typography.warningSubtext}`}>
          {LABELS.singleDiff.noTxDescription}
        </p>
      </div>
    );
  }

  return (
    <DataTableShell
      items={rows}
      itemLabel={LABELS.singleDiff.rowUnit}
      emptyFilterMessage={LABELS.singleDiff.emptyFilter}
      onResetFilters={onResetFilters}
      headerRow={
        <>
          <th className={`w-[28%] px-3 py-2.5 ${THEME.border.cellRight}`}>
            {LABELS.singleDiff.txColumn}
          </th>
          <th className={`w-[36%] px-3 py-2.5 ${THEME.border.cellRight}`}>
            {LABELS.sides.toolACol}
          </th>
          <th className="w-[36%] px-3 py-2.5">
            {LABELS.sides.toolBCol}
          </th>
        </>
      }
      renderRow={(row, rowIndex) => {
        const statusMeta = getStatusMeta(row.status);
        const leftCount = row.left?.count ?? 0;
        const rightCount = row.right?.count ?? 0;

        return (
          <tr key={row.id} className={`align-top transition-colors ${statusMeta.rowTintClass}`}>
            {/* Column 1: TX COMMAND */}
            <td className={`group/tx px-3 py-2.5 ${THEME.border.cellRight}`}>
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className={`${THEME.typography.codeMicro} text-slate-400`}>
                      #{rowIndex + 1}
                    </span>
                    <StatusBadge status={row.status} />
                  </div>

                  <CopyButton
                    value={row.tx}
                    title={LABELS.singleDiff.copyTxTitle}
                    className="opacity-80 group-hover/tx:opacity-100"
                  />
                </div>

                <div
                  className={`${THEME.typography.codeInline} leading-relaxed font-medium text-slate-900 break-all`}
                >
                  {formatHexBytes(row.tx)}
                </div>

                <div
                  className={`flex flex-wrap items-center gap-x-3 gap-y-1 ${THEME.typography.codeCompact} text-slate-500`}
                >
                  <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 ${THEME.badge.neutralPill}`}>
                    {LABELS.sides.shortA}: x{leftCount} | {LABELS.sides.shortB}: x{rightCount}
                  </span>
                  {row.left && (
                    <span title={`${LABELS.singleDiff.sourceLinesLeftTitle} ${row.left.lineNumbers.join(', ')}`}>
                      {LABELS.singleDiff.lineAPrefix} {formatLineNumbers(row.left.lineNumbers)}
                    </span>
                  )}
                  {row.right && (
                    <span title={`${LABELS.singleDiff.sourceLinesRightTitle} ${row.right.lineNumbers.join(', ')}`}>
                      {LABELS.singleDiff.lineBPrefix} {formatLineNumbers(row.right.lineNumbers)}
                    </span>
                  )}
                </div>
              </div>
            </td>

            {/* Column 2: RX — TOOL A */}
            <td className={`px-3 py-2.5 ${THEME.border.cellRight}`}>
              <RxListCell
                side="left"
                group={row.left}
                byteDiff={row.byteDiff}
              />
            </td>

            {/* Column 3: RX — TOOL B */}
            <td className="px-3 py-2.5">
              <RxListCell
                side="right"
                group={row.right}
                byteDiff={row.byteDiff}
              />
            </td>
          </tr>
        );
      }}
    />
  );
}
