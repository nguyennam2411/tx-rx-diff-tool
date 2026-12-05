import { LABELS } from '../../config/labels';
import { THEME } from '../../config/theme';
import type { UseKeywordSearchReturn } from '../../hooks/useKeywordSearch';
import { formatLabel } from '../../utils/format';
import { SearchInput } from './SearchInput';

interface KeywordSearchBarProps {
  search: UseKeywordSearchReturn;
  unitLabel: string;
  placeholder: string;
}

/**
 * Shared fixed-layout keyword search bar with match counts (`Khớp: X ... (A: Y | B: Z)`)
 * and `▲ / ▼` match navigation used by both TX/RX Diff and Full Log Diff.
 */
export function KeywordSearchBar({
  search,
  unitLabel,
  placeholder,
}: KeywordSearchBarProps) {
  const {
    searchQuery,
    trimmedKeyword,
    matches,
    safeMatchCursor,
    handleKeywordChange,
    handleKeywordKeyDown,
    jumpToKeyword,
  } = search;
  const searchCopy = LABELS.keywordSearch;
  const hasMatches = Boolean(trimmedKeyword) && matches.totalMatched > 0;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 sm:flex-nowrap">
      <SearchInput
        value={searchQuery}
        onChange={handleKeywordChange}
        onKeyDown={handleKeywordKeyDown}
        placeholder={placeholder}
        className="w-full min-w-0 flex-1"
      />

      <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
        <span
          className={`min-w-[180px] text-center tabular-nums ${THEME.typography.bodySmall} ${THEME.typography.codeCompact} ${THEME.keywordSearch.counterBadge} ${
            trimmedKeyword ? '' : 'opacity-55'
          }`}
        >
          {formatLabel(searchCopy.matchSummaryTemplate, {
            total: matches.totalMatched.toLocaleString(),
            unit: unitLabel,
            left: matches.leftMatched.toLocaleString(),
            right: matches.rightMatched.toLocaleString(),
          })}
        </span>

        <div className="inline-flex shrink-0 items-center rounded-md shadow-2xs">
          <button
            type="button"
            onClick={() => jumpToKeyword('prev')}
            disabled={!hasMatches}
            title={searchCopy.prevTitle}
            className={`inline-flex cursor-pointer items-center px-2 py-1 disabled:cursor-not-allowed disabled:opacity-45 ${THEME.typography.button} ${THEME.button.exportLeft}`}
          >
            {searchCopy.prevSymbol}
          </button>
          <span
            className={`min-w-[54px] border-y border-slate-300 bg-white px-2 py-1 text-center ${THEME.typography.codeInline} text-slate-700 tabular-nums ${
              trimmedKeyword ? '' : 'opacity-55'
            }`}
          >
            {formatLabel(searchCopy.counterTemplate, {
              current: safeMatchCursor >= 0 ? safeMatchCursor + 1 : 0,
              total: matches.totalMatched,
            })}
          </span>
          <button
            type="button"
            onClick={() => jumpToKeyword('next')}
            disabled={!hasMatches}
            title={searchCopy.nextTitle}
            className={`inline-flex cursor-pointer items-center px-2 py-1 disabled:cursor-not-allowed disabled:opacity-45 ${THEME.typography.button} ${THEME.button.exportRight}`}
          >
            {searchCopy.nextSymbol}
          </button>
        </div>
      </div>
    </div>
  );
}
