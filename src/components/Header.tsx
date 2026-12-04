import { Download, FileText, FolderGit2, Layers, Trash2 } from 'lucide-react';
import { LABELS } from '../config/labels';
import { THEME } from '../config/theme';

export type AppTab = 'single' | 'folder';

interface HeaderProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
  hasData: boolean;
  hasRows: boolean;
  onClearAll: () => void;
  onExportMarkdown: () => void;
  onExportCsv: () => void;
}

export function Header({
  activeTab,
  onTabChange,
  hasData,
  hasRows,
  onClearAll,
  onExportMarkdown,
  onExportCsv,
}: HeaderProps) {
  const isFolderTab = activeTab === 'folder';

  return (
    <header className={THEME.surface.header}>
      <div
        className={`${THEME.layout.container} flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 xl:flex-nowrap`}
      >
        {/* Brand + Title */}
        <div className="flex min-w-0 items-center gap-3">
          <div className={`flex h-9 w-9 shrink-0 items-center justify-center ${THEME.surface.logoBox}`}>
            {LABELS.app.logoText}
          </div>
          <div className="min-w-0">
            <h1 className={THEME.typography.appTitle}>{LABELS.app.title}</h1>
            <p className={`truncate ${THEME.typography.bodyMuted}`}>
              {isFolderTab ? LABELS.app.subtitles.folder : LABELS.app.subtitles.single}
            </p>
          </div>
        </div>

        {/* 2-Tab Mode Switcher */}
        <nav
          aria-label={LABELS.app.modeAriaLabel}
          className={`inline-flex shrink-0 ${THEME.button.tabGroup}`}
        >
          <button
            type="button"
            onClick={() => onTabChange('single')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 whitespace-nowrap transition ${THEME.typography.button} ${
              !isFolderTab ? THEME.button.tabActive : THEME.button.tabInactive
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            {LABELS.app.tabs.single}
          </button>
          <button
            type="button"
            onClick={() => onTabChange('folder')}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-md px-3 py-1.5 whitespace-nowrap transition ${THEME.typography.button} ${
              isFolderTab ? THEME.button.tabActive : THEME.button.tabInactive
            }`}
          >
            <FolderGit2 className="h-3.5 w-3.5" />
            {LABELS.app.tabs.folder}
          </button>
        </nav>

        {/* Actions */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onClearAll}
            disabled={!hasData}
            className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${THEME.typography.button} ${THEME.button.secondaryLight}`}
          >
            <Trash2 className="h-3.5 w-3.5" />
            {LABELS.app.actions.clearAll}
          </button>

          <div className="h-5 w-px bg-slate-200" aria-hidden="true" />

          <div
            className="inline-flex rounded-md shadow-xs"
            role="group"
            aria-label={LABELS.app.actions.exportGroupAria}
          >
            <button
              type="button"
              onClick={onExportMarkdown}
              disabled={!hasRows}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${THEME.typography.button} ${THEME.button.exportLeft}`}
              title={
                isFolderTab
                  ? LABELS.app.actions.exportFolderMdTitle
                  : LABELS.app.actions.exportSingleMdTitle
              }
            >
              <FileText className="h-3.5 w-3.5 text-slate-500" />
              {LABELS.app.actions.exportMarkdown}
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              disabled={!hasRows}
              className={`inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45 ${THEME.typography.button} ${THEME.button.exportRight}`}
              title={
                isFolderTab
                  ? LABELS.app.actions.exportFolderCsvTitle
                  : LABELS.app.actions.exportSingleCsvTitle
              }
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              {LABELS.app.actions.exportCsv}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
