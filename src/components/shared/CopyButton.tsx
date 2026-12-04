import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { LABELS } from '../../config/labels';
import { THEME } from '../../config/theme';

interface CopyButtonProps {
  value: string;
  title?: string;
  className?: string;
}

/**
 * Shared clipboard copy button with transient Copied state.
 */
export function CopyButton({
  value,
  title = LABELS.app.actions.copyDefaultTitle,
  className = '',
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  if (!value) {
    return null;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className={`inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 font-medium text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800 ${THEME.typography.microBadge} ${className}`}
      title={title}
    >
      {copied ? (
        <>
          <Check className={`h-3 w-3 ${THEME.feedback.copiedIcon}`} />
          <span className={THEME.feedback.copiedText}>{LABELS.app.actions.copied}</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>{LABELS.app.actions.copy}</span>
        </>
      )}
    </button>
  );
}
