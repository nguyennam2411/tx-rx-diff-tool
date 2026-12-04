/**
 * Format an array of 1-based source line numbers into a compact display string.
 */
export function formatLineNumbers(lines: number[], maxVisible = 4): string {
  if (lines.length === 0) {
    return '—';
  }
  if (lines.length <= maxVisible) {
    return lines.join(', ');
  }
  return `${lines.slice(0, maxVisible).join(', ')} +${lines.length - maxVisible}`;
}

/**
 * Format a duration in seconds as `XXm YYs` (e.g. `03m 38s`).
 */
export function formatDuration(seconds: number): string {
  const totalSec = Math.max(0, Math.round(seconds));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}
