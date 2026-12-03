import { Download, FileText, FlaskConical, Trash2 } from 'lucide-react';

interface HeaderProps {
  hasData: boolean;
  hasRows: boolean;
  onLoadSample: () => void;
  onClearAll: () => void;
  onExportMarkdown: () => void;
  onExportCsv: () => void;
}

export function Header({
  hasData,
  hasRows,
  onLoadSample,
  onClearAll,
  onExportMarkdown,
  onExportCsv,
}: HeaderProps) {
  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 font-mono text-xs font-bold tracking-tight text-white">
            TX/RX
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-900 sm:text-lg">
              TX-RX Diff Tool
            </h1>
            <p className="text-xs text-slate-500">
              So sánh kết quả RX theo từng cặp TX
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onLoadSample}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            Nạp log mẫu
          </button>

          <button
            type="button"
            onClick={onClearAll}
            disabled={!hasData}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Xóa tất cả
          </button>

          <div className="h-5 w-px bg-slate-200" aria-hidden="true" />

          <div className="inline-flex rounded-md shadow-xs" role="group" aria-label="Export report">
            <button
              type="button"
              onClick={onExportMarkdown}
              disabled={!hasRows}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-l-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              title="Tải báo cáo định dạng Markdown (.md)"
            >
              <FileText className="h-3.5 w-3.5 text-slate-500" />
              Export Markdown
            </button>
            <button
              type="button"
              onClick={onExportCsv}
              disabled={!hasRows}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-r-md border border-l-0 border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
              title="Tải báo cáo định dạng CSV (.csv)"
            >
              <Download className="h-3.5 w-3.5 text-slate-500" />
              CSV
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
