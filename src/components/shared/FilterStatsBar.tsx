import type { ReactNode } from 'react';
import { THEME } from '../../config/theme';

export interface FilterStatCard<T extends string> {
  key: T;
  label: string;
  count: number;
  dotClass: string;
}

interface FilterStatsBarProps<T extends string> {
  cards: FilterStatCard<T>[];
  activeKey: NoInfer<T>;
  onSelect: (key: NoInfer<T>) => void;
  gridClassName?: string;
  leftToolbar?: ReactNode;
  rightToolbar?: ReactNode;
  bottomToolbar?: ReactNode;
}

/**
 * Shared clickable statistics & filter bar used across TX/RX Diff, Batch Folder, and Detail views.
 */
export function FilterStatsBar<T extends string>({
  cards,
  activeKey,
  onSelect,
  gridClassName = 'grid-cols-2 md:grid-cols-3 xl:grid-cols-6',
  leftToolbar,
  rightToolbar,
  bottomToolbar,
}: FilterStatsBarProps<T>) {
  return (
    <section className={`flex flex-col gap-3 p-3 ${THEME.surface.card}`}>
      <div className={`grid gap-2 ${gridClassName}`}>
        {cards.map((card) => {
          const isActive = activeKey === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => onSelect(card.key)}
              className={`flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-left transition ${
                isActive ? THEME.button.activeFilter : THEME.button.inactiveFilterCard
              }`}
            >
              <span className={`flex items-center gap-2 ${THEME.typography.bodyMedium}`}>
                <span
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    isActive && card.key === 'ALL' ? 'bg-white' : card.dotClass
                  }`}
                />
                {card.label}
              </span>
              <span className={`ml-2 ${THEME.typography.statCount}`}>
                {card.count.toLocaleString()}
              </span>
            </button>
          );
        })}
      </div>

      {(leftToolbar || rightToolbar) && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 pt-2.5 ${THEME.border.subtleTop}`}
        >
          <div>{leftToolbar}</div>
          <div>{rightToolbar}</div>
        </div>
      )}

      {bottomToolbar && (
        <div className={`pt-2.5 ${THEME.border.subtleTop}`}>{bottomToolbar}</div>
      )}
    </section>
  );
}
