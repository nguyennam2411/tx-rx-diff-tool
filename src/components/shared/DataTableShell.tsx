import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { LABELS } from '../../config/labels';
import { THEME } from '../../config/theme';
import { formatLabel } from '../../utils/format';

export interface TableFocusRequest {
  index: number;
  nonce: number;
}

interface DataTableShellProps<T> {
  items: T[];
  itemLabel: string;
  pageSize?: number;
  tableClassName?: string;
  headerRow: ReactNode;
  renderRow: (item: T, absoluteIndex: number) => ReactNode;
  emptyFilterMessage?: string;
  onResetFilters?: () => void;
  focusRequest?: TableFocusRequest | null;
}

/**
 * Shared sticky-header table container with column-bordered styling,
 * empty-filter reset card, and pagination footer used by both Tab 1 and Tab 2.
 */
export function DataTableShell<T>({
  items,
  itemLabel,
  pageSize = THEME.layout.defaultPageSize,
  tableClassName = 'w-full table-fixed border-collapse text-left',
  headerRow,
  renderRow,
  emptyFilterMessage = LABELS.pagination.defaultEmptyFilter,
  onResetFilters,
  focusRequest = null,
}: DataTableShellProps<T>) {
  const [page, setPage] = useState(1);
  const [prevItems, setPrevItems] = useState(items);
  const [prevFocusRequest, setPrevFocusRequest] = useState<TableFocusRequest | null>(null);
  const tbodyRef = useRef<HTMLTableSectionElement>(null);
  const lastScrolledNonceRef = useRef<number | null>(null);

  if (items !== prevItems) {
    setPrevItems(items);
    setPage(1);
  }

  if (focusRequest !== prevFocusRequest) {
    setPrevFocusRequest(focusRequest);
    if (focusRequest && focusRequest.index >= 0 && focusRequest.index < items.length) {
      const targetPage = Math.floor(focusRequest.index / pageSize) + 1;
      setPage(targetPage);
    }
  }

  const totalPages = Math.max(1, Math.ceil(items.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;

  useEffect(() => {
    if (
      !focusRequest ||
      focusRequest.nonce === lastScrolledNonceRef.current ||
      focusRequest.index < 0 ||
      focusRequest.index >= items.length
    ) {
      return;
    }
    const targetPage = Math.floor(focusRequest.index / pageSize) + 1;
    if (safePage !== targetPage) {
      return;
    }
    const relativeIdx = focusRequest.index - startIdx;
    const rowEl = tbodyRef.current?.children.item(relativeIdx) as HTMLElement | null;
    if (rowEl) {
      lastScrolledNonceRef.current = focusRequest.nonce;
      rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [focusRequest, items.length, pageSize, safePage, startIdx]);

  if (items.length === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center px-6 py-12 text-center ${THEME.surface.card}`}
      >
        <p className={THEME.typography.emptyTitle}>{emptyFilterMessage}</p>
        {onResetFilters && (
          <button
            type="button"
            onClick={onResetFilters}
            className={`mt-3 inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 ${THEME.typography.button} ${THEME.button.secondary}`}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {LABELS.app.actions.resetFilters}
          </button>
        )}
      </div>
    );
  }

  const pageItems = items.slice(startIdx, startIdx + pageSize);

  return (
    <section className={THEME.surface.tableShell}>
      <div className="max-h-[70vh] overflow-auto">
        <table className={tableClassName}>
          <thead className={THEME.surface.tableStickyHead}>
            <tr className={THEME.typography.tableHeader}>{headerRow}</tr>
          </thead>
          <tbody ref={tbodyRef} className={THEME.border.dividerY}>
            {pageItems.map((item, idx) => renderRow(item, startIdx + idx))}
          </tbody>
        </table>
      </div>

      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${THEME.surface.tableFooter}`}
      >
        <span>
          {LABELS.pagination.showingPrefix}{' '}
          <strong className="font-mono text-slate-900">
            {(startIdx + 1).toLocaleString()}
            {LABELS.pagination.rangeDash}
            {Math.min(startIdx + pageSize, items.length).toLocaleString()}
          </strong>{' '}
          {LABELS.pagination.ofTotalText}{' '}
          <strong className="font-mono text-slate-900">
            {items.length.toLocaleString()}
          </strong>{' '}
          {itemLabel}
        </span>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className={`inline-flex cursor-pointer items-center gap-1 px-2 py-1 disabled:cursor-not-allowed disabled:opacity-45 ${THEME.typography.button} ${THEME.button.compactOutline}`}
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              {LABELS.pagination.prev}
            </button>
            <span className={`px-2 ${THEME.typography.codeInline} text-slate-700`}>
              {formatLabel(LABELS.pagination.pageStatusTemplate, {
                page: safePage,
                total: totalPages,
              })}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className={`inline-flex cursor-pointer items-center gap-1 px-2 py-1 disabled:cursor-not-allowed disabled:opacity-45 ${THEME.typography.button} ${THEME.button.compactOutline}`}
            >
              {LABELS.pagination.next}
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
