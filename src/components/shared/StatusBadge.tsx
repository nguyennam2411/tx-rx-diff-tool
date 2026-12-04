import { THEME } from '../../config/theme';
import { getStatusMeta } from './statusMeta';
import type { BadgeStatus } from './statusMeta';

export function StatusBadge({ status }: { status: BadgeStatus }) {
  const meta = getStatusMeta(status);
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-bold ${THEME.typography.microBadge} ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}
