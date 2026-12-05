import { THEME } from '../../config/theme';
import type { InlineDiffSegment } from '../../types/folder';
import {
  applyKeywordRangesToSegments,
  findHexKeywordRanges,
  findTextKeywordRanges,
} from '../../utils/keywordSearch';

interface HighlightedTextProps {
  text: string | null;
  segments?: InlineDiffSegment[] | null;
  keyword?: string;
  isHex?: boolean;
  showDiffColors?: boolean;
}

/**
 * Shared inline text renderer supporting overlaid keyword search highlights
 * and word-level diff highlights without duplicating `<mark>` logic.
 */
export function HighlightedText({
  text,
  segments = null,
  keyword = '',
  isHex = false,
  showDiffColors = true,
}: HighlightedTextProps) {
  if (text === null) {
    return null;
  }

  const trimmed = keyword.trim();
  const ranges = trimmed
    ? isHex
      ? findHexKeywordRanges(text, trimmed)
      : findTextKeywordRanges(text, trimmed)
    : [];

  const parts = applyKeywordRangesToSegments(text, segments, ranges);

  return (
    <>
      {parts.map((part, idx) => {
        if (part.isKeyword) {
          return (
            <mark key={idx} className={THEME.keywordSearch.matchToken}>
              {part.text}
            </mark>
          );
        }
        if (showDiffColors && part.changed) {
          return (
            <mark key={idx} className={THEME.diff.fullLog.modifiedToken}>
              {part.text}
            </mark>
          );
        }
        return <span key={idx}>{part.text}</span>;
      })}
    </>
  );
}
