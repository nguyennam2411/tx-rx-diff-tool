import type { ReactNode } from 'react';
import { THEME } from '../../../../config/theme';

interface DetailToolbarProps {
  summary: ReactNode;
  toggleLabel: string;
  isToggled: boolean;
  onToggle: () => void;
  activeClassName?: string;
}

/**
 * Shared summary + filter toggle toolbar used inside detail modal views.
 */
export function DetailToolbar({
  summary,
  toggleLabel,
  isToggled,
  onToggle,
  activeClassName = THEME.button.activeFilter,
}: DetailToolbarProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${THEME.typography.body} ${THEME.surface.cardMuted}`}
    >
      <div>{summary}</div>

      <button
        type="button"
        onClick={onToggle}
        className={`cursor-pointer rounded border px-2.5 py-1 transition ${THEME.typography.button} ${
          isToggled ? activeClassName : THEME.button.inactiveToggle
        }`}
      >
        {toggleLabel}
      </button>
    </div>
  );
}
