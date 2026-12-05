import { LABELS } from '../../../config/labels';
import { PATTERNS } from '../../../config/patterns';
import type { FolderFileEntry, MatchedFilePair } from '../../../types/folder';

/**
 * Check whether a file should be included when scanning a folder for logs.
 */
export function isSupportedLogFile(fileName: string): boolean {
  if (!fileName || fileName.startsWith('.')) {
    return false;
  }
  return PATTERNS.fileMatcher.supportedLogExtRegex.test(fileName);
}

/**
 * Normalize a log filename into a pairing key by removing `.txt`/`.log`
 * and stripping a leading `YYYYMMDD_HHMMSS_` timestamp prefix if present.
 */
export function extractMatchKey(fileName: string): string {
  const withoutExt = fileName.replace(PATTERNS.fileMatcher.supportedLogExtRegex, '');
  return withoutExt.replace(PATTERNS.fileMatcher.leadingDatetimeRegex, '');
}

/**
 * Extract VIN (17-char) and human-readable vehicle/simulation name.
 */
export function extractVehicleMetadata(
  matchKey: string,
  content: string,
): { vin: string | null; vehicleName: string | null } {
  const simMatch = PATTERNS.fileMatcher.preparingAppRegex.exec(content);
  const simName = simMatch ? simMatch[1].trim() : null;

  const vinFromKey = PATTERNS.fileMatcher.vinRegex.exec(matchKey)?.[1] ?? null;
  const vinFromContent = vinFromKey
    ? null
    : (PATTERNS.fileMatcher.vinRegex.exec(content)?.[1] ?? null);
  const vin = vinFromKey ?? vinFromContent;

  let vehicleName = simName;
  if (!vehicleName) {
    let cleaned = matchKey;
    if (vin) {
      cleaned = cleaned.replace(vin, ' ').replace(/_{2,}/g, '_');
    }
    cleaned = cleaned.replace(/^_+|_+$/g, '').replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
    vehicleName = cleaned || matchKey;
  } else {
    vehicleName = vehicleName.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  }

  return { vin, vehicleName };
}

export function createFolderFileEntry(
  fileName: string,
  relativePath: string,
  content: string,
): FolderFileEntry {
  const matchKey = extractMatchKey(fileName);
  const { vin, vehicleName } = extractVehicleMetadata(matchKey, content);

  return {
    fileName,
    relativePath,
    content,
    matchKey,
    vin,
    vehicleName,
  };
}

export async function readFolderFiles(
  fileList: FileList | File[],
): Promise<{ folderName: string; entries: FolderFileEntry[] }> {
  const files = Array.from(fileList);
  let folderName = '';

  const supported = files.filter((file) => {
    if (!folderName && file.webkitRelativePath) {
      folderName = file.webkitRelativePath.split('/')[0] ?? '';
    }
    return isSupportedLogFile(file.name);
  });

  supported.sort((a, b) => a.name.localeCompare(b.name));

  const entries = await Promise.all(
    supported.map(async (file) => {
      const content = await file.text();
      return createFolderFileEntry(
        file.name,
        file.webkitRelativePath || file.name,
        content,
      );
    }),
  );

  return {
    folderName: folderName || LABELS.folderDiff.defaultFolderName,
    entries,
  };
}

export function matchFolderFiles(
  leftEntries: FolderFileEntry[],
  rightEntries: FolderFileEntry[],
): MatchedFilePair[] {
  const leftByKey = new Map<string, FolderFileEntry>();
  const rightByKey = new Map<string, FolderFileEntry>();

  for (const entry of leftEntries) {
    leftByKey.set(entry.matchKey, entry);
  }
  for (const entry of rightEntries) {
    rightByKey.set(entry.matchKey, entry);
  }

  const pairs: MatchedFilePair[] = [];
  const emitted = new Set<string>();

  for (const [matchKey, left] of leftByKey.entries()) {
    emitted.add(matchKey);
    const right = rightByKey.get(matchKey) ?? null;

    pairs.push({
      matchKey,
      matchGroup: right ? 'PAIRED' : 'ONLY_LEFT',
      vin: left.vin ?? right?.vin ?? null,
      vehicleName: left.vehicleName ?? right?.vehicleName ?? null,
      left,
      right,
    });
  }

  for (const [matchKey, right] of rightByKey.entries()) {
    if (emitted.has(matchKey)) {
      continue;
    }
    pairs.push({
      matchKey,
      matchGroup: 'ONLY_RIGHT',
      vin: right.vin,
      vehicleName: right.vehicleName,
      left: null,
      right,
    });
  }

  return pairs;
}
