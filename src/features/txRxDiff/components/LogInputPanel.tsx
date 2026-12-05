import { FileCode2, Upload } from 'lucide-react';
import { useMemo, useRef } from 'react';
import type { UIEvent } from 'react';
import { DualSidePanel, SidePanelCard } from '../../../components/shared/DualSidePanel';
import { LABELS } from '../../../config/labels';
import { PATTERNS } from '../../../config/patterns';
import { THEME } from '../../../config/theme';
import { formatLabel } from '../../../utils/format';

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
  const gutterRef = useRef<HTMLDivElement>(null);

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

  const handleFiles = async (files: FileList) => {
    const file = files[0];
    if (!file) {
      return;
    }
    const content = await file.text();
    onTextChange(content);
    onFileNameChange(file.name);
  };

  return (
    <SidePanelCard
      title={title}
      accentClass={accentClass}
      selectedName={fileName || undefined}
      selectedIcon={<FileCode2 className="h-3 w-3 shrink-0 text-slate-400" />}
      emptyStatusText={
        text ? LABELS.singleDiff.pastedStatus : LABELS.singleDiff.emptyStatus
      }
      metaText={formatLabel(LABELS.singleDiff.metaTemplate, {
        lines: lineCount.toLocaleString(),
        txCount: txCount.toLocaleString(),
        uniqueTxCount,
      })}
      pickLabel={LABELS.singleDiff.pickFile}
      pickIcon={<Upload className="h-3 w-3" />}
      accept={PATTERNS.txRx.inputAccept}
      onSelectFiles={(files) => void handleFiles(files)}
      hasContent={Boolean(text)}
      onClear={() => {
        onTextChange('');
        onFileNameChange('');
      }}
      dropMessage={LABELS.singleDiff.dropMessage}
    >
      <div className="flex h-48 min-h-32 resize-y overflow-hidden rounded-b-lg bg-slate-50/40">
        <div
          ref={gutterRef}
          aria-hidden="true"
          className={`h-full overflow-hidden pt-2.5 pr-2 pb-8 pl-2.5 leading-[18px] whitespace-pre ${THEME.input.gutter}`}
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
          placeholder={LABELS.singleDiff.textareaPlaceholder}
          className={THEME.input.textarea}
        />
      </div>
    </SidePanelCard>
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
  return (
    <DualSidePanel
      collapseLabel={LABELS.singleDiff.panelCollapse}
      expandLabel={LABELS.singleDiff.panelExpand}
      swapTitle={LABELS.singleDiff.swapTitle}
      canSwap={Boolean(leftLogText || rightLogText)}
      onSwap={onSwapLogs}
      leftCard={
        <SingleLogBox
          title={LABELS.sides.toolA}
          accentClass={THEME.side.left.dot}
          text={leftLogText}
          fileName={leftFileName}
          txCount={leftTxCount}
          uniqueTxCount={leftUniqueTxCount}
          onTextChange={onLeftLogChange}
          onFileNameChange={onLeftFileNameChange}
        />
      }
      rightCard={
        <SingleLogBox
          title={LABELS.sides.toolB}
          accentClass={THEME.side.right.dot}
          text={rightLogText}
          fileName={rightFileName}
          txCount={rightTxCount}
          uniqueTxCount={rightUniqueTxCount}
          onTextChange={onRightLogChange}
          onFileNameChange={onRightFileNameChange}
        />
      }
    />
  );
}
