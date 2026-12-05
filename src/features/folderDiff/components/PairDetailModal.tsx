import { X } from 'lucide-react';
import { useEffect } from 'react';
import { StatusBadge } from '../../../components/shared/StatusBadge';
import { LABELS } from '../../../config/labels';
import { THEME } from '../../../config/theme';
import type { FolderCompareItem } from '../../../types/folder';
import { formatLabel } from '../../../utils/format';
import { FullLogDiffView } from './FullLogDiffView';

interface PairDetailModalProps {
  item: FolderCompareItem | null;
  ignoreTimestamp: boolean;
  onToggleIgnoreTimestamp: () => void;
  onClose: () => void;
}

export function PairDetailModal({
  item,
  ignoreTimestamp,
  onToggleIgnoreTimestamp,
  onClose,
}: PairDetailModalProps) {
  useEffect(() => {
    if (!item) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [item, onClose]);

  if (!item) {
    return null;
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${THEME.surface.modalBackdrop}`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={formatLabel(LABELS.folderDiff.modal.titleTemplate, {
          name: item.vehicleName,
        })}
        className={`flex max-h-[92vh] w-full flex-col overflow-hidden ${THEME.layout.modalMaxWidth} ${THEME.surface.modalDialog}`}
        onClick={(event) => event.stopPropagation()}
      >
        <div className={`flex items-start justify-between gap-3 px-5 py-3.5 ${THEME.surface.modalHeader}`}>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className={THEME.typography.modalTitle}>
                {item.vehicleName}
              </h2>
              {item.vin && (
                <span
                  className={`px-2 py-0.5 font-medium ${THEME.typography.codeInline} ${THEME.badge.modalVinPill}`}
                >
                  {item.vin}
                </span>
              )}
              <StatusBadge status={item.status} />
            </div>
            <div className={`flex flex-wrap gap-x-4 gap-y-0.5 ${THEME.typography.codeCompact} text-slate-500`}>
              <span>
                <strong className={THEME.side.left.labelText}>{LABELS.sides.folderA}:</strong>{' '}
                {item.leftFile?.fileName ?? LABELS.sides.empty}
              </span>
              <span>
                <strong className={THEME.side.right.labelText}>{LABELS.sides.folderB}:</strong>{' '}
                {item.rightFile?.fileName ?? LABELS.sides.empty}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-md p-1.5 text-slate-500 transition hover:bg-slate-200 hover:text-slate-800"
            title={LABELS.app.actions.closeModalTitle}
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          <FullLogDiffView
            item={item}
            ignoreTimestamp={ignoreTimestamp}
            onToggleIgnoreTimestamp={onToggleIgnoreTimestamp}
          />
        </div>
      </div>
    </div>
  );
}
