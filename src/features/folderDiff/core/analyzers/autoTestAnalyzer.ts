import type {
  AutoTestAnalysisDetail,
  AutoTestParsed,
  OemSystemEntry,
  PairCompareStatus,
  SysLv1Summary,
  WorkshopToolStatus,
} from '../../../../types/folder';
import { formatDuration } from '../../../../utils/format';

const APP_FW_VERSION_REGEX = /app\d+\.\d+\.\d+(?:[._-]fw\d+\.\d+\.\d+)?/i;
const FULL_TIMESTAMP_REGEX =
  /^\[?(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})(?:[.,](\d+))?\]?\s*-?\s*/;
const TIME_ONLY_TIMESTAMP_REGEX = /^\[(\d{2}:\d{2}:\d{2})(?:[.,](\d+))?\]\s*/;
const SOURCE_PREFIX_REGEX = /^[\w./-]+\.py:\d+\s*-\s*/i;

const SYS_LV1_COUNTS_REGEX =
  /Passed:\s*(\d+)\s*,\s*Only in Log:\s*(\d+)\s*,\s*Only in App:\s*(\d+)/i;
const OEM_SYSTEM_REGEX = /Processing OEM system:\s*(.+)$/i;
const OEM_ADV_REGEX = /\[OEM_Adv\]\s*[^:]+:\s*(.+)$/i;
const OEM_NO_AT_SF_REGEX =
  /No Active Test\s*\/\s*Special Function(?:\s+for\s+[^,]+)?,\s*skipping AT\/SF entry/i;

/**
 * Strip leading log timestamps (`YYYY-MM-DD HH:MM:SS.mmm -` or `[HH:MM:SS.mmm]`).
 */
export function stripLogTimestamp(line: string): string {
  return line
    .replace(FULL_TIMESTAMP_REGEX, '')
    .replace(TIME_ONLY_TIMESTAMP_REGEX, '')
    .trimEnd();
}

/**
 * Strip optional Python logger source prefix such as `process_feature.py:1024 - `.
 */
function stripSourcePrefix(line: string): string {
  return line.replace(SOURCE_PREFIX_REGEX, '').trim();
}

function parseTimestampMs(line: string): { ms: number; hasDate: boolean } | null {
  const fullMatch = FULL_TIMESTAMP_REGEX.exec(line);
  if (fullMatch) {
    const iso = `${fullMatch[1]}T${fullMatch[2]}`;
    const frac = fullMatch[3] ? Number(`0.${fullMatch[3]}`) * 1000 : 0;
    const ms = Date.parse(iso);
    if (!Number.isNaN(ms)) {
      return { ms: ms + frac, hasDate: true };
    }
  }

  const timeMatch = TIME_ONLY_TIMESTAMP_REGEX.exec(line);
  if (timeMatch) {
    const [hh, mm, ss] = timeMatch[1].split(':').map(Number);
    const frac = timeMatch[2] ? Number(`0.${timeMatch[2]}`) * 1000 : 0;
    return {
      ms: (hh * 3600 + mm * 60 + ss) * 1000 + frac,
      hasDate: false,
    };
  }

  return null;
}

