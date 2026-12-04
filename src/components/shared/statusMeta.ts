import { LABELS } from '../../config/labels';
import { THEME } from '../../config/theme';

export type BadgeStatus =
  | 'MATCH'
  | 'DIFF'
  | 'MULTI_VARIANT'
  | 'ONLY_LEFT'
  | 'ONLY_RIGHT';

export interface StatusStyleMeta {
  label: string;
  badgeClass: string;
  rowTintClass: string;
  filterDotClass: string;
}

export function getStatusMeta(status: BadgeStatus): StatusStyleMeta {
  return {
    label: LABELS.statusBadges[status],
    ...THEME.status[status],
  };
}

export function createStatusFilterCard<T extends BadgeStatus>(
  key: T,
  label: string,
  count: number,
) {
  return {
    key,
    label,
    count,
    dotClass: THEME.status[key].filterDotClass,
  };
}
