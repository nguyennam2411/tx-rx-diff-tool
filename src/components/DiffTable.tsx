import { Check, ChevronLeft, ChevronRight, Copy, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import type { CompareStatus, MergedTxRow } from '../types/log';
import { formatHexBytes } from '../utils/hex';
import { RxListCell } from './RxListCell';

const PAGE_SIZE = 100;

interface DiffTableProps {
  rows: MergedTxRow[];
  totalRowsCount: number;
  hasInput: boolean;
  onResetFilters: () => void;
  onLoadSample: () => void;
}

function getStatusBadge(status: CompareStatus): {
  label: string;
  badgeClass: string;
  rowTintClass: string;
} {
  switch (status) {
    case 'MATCH':
      return {
        label: 'MATCH',
        badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
        rowTintClass: 'hover:bg-slate-50/80',
      };
    case 'DIFF':
      return {
        label: 'DIFF',
        badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
        rowTintClass: 'bg-rose-50/20 hover:bg-rose-50/40',
      };
    case 'MULTI_VARIANT':
      return {
        label: 'ĐA BIẾN THỂ RX',
        badgeClass: 'border-amber-300 bg-amber-50 text-amber-800',
        rowTintClass: 'bg-amber-50/20 hover:bg-amber-50/40',
      };
    case 'ONLY_LEFT':
      return {
        label: 'ONLY LEFT',
        badgeClass: 'border-orange-200 bg-orange-50 text-orange-800',
        rowTintClass: 'bg-orange-50/15 hover:bg-orange-50/35',
      };
    case 'ONLY_RIGHT':
      return {
        label: 'ONLY RIGHT',
        badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
        rowTintClass: 'bg-sky-50/15 hover:bg-sky-50/35',
      };
  }
}

function formatLineNumbers(lines: number[]): string {
  if (lines.length === 0) {
    return '—';
  }
  if (lines.length <= 4) {
    return lines.join(', ');
  }
  return `${lines.slice(0, 4).join(', ')} +${lines.length - 4}`;
}

function CopyTxButton({ tx }: { tx: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(tx);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500 opacity-80 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 group-hover/tx:opacity-100"
      title="Copy chuỗi hex TX"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-600" />
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

export function DiffTable({
  rows,
  totalRowsCount,
  hasInput,
  onResetFilters,
  onLoadSample,
}: DiffTableProps) {
  const [page, setPage] = useState(1);
  const [prevRows, setPrevRows] = useState(rows);

  if (rows !== prevRows) {
    setPrevRows(rows);
    setPage(1);
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageRows = rows.slice(startIdx, startIdx + PAGE_SIZE);

  if (!hasInput) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
        <p className="text-sm font-medium text-slate-700">
          Dán nội dung log hoặc kéo thả file <code className="font-mono text-xs text-slate-900">.log</code> / <code className="font-mono text-xs text-slate-900">.txt</code> vào 2 khung phía trên để bắt đầu đối chiếu.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Hoặc dùng dữ liệu có sẵn để xem nhanh cách tool so sánh byte-by-byte cho cặp đơn biến thể và liệt kê đầy đủ đa biến thể RX.
        </p>
        <button
          type="button"
          onClick={onLoadSample}
          className="mt-4 cursor-pointer rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800"
        >
          Nạp log mẫu ngay
        </button>
      </div>
    );
  }

  if (totalRowsCount === 0) {
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-6 py-10 text-center">
        <p className="text-sm font-medium text-amber-900">
          Không tìm thấy dòng <code className="font-mono text-xs">TX: ...</code> nào trong dữ liệu đã nhập.
        </p>
        <p className="mt-1 text-xs text-amber-700">
          Kiểm tra lại định dạng log đầu vào.
        </p>
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border border-slate-200 bg-white px-6 py-12 text-center">
        <p className="text-sm font-medium text-slate-700">
          Không có lệnh TX nào khớp với bộ lọc hiện tại.
        </p>
        <button
          type="button"
          onClick={onResetFilters}
          className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Đặt lại bộ lọc
        </button>
      </div>
    );
  }

  return (
    <section className="overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs">
      {/* Table viewport with sticky header */}
      <div className="max-h-[70vh] overflow-auto">
        <table className="w-full table-fixed border-collapse text-left">
          <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-100/95 backdrop-blur-xs">
            <tr className="text-[11px] font-semibold tracking-wider text-slate-600 uppercase">
              <th className="w-[28%] border-r border-slate-200 px-3 py-2.5">
                TX COMMAND
              </th>
              <th className="w-[36%] border-r border-slate-200 px-3 py-2.5">
                RX — TOOL A
              </th>
              <th className="w-[36%] px-3 py-2.5">
                RX — TOOL B
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {pageRows.map((row, rowIndex) => {
              const statusMeta = getStatusBadge(row.status);
              const leftCount = row.left?.count ?? 0;
              const rightCount = row.right?.count ?? 0;

              return (
                <tr key={row.id} className={`align-top transition-colors ${statusMeta.rowTintClass}`}>
                  {/* Column 1: TX COMMAND */}
                  <td className="group/tx border-r border-slate-200 px-3 py-2.5">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] text-slate-400">
                            #{startIdx + rowIndex + 1}
                          </span>
                          <span
                            className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-bold ${statusMeta.badgeClass}`}
                          >
                            {statusMeta.label}
                          </span>
                        </div>

                        <CopyTxButton tx={row.tx} />
                      </div>

                      <div className="font-mono text-xs leading-relaxed font-medium text-slate-900 break-all">
                        {formatHexBytes(row.tx)}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-slate-700">
                          A: x{leftCount} | B: x{rightCount}
                        </span>
                        {row.left && (
                          <span title={`Dòng gốc Tool A: ${row.left.lineNumbers.join(', ')}`}>
                            Line A: {formatLineNumbers(row.left.lineNumbers)}
                          </span>
                        )}
                        {row.right && (
                          <span title={`Dòng gốc Tool B: ${row.right.lineNumbers.join(', ')}`}>
                            Line B: {formatLineNumbers(row.right.lineNumbers)}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>

                  {/* Column 2: RX — TOOL A */}
                  <td className="border-r border-slate-200 px-3 py-2.5">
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
            })}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
        <span>
          Hiển thị{' '}
          <strong className="font-mono text-slate-900">
            {(startIdx + 1).toLocaleString()}–{Math.min(startIdx + PAGE_SIZE, rows.length).toLocaleString()}
          </strong>{' '}
          trên tổng số <strong className="font-mono text-slate-900">{rows.length.toLocaleString()}</strong> lệnh TX
        </span>

        {totalPages > 1 && (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Trước
            </button>
            <span className="px-2 font-mono text-xs text-slate-700">
              Trang {safePage} / {totalPages}
            </span>
            <button
              type="button"
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Sau
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
