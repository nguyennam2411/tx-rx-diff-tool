import { useState } from 'react';
import { LABELS } from '../../../../config/labels';
import { THEME } from '../../../../config/theme';
import type { TxRxAnalysisDetail } from '../../../../types/folder';
import { DiffTable } from '../../../txRxDiff/components/DiffTable';
import { DetailToolbar } from './DetailToolbar';

export function TxRxDetailView({ detail }: { detail: TxRxAnalysisDetail }) {
  const [onlyDiffs, setOnlyDiffs] = useState(false);

  const visibleRows = onlyDiffs
    ? detail.rows.filter((r) => r.status !== 'MATCH')
    : detail.rows;

  return (
    <div className="space-y-3">
      <DetailToolbar
        summary={
          <div className="flex flex-wrap items-center gap-3 font-mono">
            <span>{LABELS.detailViews.txRx.totalLabel} <strong>{detail.stats.total}</strong></span>
            <span className={THEME.status.MATCH.summaryTextClass}>
              {LABELS.detailViews.txRx.matchLabel} <strong>{detail.stats.match}</strong>
            </span>
            <span className={THEME.status.DIFF.summaryTextClass}>
              {LABELS.detailViews.txRx.diffLabel} <strong>{detail.stats.diff}</strong>
            </span>
            <span className={THEME.status.MULTI_VARIANT.summaryTextClass}>
              {LABELS.detailViews.txRx.multiLabel} <strong>{detail.stats.multiVariant}</strong>
            </span>
            <span className={THEME.status.ONLY_LEFT.summaryTextClass}>
              {LABELS.detailViews.txRx.onlyALabel} <strong>{detail.stats.onlyLeft}</strong>
            </span>
            <span className={THEME.status.ONLY_RIGHT.summaryTextClass}>
              {LABELS.detailViews.txRx.onlyBLabel} <strong>{detail.stats.onlyRight}</strong>
            </span>
          </div>
        }
        toggleLabel={
          onlyDiffs ? LABELS.detailViews.txRx.showAllTx : LABELS.detailViews.txRx.onlyUnmatchedTx
        }
        isToggled={onlyDiffs}
        onToggle={() => setOnlyDiffs((prev) => !prev)}
      />

      <DiffTable
        rows={visibleRows}
        totalRowsCount={detail.rows.length}
        hasInput={true}
        onResetFilters={() => setOnlyDiffs(false)}
      />
    </div>
  );
}
