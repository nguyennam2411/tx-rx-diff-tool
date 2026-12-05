import type { KeyboardEvent } from 'react';
import { Search, X } from 'lucide-react';
import { LABELS } from '../../config/labels';
import { THEME } from '../../config/theme';

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
  onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}

/**
 * Shared search input with icon and clear button used across report and detail filters.
 */
export function SearchInput({
  value,
  onChange,
  placeholder,
  className = 'min-w-[240px] sm:w-72',
  onKeyDown,
}: SearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
      <input
        type="text"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={onKeyDown}
        placeholder={placeholder}
        className={THEME.input.search}
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className={`absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer ${THEME.button.iconClear}`}
          title={LABELS.app.actions.clearSearchTitle}
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
