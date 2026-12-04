import { useState } from 'react';
import { DataTableShell } from '../../../../components/shared/DataTableShell';
import { LABELS } from '../../../../config/labels';
import { THEME } from '../../../../config/theme';
import type { GeneralAnalysisDetail } from '../../../../types/folder';
import { DetailToolbar } from './DetailToolbar';

export function GeneralDetailView({ detail }: { detail: GeneralAnalysisDetail }) {
  const [onlyChanged, setOnlyChanged] = useState(detail.changedLinesCount > 0);
  const rows = onlyChanged
    ? detail.lineDiffs.filter((d) => d.status !== 'SAME')
    : detail.lineDiffs;

  return (
    <div className="space-y-3">
      <DetailToolbar
        summary={
          <span>
            {LABELS.detailViews.general.summaryPrefix} <strong>{detail.totalLinesA}</strong> {LABELS.detailViews.general.summaryMiddle} <strong>{detail.totalLinesB}</strong> {LABELS.detailViews.general.summaryDiffLabel} <strong className={THEME.diff.accentCountText}>{detail.changedLinesCount}</strong> {LABELS.detailViews.general.summaryLineUnit}
          </span>
        }
        toggleLabel={
          onlyChanged
            ? LABELS.detailViews.general.showAllLines
            : LABELS.detailViews.general.onlyChangedLines
        }
        isToggled={onlyChanged}
        onToggle={() => setOnlyChanged((prev) => !prev)}
      />

      <DataTableShell
        items={rows}
        itemLabel={LABELS.detailViews.general.rowUnit}
        pageSize={THEME.layout.generalDetailPageSize}
        tableClassName={`w-full table-fixed border-collapse text-left ${THEME.typography.codeInline}`}
        emptyFilterMessage={LABELS.detailViews.general.emptyDiff}
        onResetFilters={onlyChanged ? () => setOnlyChanged(false) : undefined}
        headerRow={
          <>
            <th className={`w-16 px-2 py-2 ${THEME.border.cellRight}`}>
              {LABELS.detailViews.general.columns.lineA}
            </th>
            <th className={`px-3 py-2 ${THEME.border.cellRight}`}>
              {LABELS.detailViews.general.columns.contentA}
            </th>
            <th className={`w-16 px-2 py-2 ${THEME.border.cellRight}`}>
              {LABELS.detailViews.general.columns.lineB}
            </th>
            <th className="px-3 py-2">
              {LABELS.detailViews.general.columns.contentB}
            </th>
          </>
        }
        renderRow={(line, idx) => {
          const isDiff = line.status !== 'SAME';
          return (
            <tr key={idx} className={isDiff ? THEME.diff.rowBg : ''}>
              <td className={`px-2 py-1.5 text-slate-400 ${THEME.border.cellRight}`}>
                {line.lineNumberA ?? LABELS.sides.empty}
              </td>
              <td
                className={`px-3 py-1.5 break-all ${THEME.border.cellRight} ${
                  line.status === 'DIFF' || line.status === 'ONLY_A'
                    ? THEME.side.left.diffLineBg
                    : 'text-slate-700'
                }`}
              >
                {line.textA ?? LABELS.sides.empty}
              </td>
              <td className={`px-2 py-1.5 text-slate-400 ${THEME.border.cellRight}`}>
                {line.lineNumberB ?? LABELS.sides.empty}
              </td>
              <td
                className={`px-3 py-1.5 break-all ${
                  line.status === 'DIFF' || line.status === 'ONLY_B'
                    ? THEME.side.right.diffLineBg
                    : 'text-slate-700'
                }`}
              >
                {line.textB ?? LABELS.sides.empty}
              </td>
            </tr>
          );
        }}
      />
    </div>
  );
}
