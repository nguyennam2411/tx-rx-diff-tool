import { LABELS } from '../config/labels';

/**
 * Format an array of 1-based source line numbers into a compact display string.
 */
export function formatLineNumbers(lines: number[], maxVisible = 4): string {
  if (lines.length === 0) {
    return LABELS.sides.empty;
  }
  if (lines.length <= maxVisible) {
    return lines.join(', ');
  }
  return `${lines.slice(0, maxVisible).join(', ')} +${lines.length - maxVisible}`;
}

/**
 * Replace `{key}` placeholders in a static label template string.
 */
export function formatLabel(
  template: string,
  params: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in params ? String(params[key]) : `{${key}}`,
  );
}