function parseSystemListToken(rawList: string): string[] {
  const cleaned = rawList.trim().replace(/^\[|\]$/g, '');
  if (!cleaned) {
    return [];
  }
  return cleaned
    .split(',')
    .map((item) => item.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

/**
 * Parse AutoTest / RSPRO log structure into normalized metrics, preserving
 * actual log messages for OEM modules and Workshop Tools.
 */
export function parseAutoTestLog(content: string): AutoTestParsed {
  const lines = content.split(/\r?\n/);

  const appFwMatch = APP_FW_VERSION_REGEX.exec(content);
  const appFwVersion = appFwMatch ? appFwMatch[0] : null;

  let firstTs: { ms: number; hasDate: boolean } | null = null;
  let lastTs: { ms: number; hasDate: boolean } | null = null;

  const sysLv1: SysLv1Summary = {
    passed: null,
    onlyInLog: null,
    onlyInApp: null,
    jsonSystems: [],
    appSystems: [],
  };

  const oemSystems: OemSystemEntry[] = [];
  let currentOem: OemSystemEntry | null = null;
  let currentOemLocked = false;

  const workshopTools: WorkshopToolStatus = {
    routines: null,
    resets: null,
    relearns: null,
    calibrations: null,
  };

  const errors: string[] = [];
  const warnings: string[] = [];
  let completed = false;

  const workshopKeys: Array<{
    key: keyof WorkshopToolStatus;
    name: string;
    detect: RegExp;
    extractAfterSeparator: RegExp;
  }> = [
    {
      key: 'routines',
      name: 'Routines',
      detect: /\bRoutines\b/i,
      extractAfterSeparator: /\bRoutines\b\s*(?:[:=-]|->)\s*(.+)$/i,
    },
    {
      key: 'resets',
      name: 'Resets',
      detect: /\bResets\b/i,
      extractAfterSeparator: /\bResets\b\s*(?:[:=-]|->)\s*(.+)$/i,
    },
    {
      key: 'relearns',
      name: 'Relearns',
      detect: /\bRelearns\b/i,
      extractAfterSeparator: /\bRelearns\b\s*(?:[:=-]|->)\s*(.+)$/i,
    },
    {
      key: 'calibrations',
      name: 'Calibrations',
      detect: /\bCalibrations\b/i,
      extractAfterSeparator: /\bCalibrations\b\s*(?:[:=-]|->)\s*(.+)$/i,
    },
  ];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim()) {
      continue;
    }

    const ts = parseTimestampMs(line);
    if (ts) {
      if (!firstTs) {
        firstTs = ts;
      }
      lastTs = ts;
    }

    const cleanLine = stripLogTimestamp(line).trim();
    const message = stripSourcePrefix(cleanLine);

    if (/Targeted VIN run completed/i.test(message)) {
      completed = true;
    }

    const isErrorLine = /\[ERROR\]/i.test(message);
    const isWarningLine = /\[WARNING\]/i.test(message);

    if (isErrorLine) {
      errors.push(cleanLine);
    } else if (isWarningLine) {
      warnings.push(cleanLine);
    }

    const countsMatch = SYS_LV1_COUNTS_REGEX.exec(message);
    if (countsMatch) {
      sysLv1.passed = Number(countsMatch[1]);
      sysLv1.onlyInLog = Number(countsMatch[2]);
      sysLv1.onlyInApp = Number(countsMatch[3]);
    }

    const jsonSysMatch = /JSON systems\s*:\s*(.*)$/i.exec(message);
    if (jsonSysMatch) {
      sysLv1.jsonSystems = parseSystemListToken(jsonSysMatch[1]);
    }

    const appSysMatch = /APP systems\s*:\s*(.*)$/i.exec(message);
    if (appSysMatch) {
      sysLv1.appSystems = parseSystemListToken(appSysMatch[1]);
    }

    const oemMatch = OEM_SYSTEM_REGEX.exec(message);
    if (oemMatch) {
      currentOem = {
        name: oemMatch[1].trim(),
        status: 'Processed',
        rawLine: cleanLine,
      };
      currentOemLocked = false;
      oemSystems.push(currentOem);
    } else if (currentOem) {
      if (
        /WORKSHOP_TOOLS|Workshop\s*Tools|Targeted VIN|\[Compare Sys Lv1\]|JSON systems|APP systems/i.test(
          message,
        )
      ) {
        currentOem = null;
        currentOemLocked = false;
      } else {
        const oemAdvMatch = OEM_ADV_REGEX.exec(message);
        if (oemAdvMatch) {
          currentOem.status = oemAdvMatch[1].trim();
          currentOem.rawLine = cleanLine;
          currentOemLocked = true;
        } else if (OEM_NO_AT_SF_REGEX.test(message)) {
          currentOem.status = 'No Active Test / Special Function, skipping AT/SF entry';
          currentOem.rawLine = cleanLine;
          currentOemLocked = true;
        } else if (!currentOemLocked && !isErrorLine && !isWarningLine) {
          const lastColonIdx = message.lastIndexOf(':');
          const extracted =
            lastColonIdx !== -1
              ? message.slice(lastColonIdx + 1).trim()
              : message.trim();
          if (extracted) {
            currentOem.status = extracted;
            currentOem.rawLine = cleanLine;
          }
        }
      }
    }

    for (const { key, detect, extractAfterSeparator } of workshopKeys) {
      if (detect.test(message)) {
        const sepMatch = extractAfterSeparator.exec(message);
        const extracted = sepMatch ? sepMatch[1].trim() : message.trim();
        if (extracted) {
          workshopTools[key] = extracted;
        }
      }
    }
  }

  let durationSeconds: number | null = null;
  let durationText: string | null = null;
  if (firstTs && lastTs) {
    let diffMs = lastTs.ms - firstTs.ms;
    if (diffMs < 0 && !firstTs.hasDate && !lastTs.hasDate) {
      diffMs += 86400 * 1000;
    }
    if (diffMs >= 0) {
      durationSeconds = Math.round(diffMs / 1000);
      durationText = formatDuration(durationSeconds);
    }
  }

  return {
    appFwVersion,
    durationText,
    durationSeconds,
    sysLv1,
    oemSystems,
    workshopTools,
    errors,
    warnings,
    completed,
  };
}

