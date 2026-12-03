import { EyeOff } from 'lucide-react';
import type { CompareStatus, LogStats } from '../types/log';

interface StatsFilterBarProps {
  stats: LogStats;
  statusFilter: CompareStatus | 'ALL';
  onStatusFilterChange: (status: CompareStatus | 'ALL') => void;
  hideNoData: boolean;
  onHideNoDataChange: (hide: boolean) => void;
}

interface StatCardConfig {
  key: CompareStatus | 'ALL';
  label: string;
  count: number;
  activeClass: string;
  dotClass: string;
}

export function StatsFilterBar({
  stats,
  statusFilter,
  onStatusFilterChange,
  hideNoData,
  onHideNoDataChange,
}: StatsFilterBarProps) {
  const cards: StatCardConfig[] = [
    {
      key: 'ALL',
      label: 'Tất cả TX',
      count: stats.total,
      activeClass: 'border-slate-900 bg-slate-900 text-white',
      dotClass: 'bg-slate-400',
    },
    {
      key: 'MATCH',
      label: 'Giống nhau (Match)',
      count: stats.match,
      activeClass: 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500/40',
      dotClass: 'bg-emerald-500',
    },
    {
      key: 'DIFF',
      label: 'Khác RX (Diff)',
      count: stats.diff,
      activeClass: 'border-rose-600 bg-rose-50 text-rose-900 ring-1 ring-rose-500/40',
      dotClass: 'bg-rose-500',
    },
    {
      key: 'MULTI_VARIANT',
      label: 'Đa RX (Multi-RX)',
      count: stats.multiVariant,
      activeClass: 'border-amber-600 bg-amber-50 text-amber-950 ring-1 ring-amber-500/40',
      dotClass: 'bg-amber-500',
    },
    {
      key: 'ONLY_LEFT',
      label: 'Chỉ có bên Trái',
      count: stats.onlyLeft,
      activeClass: 'border-orange-600 bg-orange-50 text-orange-900 ring-1 ring-orange-500/40',
      dotClass: 'bg-orange-500',
    },
    {
      key: 'ONLY_RIGHT',
      label: 'Chỉ có bên Phải',
      count: stats.onlyRight,
      activeClass: 'border-sky-600 bg-sky-50 text-sky-900 ring-1 ring-sky-500/40',
      dotClass: 'bg-sky-500',
    },
  ];

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-3">
      {/* Status filter cards */}
      <div className="grid grid-cols-2 gap-2 md:grid-cols-3 xl:grid-cols-6">
        {cards.map((card) => {
          const isActive = statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onStatusFilterChange(card.key)}
              className={`flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-left transition ${isActive
                  ? card.activeClass
                  : 'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70'
                }`}
            >
              <span className="flex items-center gap-2 text-xs font-medium">
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${isActive && card.key === 'ALL' ? 'bg-white' : card.dotClass
                    }`}
                />
                {card.label}
              </span>
              <span className="ml-2 font-mono text-sm font-bold tabular-nums">
                {card.count.toLocaleString()}
              </span>
            </button>
          );
        })}
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-2.5">
        <span className="text-xs text-slate-500">
          Chỉ so sánh byte-by-byte khi cả 2 bên có đúng 1 biến thể RX; nhiều RX được liệt kê đầy đủ
        </span>

        <button
          type="button"
          onClick={() => onHideNoDataChange(!hideNoData)}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition ${hideNoData
              ? 'border-amber-300 bg-amber-50 text-amber-800'
              : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          title="Ẩn các hàng TX mà tất cả phản hồi RX đều là gói rỗng (ea1f0600170200000000) hoặc timeout"
        >
          <EyeOff className="h-3.5 w-3.5" />
          Ẩn No Data ({stats.noData})
        </button>
      </div>
    </section>
  );
}
