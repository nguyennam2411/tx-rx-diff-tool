import { FileText, FolderOpen } from 'lucide-react';
import { useState } from 'react';
import { DualSidePanel, SidePanelCard } from '../../../components/shared/DualSidePanel';
import { LABELS } from '../../../config/labels';
import { THEME } from '../../../config/theme';
import type { FolderFileEntry } from '../../../types/folder';
import { formatLabel } from '../../../utils/format';
import { readFolderFiles } from '../core/fileMatcher';

interface FolderSlotProps {
  title: string;
  accentClass: string;
  folderName: string;
  entries: FolderFileEntry[];
  onFolderLoaded: (folderName: string, entries: FolderFileEntry[]) => void;
  onClear: () => void;
}

const FOLDER_INPUT_ATTRS = {
  webkitdirectory: '',
  directory: '',
} as Record<string, string>;

function FolderSlot({
  title,
  accentClass,
  folderName,
  entries,
  onFolderLoaded,
  onClear,
}: FolderSlotProps) {
  const [isLoading, setIsLoading] = useState(false);

  const handleFiles = async (fileList: FileList) => {
    if (fileList.length === 0) {
      return;
    }
    setIsLoading(true);
    try {
      const result = await readFolderFiles(fileList);
      onFolderLoaded(result.folderName, result.entries);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SidePanelCard
      title={title}
      accentClass={accentClass}
      selectedName={folderName || undefined}
      selectedIcon={<FolderOpen className="h-3 w-3 shrink-0 text-slate-400" />}
      emptyStatusText={LABELS.folderDiff.emptyStatus}
      metaText={formatLabel(LABELS.folderDiff.metaTemplate, {
        count: entries.length.toLocaleString(),
      })}
      pickLabel={isLoading ? LABELS.folderDiff.readingFolder : LABELS.folderDiff.pickFolder}
      pickIcon={<FolderOpen className="h-3 w-3" />}
      pickDisabled={isLoading}
      multiple={true}
      inputExtraAttrs={FOLDER_INPUT_ATTRS}
      onSelectFiles={(files) => void handleFiles(files)}
      hasContent={Boolean(folderName || entries.length > 0)}
      onClear={onClear}
      clearTitle={LABELS.folderDiff.clearFolderTitle}
      dropMessage={LABELS.folderDiff.dropMessage}
    >
      <div className="flex h-48 min-h-32 overflow-hidden rounded-b-lg bg-slate-50/40">
        {entries.length === 0 ? (
          <div className={`flex h-full w-full items-start justify-start px-3 pt-2.5 text-left ${THEME.typography.bodyFaint}`}>
            {LABELS.folderDiff.dropzoneEmptyHint}
          </div>
        ) : (
          <div className="flex h-full w-full overflow-y-auto">
            <div
              aria-hidden="true"
              className={`pt-2 pr-2 pb-2 pl-2.5 leading-6 ${THEME.input.gutter}`}
            >
              {entries.map((entry, idx) => (
                <div key={entry.relativePath}>{idx + 1}</div>
              ))}
            </div>
            <div className={`flex-1 bg-white/70 pt-2 pb-2 ${THEME.border.subtleDividerY}`}>
              {entries.map((entry) => (
                <div
                  key={entry.relativePath}
                  className={`flex h-6 items-center justify-between gap-2 px-3 ${THEME.typography.body}`}
                >
                  <span className={`flex min-w-0 items-center gap-1.5 ${THEME.typography.codeInline} text-slate-700`}>
                    <FileText className="h-3 w-3 shrink-0 text-slate-400" />
                    <span className="truncate" title={entry.fileName}>
                      {entry.fileName}
                    </span>
                  </span>
                  {entry.vin && (
                    <span
                      className={`shrink-0 px-1.5 py-0.5 text-slate-600 ${THEME.typography.codeMicro} ${THEME.badge.vinPill}`}
                    >
                      {entry.vin}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </SidePanelCard>
  );
}

interface FolderUploadZoneProps {
  folderNameA: string;
  folderNameB: string;
  entriesA: FolderFileEntry[];
  entriesB: FolderFileEntry[];
  onFolderALoaded: (folderName: string, entries: FolderFileEntry[]) => void;
  onFolderBLoaded: (folderName: string, entries: FolderFileEntry[]) => void;
  onClearA: () => void;
  onClearB: () => void;
  onSwapFolders: () => void;
}

export function FolderUploadZone({
  folderNameA,
  folderNameB,
  entriesA,
  entriesB,
  onFolderALoaded,
  onFolderBLoaded,
  onClearA,
  onClearB,
  onSwapFolders,
}: FolderUploadZoneProps) {
  return (
    <DualSidePanel
      collapseLabel={LABELS.folderDiff.panelCollapse}
      expandLabel={LABELS.folderDiff.panelExpand}
      swapTitle={LABELS.folderDiff.swapTitle}
      canSwap={entriesA.length > 0 || entriesB.length > 0}
      onSwap={onSwapFolders}
      leftCard={
        <FolderSlot
          title={LABELS.sides.folderACol}
          accentClass={THEME.side.left.dot}
          folderName={folderNameA}
          entries={entriesA}
          onFolderLoaded={onFolderALoaded}
          onClear={onClearA}
        />
      }
      rightCard={
        <FolderSlot
          title={LABELS.sides.folderBCol}
          accentClass={THEME.side.right.dot}
          folderName={folderNameB}
          entries={entriesB}
          onFolderLoaded={onFolderBLoaded}
          onClear={onClearB}
        />
      }
    />
  );
}
