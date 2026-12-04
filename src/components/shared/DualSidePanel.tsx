import { ArrowLeftRight, ChevronDown, ChevronUp, X } from 'lucide-react';
import { useRef, useState } from 'react';
import type { DragEvent, ReactNode } from 'react';
import { LABELS } from '../../config/labels';
import { THEME } from '../../config/theme';

interface SidePanelCardProps {
  title: string;
  accentClass: string;
  selectedName?: string;
  selectedIcon?: ReactNode;
  emptyStatusText: string;
  metaText: string;
  pickLabel: string;
  pickIcon: ReactNode;
  pickDisabled?: boolean;
  accept?: string;
  multiple?: boolean;
  inputExtraAttrs?: Record<string, string>;
  onSelectFiles: (files: FileList) => void;
  hasContent: boolean;
  onClear: () => void;
  clearTitle?: string;
  dropMessage?: string;
  children: ReactNode;
}

/**
 * Reusable side card shared by Single-File LogInputPanel and Batch FolderUploadZone.
 * Handles file/folder picker button, selected source pill, drag-and-drop overlay,
 * and clear button in one place.
 */
export function SidePanelCard({
  title,
  accentClass,
  selectedName,
  selectedIcon,
  emptyStatusText,
  metaText,
  pickLabel,
  pickIcon,
  pickDisabled = false,
  accept,
  multiple = false,
  inputExtraAttrs,
  onSelectFiles,
  hasContent,
  onClear,
  clearTitle = LABELS.app.actions.defaultClearTitle,
  dropMessage = LABELS.app.actions.defaultDropMessage,
  children,
}: SidePanelCardProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);

    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      onSelectFiles(event.dataTransfer.files);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleClear = () => {
    if (inputRef.current) {
      inputRef.current.value = '';
    }
    onClear();
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`flex flex-col rounded-lg border bg-white transition ${
        isDragging ? THEME.input.dropzoneActiveCard : 'border-slate-200'
      }`}
    >
      <div
        className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${THEME.border.subtleBottom}`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${accentClass}`} />
          <span className={THEME.typography.sectionTitle}>{title}</span>
          {selectedName ? (
            <span
              className={`inline-flex max-w-[180px] items-center gap-1 truncate rounded bg-slate-100 px-1.5 py-0.5 text-slate-600 ${THEME.typography.codeCompact}`}
              title={selectedName}
            >
              {selectedIcon}
              <span className="truncate">{selectedName}</span>
            </span>
          ) : (
            <span className={`${THEME.typography.bodySmall} text-slate-400`}>
              {emptyStatusText}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className={`${THEME.typography.codeCompact} text-slate-500`}>
            {metaText}
          </span>

          <input
            ref={inputRef}
            type="file"
            accept={accept}
            multiple={multiple}
            {...inputExtraAttrs}
            className="hidden"
            onChange={(event) => {
              if (event.target.files && event.target.files.length > 0) {
                onSelectFiles(event.target.files);
              }
            }}
          />

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={pickDisabled}
            className={`inline-flex cursor-pointer items-center gap-1 px-2 py-1 font-medium disabled:opacity-50 ${THEME.typography.bodySmall} ${THEME.button.compactAction}`}
          >
            {pickIcon}
            {pickLabel}
          </button>

          {hasContent && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex cursor-pointer items-center rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              title={clearTitle}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="relative">
        {children}
        {isDragging && (
          <div
            className={`pointer-events-none absolute inset-0 flex items-center justify-center rounded-b-lg ${THEME.input.dropzoneOverlay}`}
          >
            <span
              className={`rounded-md border px-3 py-1.5 shadow-xs ${THEME.typography.button} ${THEME.input.dropzonePill}`}
            >
              {dropMessage}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

interface DualSidePanelProps {
  collapseLabel: string;
  expandLabel: string;
  swapTitle: string;
  canSwap: boolean;
  onSwap: () => void;
  leftCard: ReactNode;
  rightCard: ReactNode;
}

/**
 * Shared 2-column collapsible input container with Swap A <-> B control.
 */
export function DualSidePanel({
  collapseLabel,
  expandLabel,
  swapTitle,
  canSwap,
  onSwap,
  leftCard,
  rightCard,
}: DualSidePanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsCollapsed((prev) => !prev)}
          className={`inline-flex cursor-pointer items-center gap-1.5 ${THEME.typography.button} ${THEME.button.ghostLink}`}
        >
          {isCollapsed ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
          {isCollapsed ? expandLabel : collapseLabel}
        </button>

        <button
          type="button"
          onClick={onSwap}
          disabled={!canSwap}
          className={`inline-flex cursor-pointer items-center gap-1 px-2.5 py-1 font-medium text-slate-600 disabled:cursor-not-allowed disabled:opacity-45 ${THEME.typography.bodySmall} ${THEME.button.compactOutline}`}
          title={swapTitle}
        >
          <ArrowLeftRight className="h-3 w-3" />
          {LABELS.app.actions.swapSides}
        </button>
      </div>

      {!isCollapsed && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {leftCard}
          {rightCard}
        </div>
      )}
    </section>
  );
}
