import { ArrowLeftRight, ChevronDown, ChevronUp, FileCode2, Upload, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { DragEvent, UIEvent } from 'react';

interface SingleLogBoxProps {
  title: string;
  accentClass: string;
  text: string;
  fileName: string;
  txCount: number;
  uniqueTxCount: number;
  onTextChange: (value: string) => void;
  onFileNameChange: (name: string) => void;
}

function countLines(text: string): number {
  if (!text) {
    return 0;
  }
  return text.split(/\r?\n/).length;
}

function SingleLogBox({
  title,
  accentClass,
  text,
  fileName,
  txCount,
  uniqueTxCount,
  onTextChange,
  onFileNameChange,
}: SingleLogBoxProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);

  const lineCount = countLines(text);
  const displayLineCount = Math.max(1, lineCount);

  const lineNumbersText = useMemo(() => {
    const lines = new Array<string>(displayLineCount);
    for (let i = 0; i < displayLineCount; i++) {
      lines[i] = String(i + 1);
    }
    return lines.join('\n');
  }, [displayLineCount]);

  const handleTextareaScroll = (event: UIEvent<HTMLTextAreaElement>) => {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = event.currentTarget.scrollTop;
    }
  };

  const handleFile = async (file: File) => {
    const content = await file.text();
    onTextChange(content);
    onFileNameChange(file.name);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);

    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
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

  const handleClearSide = () => {
    onTextChange('');
    onFileNameChange('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      className={`flex flex-col rounded-lg border bg-white transition ${isDragging
          ? 'border-indigo-500 ring-2 ring-indigo-200'
          : 'border-slate-200'
        }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${accentClass}`} />
          <span className="text-xs font-semibold text-slate-800">{title}</span>
          {fileName ? (
            <span
              className="inline-flex max-w-[180px] items-center gap-1 truncate rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600"
              title={fileName}
            >
              <FileCode2 className="h-3 w-3 shrink-0 text-slate-400" />
              <span className="truncate">{fileName}</span>
            </span>
          ) : (
            <span className="text-[11px] text-slate-400">
              {text ? 'Dữ liệu dán trực tiếp' : 'Kéo thả .log/.txt hoặc dán vào đây'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] text-slate-500">
            {lineCount.toLocaleString()} dòng · {txCount.toLocaleString()} TX ({uniqueTxCount} duy nhất)
          </span>

          <input
            ref={fileInputRef}
            type="file"
            accept=".log,.txt,text/plain"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) {
                void handleFile(file);
              }
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:bg-slate-100"
          >
            <Upload className="h-3 w-3" />
            Chọn file
          </button>

          {text && (
            <button
              type="button"
              onClick={handleClearSide}
              className="inline-flex cursor-pointer items-center rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              title="Xóa khung này"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="relative flex h-48 min-h-32 resize-y overflow-hidden rounded-b-lg bg-slate-50/40">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="h-full min-w-[2.75rem] shrink-0 overflow-hidden border-r border-slate-200 bg-slate-100/80 pt-2.5 pr-2 pb-8 pl-2.5 text-right font-mono text-xs leading-[18px] whitespace-pre text-slate-400 tabular-nums select-none"
        >
          {lineNumbersText}
        </div>

        <textarea
          value={text}
          onChange={(event) => {
            onTextChange(event.target.value);
            if (!event.target.value) {
              onFileNameChange('');
            }
          }}
          onScroll={handleTextareaScroll}
          wrap="off"
          spellCheck={false}
          placeholder="Dán nội dung log hoặc kéo thả file vào đây..."
          className="h-full flex-1 resize-none overflow-auto bg-transparent px-3 pt-2.5 pb-2.5 font-mono text-xs leading-[18px] whitespace-pre text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:bg-white focus:outline-none"
        />

        {isDragging && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center rounded-b-lg bg-indigo-50/90">
            <span className="rounded-md border border-indigo-300 bg-white px-3 py-1.5 text-xs font-medium text-indigo-700 shadow-xs">
              Thả file log vào đây để nạp
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

interface LogInputPanelProps {
  leftLogText: string;
  rightLogText: string;
  leftFileName: string;
  rightFileName: string;
  leftTxCount: number;
  rightTxCount: number;
  leftUniqueTxCount: number;
  rightUniqueTxCount: number;
  onLeftLogChange: (value: string) => void;
  onRightLogChange: (value: string) => void;
  onLeftFileNameChange: (name: string) => void;
  onRightFileNameChange: (name: string) => void;
  onSwapLogs: () => void;
}

export function LogInputPanel({
  leftLogText,
  rightLogText,
  leftFileName,
  rightFileName,
  leftTxCount,
  rightTxCount,
  leftUniqueTxCount,
  rightUniqueTxCount,
  onLeftLogChange,
  onRightLogChange,
  onLeftFileNameChange,
  onRightFileNameChange,
  onSwapLogs,
}: LogInputPanelProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setIsCollapsed((prev) => !prev)}
          className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600 transition hover:text-slate-900"
        >
          {isCollapsed ? (
            <ChevronDown className="h-3.5 w-3.5" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5" />
          )}
          {isCollapsed ? 'Mở rộng khung nhập log' : 'Thu gọn khung nhập log'}
        </button>

        <button
          type="button"
          onClick={onSwapLogs}
          disabled={!leftLogText && !rightLogText}
          className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45"
          title="Đổi vị trí Log Tool A và Log Tool B"
        >
          <ArrowLeftRight className="h-3 w-3" />
          Đổi bên A ⇄ B
        </button>
      </div>

      {!isCollapsed && (
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <SingleLogBox
            title="Log Tool A (Trái)"
            accentClass="bg-rose-500"
            text={leftLogText}
            fileName={leftFileName}
            txCount={leftTxCount}
            uniqueTxCount={leftUniqueTxCount}
            onTextChange={onLeftLogChange}
            onFileNameChange={onLeftFileNameChange}
          />
          <SingleLogBox
            title="Log Tool B (Phải)"
            accentClass="bg-emerald-500"
            text={rightLogText}
            fileName={rightFileName}
            txCount={rightTxCount}
            uniqueTxCount={rightUniqueTxCount}
            onTextChange={onRightLogChange}
            onFileNameChange={onRightFileNameChange}
          />
        </div>
      )}
    </section>
  );
}
