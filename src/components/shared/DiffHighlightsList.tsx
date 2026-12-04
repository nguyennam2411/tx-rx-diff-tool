import { THEME } from '../../config/theme';

interface DiffHighlightsListProps {
  highlights: string[];
  pillClassName?: string;
}

/**
 * Shared list of highlight chips summarizing differences in folder rows & detail views.
 */
export function DiffHighlightsList({
  highlights,
  pillClassName = THEME.diff.defaultPill,
}: DiffHighlightsListProps) {
  if (highlights.length === 0) {
    return null;
  }

  return (
    <div className="flex flex-wrap gap-1.5">
      {highlights.map((highlight) => (
        <span
          key={highlight}
          className={`inline-flex items-center rounded border px-1.5 py-0.5 font-medium ${THEME.typography.bodySmall} ${pillClassName}`}
        >
          {highlight}
        </span>
      ))}
    </div>
  );
}
