import type { ReactNode } from 'react';
import { THEME } from '../../config/theme';

interface EmptyStateCardProps {
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actionLabel?: string;
  onAction?: () => void;
}

/**
 * Shared dashed empty-state card for consistent spacing and styling across tabs.
 */
export function EmptyStateCard({
  icon,
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateCardProps) {
  return (
    <div
      className={`flex flex-col items-center justify-center px-6 py-14 text-center ${THEME.surface.emptyDashed}`}
    >
      {icon && <div className="mb-2 text-slate-400">{icon}</div>}
      <p className={THEME.typography.emptyTitle}>{title}</p>
      {description && (
        <p className={`mt-1 ${THEME.typography.bodyMuted}`}>{description}</p>
      )}
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className={`mt-4 cursor-pointer px-4 py-2 ${THEME.typography.button} ${THEME.button.primary}`}
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