function areStringArraysEqual(a: string[], b: string[]): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      return false;
    }
  }
  return true;
}

function summarizeSystemSetDiff(
  label: string,
  leftList: string[],
  rightList: string[],
): string | null {
  if (areStringArraysEqual(leftList, rightList)) {
    return null;
  }

  const leftSet = new Set(leftList);
  const rightSet = new Set(rightList);
  const onlyA = leftList.filter((item) => !rightSet.has(item));
  const onlyB = rightList.filter((item) => !leftSet.has(item));

  if (onlyA.length === 0 && onlyB.length === 0) {
    return `Khác thứ tự ${label}`;
  }

  const formatPreview = (items: string[]) =>
    items.length <= 4 ? items.join(', ') : `${items.slice(0, 4).join(', ')} +${items.length - 4}`;

  const parts: string[] = [];
  if (onlyA.length > 0) {
    parts.push(`chỉ có A: ${formatPreview(onlyA)}`);
  }
  if (onlyB.length > 0) {
    parts.push(`chỉ có B: ${formatPreview(onlyB)}`);
  }

  return `${label} (${parts.join('; ')})`;
}

export function analyzeAutoTestPair(
  contentA: string | null,
  contentB: string | null,
): {
  status: PairCompareStatus;
  summaryText: string;
  diffHighlights: string[];
  detail: AutoTestAnalysisDetail;
} {
  const left = contentA !== null ? parseAutoTestLog(contentA) : null;
  const right = contentB !== null ? parseAutoTestLog(contentB) : null;
  const diffHighlights: string[] = [];

  if (!left && right) {
    return {
      status: 'ONLY_RIGHT',
      summaryText: `Chỉ có Folder B • Sys Passed: ${right.sysLv1.passed ?? '—'} • Lỗi: ${right.errors.length}`,
      diffHighlights: [],
      detail: { kind: 'AUTOTEST', left: null, right, diffHighlights: [] },
    };
  }

  if (left && !right) {
    return {
      status: 'ONLY_LEFT',
      summaryText: `Chỉ có Folder A • Sys Passed: ${left.sysLv1.passed ?? '—'} • Lỗi: ${left.errors.length}`,
      diffHighlights: [],
      detail: { kind: 'AUTOTEST', left, right: null, diffHighlights: [] },
    };
  }

  if (!left || !right) {
    return {
      status: 'DIFF',
      summaryText: 'Không có dữ liệu log',
      diffHighlights: ['Không có dữ liệu'],
      detail: { kind: 'AUTOTEST', left, right, diffHighlights: ['Không có dữ liệu'] },
    };
  }

  if (left.sysLv1.passed !== right.sysLv1.passed) {
    diffHighlights.push(`Passed Sys: ${left.sysLv1.passed ?? '—'} vs ${right.sysLv1.passed ?? '—'}`);
  }
  if (left.sysLv1.onlyInLog !== right.sysLv1.onlyInLog) {
    diffHighlights.push(`Only in Log: ${left.sysLv1.onlyInLog ?? '—'} vs ${right.sysLv1.onlyInLog ?? '—'}`);
  }
  if (left.sysLv1.onlyInApp !== right.sysLv1.onlyInApp) {
    diffHighlights.push(`Only in App: ${left.sysLv1.onlyInApp ?? '—'} vs ${right.sysLv1.onlyInApp ?? '—'}`);
  }
  const jsonDiff = summarizeSystemSetDiff(
    'JSON systems',
    left.sysLv1.jsonSystems,
    right.sysLv1.jsonSystems,
  );
  if (jsonDiff) {
    diffHighlights.push(jsonDiff);
  }

  const appDiff = summarizeSystemSetDiff(
    'APP systems',
    left.sysLv1.appSystems,
    right.sysLv1.appSystems,
  );
  if (appDiff) {
    diffHighlights.push(appDiff);
  }

  const leftOemMap = new Map(left.oemSystems.map((s) => [s.name, s.status]));
  const rightOemMap = new Map(right.oemSystems.map((s) => [s.name, s.status]));
  const allOemNames = new Set([...leftOemMap.keys(), ...rightOemMap.keys()]);

  for (const name of allOemNames) {
    const lState = leftOemMap.get(name);
    const rState = rightOemMap.get(name);
    if (lState && rState) {
      if (lState !== rState) {
        diffHighlights.push(`${name}: ${lState} vs ${rState}`);
      }
    } else if (lState) {
      diffHighlights.push(`${name}: Chỉ có A (${lState})`);
    } else if (rState) {
      diffHighlights.push(`${name}: Chỉ có B (${rState})`);
    }
  }

  const toolLabels: Array<[keyof WorkshopToolStatus, string]> = [
    ['routines', 'Routines'],
    ['resets', 'Resets'],
    ['relearns', 'Relearns'],
    ['calibrations', 'Calibrations'],
  ];
  for (const [key, label] of toolLabels) {
    if (left.workshopTools[key] !== right.workshopTools[key]) {
      diffHighlights.push(
        `${label}: ${left.workshopTools[key] ?? '—'} vs ${right.workshopTools[key] ?? '—'}`,
      );
    }
  }

  if (left.errors.length !== right.errors.length) {
    diffHighlights.push(`Lỗi ERROR: ${left.errors.length} vs ${right.errors.length}`);
  } else if (!areStringArraysEqual(left.errors, right.errors)) {
    diffHighlights.push(`Nội dung ERROR khác nhau (${left.errors.length})`);
  }

  if (left.warnings.length !== right.warnings.length) {
    diffHighlights.push(`Warning: ${left.warnings.length} vs ${right.warnings.length}`);
  } else if (!areStringArraysEqual(left.warnings, right.warnings)) {
    diffHighlights.push(`Nội dung WARNING khác nhau (${left.warnings.length})`);
  }

  if (left.completed !== right.completed) {
    diffHighlights.push(`Completed: ${left.completed ? 'Yes' : 'No'} vs ${right.completed ? 'Yes' : 'No'}`);
  }

  const status: PairCompareStatus = diffHighlights.length === 0 ? 'MATCH' : 'DIFF';
  const passedPart =
    left.sysLv1.passed !== null || right.sysLv1.passed !== null
      ? `Sys Passed: ${left.sysLv1.passed ?? '—'}/${right.sysLv1.passed ?? '—'}`
      : `OEM: ${left.oemSystems.length}/${right.oemSystems.length}`;
  const durationPart = left.durationText ?? right.durationText ?? '—';
  const summaryText = `${passedPart} • Lỗi: ${left.errors.length} vs ${right.errors.length} • Thời gian: ${durationPart}`;

  return {
    status,
    summaryText,
    diffHighlights,
    detail: {
      kind: 'AUTOTEST',
      left,
      right,
      diffHighlights,
    },
  };
}
