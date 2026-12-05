import { useState } from 'react';
import { THEME } from './config/theme';
import { Header } from './components/Header';
import type { AppTab } from './components/Header';
import { FolderReportTable } from './features/folderDiff/components/FolderReportTable';
import { FolderUploadZone } from './features/folderDiff/components/FolderUploadZone';
import { PairDetailModal } from './features/folderDiff/components/PairDetailModal';
import {
  exportFolderReportToCsv,
  exportFolderReportToMarkdown,
} from './features/folderDiff/core/folderReportBuilder';
import { useFolderDiff } from './features/folderDiff/hooks/useFolderDiff';
import { DiffTable } from './features/txRxDiff/components/DiffTable';
import { LogInputPanel } from './features/txRxDiff/components/LogInputPanel';
import { StatsFilterBar } from './features/txRxDiff/components/StatsFilterBar';
import { exportToCsv, exportToMarkdown } from './features/txRxDiff/core/exporter';
import { useLogDiff } from './features/txRxDiff/hooks/useLogDiff';

export function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('single');

  const single = useLogDiff();
  const folder = useFolderDiff();

  const hasSingleData = Boolean(
    single.leftLogText.trim() || single.rightLogText.trim(),
  );
  const isFolderTab = activeTab === 'folder';

  const handleTabChange = (nextTab: AppTab) => {
    setActiveTab(nextTab);
    single.clearFocusRequest();
  };

  return (
    <div className={THEME.layout.appBg}>
      <Header
        activeTab={activeTab}
        onTabChange={handleTabChange}
        hasData={isFolderTab ? folder.hasFolderData : hasSingleData}
        hasRows={
          isFolderTab
            ? Boolean(folder.folderReport && folder.folderReport.totalPairs > 0)
            : single.filteredRows.length > 0
        }
        onClearAll={isFolderTab ? folder.clearAllFolders : single.clearLogs}
        onExportMarkdown={() => {
          if (isFolderTab) {
            if (folder.folderReport) {
              exportFolderReportToMarkdown(folder.folderReport);
            }
          } else {
            exportToMarkdown(single.filteredRows);
          }
        }}
        onExportCsv={() => {
          if (isFolderTab) {
            if (folder.folderReport) {
              exportFolderReportToCsv(folder.folderReport);
            }
          } else {
            exportToCsv(single.filteredRows);
          }
        }}
      />

      <main className={`${THEME.layout.container} flex flex-col gap-3 px-4 py-4 sm:px-6`}>
        {!isFolderTab ? (
          <>
            <LogInputPanel
              leftLogText={single.leftLogText}
              rightLogText={single.rightLogText}
              leftFileName={single.leftFileName}
              rightFileName={single.rightFileName}
              leftTxCount={single.stats.leftTxCount}
              rightTxCount={single.stats.rightTxCount}
              leftUniqueTxCount={single.stats.leftUniqueTxCount}
              rightUniqueTxCount={single.stats.rightUniqueTxCount}
              onLeftLogChange={single.setLeftLogText}
              onRightLogChange={single.setRightLogText}
              onLeftFileNameChange={single.setLeftFileName}
              onRightFileNameChange={single.setRightFileName}
              onSwapLogs={single.swapLogs}
            />

            <StatsFilterBar
              stats={single.stats}
              statusFilter={single.statusFilter}
              onStatusFilterChange={single.setStatusFilter}
              hideNoData={single.hideNoData}
              onHideNoDataChange={single.setHideNoData}
              keywordSearch={single.keywordSearch}
            />

            <DiffTable
              rows={single.filteredRows}
              totalRowsCount={single.mergedRows.length}
              hasInput={hasSingleData}
              onResetFilters={single.resetFilters}
              trimmedKeyword={single.keywordSearch.trimmedKeyword}
              activeKeywordRowId={single.keywordSearch.activeMatchRowId}
              focusRequest={single.focusRequest}
            />
          </>
        ) : (
          <>
            <FolderUploadZone
              folderNameA={folder.folderNameA}
              folderNameB={folder.folderNameB}
              entriesA={folder.entriesA}
              entriesB={folder.entriesB}
              onFolderALoaded={folder.setFolderA}
              onFolderBLoaded={folder.setFolderB}
              onClearA={folder.clearFolderA}
              onClearB={folder.clearFolderB}
              onSwapFolders={folder.swapFolders}
            />

            <FolderReportTable
              report={folder.folderReport}
              hasAnyFolder={folder.hasFolderData}
              onSelectItem={folder.setSelectedDetailItem}
            />

            <PairDetailModal
              item={folder.selectedDetailItem}
              onClose={() => folder.setSelectedDetailItem(null)}
            />
          </>
        )}
      </main>
    </div>
  );
}

export default App;
