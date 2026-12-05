import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  findKeywordMatches,
  type KeywordSearchResult,
} from '../utils/keywordSearch';

interface UseKeywordSearchOptions<T> {
  items: T[];
  inspectItem: (
    item: T,
    trimmedKeyword: string,
  ) => { id: string | number; hasLeft: boolean; hasRight: boolean };
  onNavigate?: (visibleIdx: number) => void;
  onResetNavigation?: () => void;
}

export interface UseKeywordSearchReturn {
  searchQuery: string;
  trimmedKeyword: string;
  matches: KeywordSearchResult;
  safeMatchCursor: number;
  activeMatchVisibleIdx: number;
  activeMatchRowId: string | number | null;
  handleKeywordChange: (value: string) => void;
  jumpToKeyword: (direction: 'prev' | 'next') => void;
  handleKeywordKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  resetCursor: () => void;
}

/**
 * Reusable hook managing non-filtering keyword search, A/B counts,
 * cycling navigation (`Enter`/`Shift+Enter`), and auto-scroll callbacks.
 */
export function useKeywordSearch<T>({
  items,
  inspectItem,
  onNavigate,
  onResetNavigation,
}: UseKeywordSearchOptions<T>): UseKeywordSearchReturn {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeMatchCursor, setActiveMatchCursor] = useState(0);

  const lastAutoScrolledKeywordRef = useRef('');
  const onNavigateRef = useRef(onNavigate);
  const onResetNavigationRef = useRef(onResetNavigation);

  useEffect(() => {
    onNavigateRef.current = onNavigate;
    onResetNavigationRef.current = onResetNavigation;
  }, [onNavigate, onResetNavigation]);

  const trimmedKeyword = searchQuery.trim();

  const matches = useMemo(
    () => findKeywordMatches(items, trimmedKeyword, inspectItem),
    [items, trimmedKeyword, inspectItem],
  );

  // Auto-scroll to first match when keyword changes
  useEffect(() => {
    const normalized = trimmedKeyword.toLowerCase();
    if (!normalized) {
      lastAutoScrolledKeywordRef.current = '';
      return;
    }
    if (
      lastAutoScrolledKeywordRef.current !== normalized &&
      matches.targets.length > 0
    ) {
      lastAutoScrolledKeywordRef.current = normalized;
      onNavigateRef.current?.(matches.targets[0].visibleIdx);
    }
  }, [trimmedKeyword, matches.targets]);

  const safeMatchCursor =
    trimmedKeyword && matches.targets.length > 0
      ? Math.min(Math.max(0, activeMatchCursor), matches.targets.length - 1)
      : -1;

  const activeTarget =
    safeMatchCursor >= 0 ? matches.targets[safeMatchCursor] : null;

  const handleKeywordChange = useCallback((value: string) => {
    setSearchQuery(value);
    setActiveMatchCursor(0);
    lastAutoScrolledKeywordRef.current = '';
    onResetNavigationRef.current?.();
  }, []);

  const jumpToKeyword = useCallback(
    (direction: 'prev' | 'next') => {
      const total = matches.targets.length;
      if (total === 0) {
        return;
      }
      const current = safeMatchCursor === -1 ? 0 : safeMatchCursor;
      const nextCursor =
        direction === 'next' ? (current + 1) % total : (current - 1 + total) % total;

      setActiveMatchCursor(nextCursor);
      onNavigateRef.current?.(matches.targets[nextCursor].visibleIdx);
    },
    [matches.targets, safeMatchCursor],
  );

  const handleKeywordKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (event.key !== 'Enter') {
        return;
      }
      event.preventDefault();
      jumpToKeyword(event.shiftKey ? 'prev' : 'next');
    },
    [jumpToKeyword],
  );

  const resetCursor = useCallback(() => {
    setActiveMatchCursor(0);
    onResetNavigationRef.current?.();
  }, []);

  const activeMatchVisibleIdx = activeTarget ? activeTarget.visibleIdx : -1;
  const activeMatchRowId = activeTarget ? activeTarget.rowId : null;

  return useMemo(
    () => ({
      searchQuery,
      trimmedKeyword,
      matches,
      safeMatchCursor,
      activeMatchVisibleIdx,
      activeMatchRowId,
      handleKeywordChange,
      jumpToKeyword,
      handleKeywordKeyDown,
      resetCursor,
    }),
    [
      searchQuery,
      trimmedKeyword,
      matches,
      safeMatchCursor,
      activeMatchVisibleIdx,
      activeMatchRowId,
      handleKeywordChange,
      jumpToKeyword,
      handleKeywordKeyDown,
      resetCursor,
    ],
  );
}
