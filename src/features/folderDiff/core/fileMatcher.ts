import type { FolderFileEntry, MatchedFilePair } from '../../../types/folder';

const SUPPORTED_LOG_EXT_REGEX = /\.(txt|log)$/i;
const LEADING_DATETIME_REGEX = /^\d{8}_\d{6}_/;
const PREPARING_APP_REGEX = /Preparing app for\s+([^\r\n]+?)\.json/i;
const VIN_REGEX =
  /(?:^|[^A-Za-z0-9])((?=[A-HJ-NPR-Z0-9]{17}(?:$|[^A-Za-z0-9]))(?=.*[A-HJ-NPR-Z])[A-HJ-NPR-Z0-9]{17})/;

/**
 * Check whether a file should be included when scanning a folder for logs.
 */
export function isSupportedLogFile(fileName: string): boolean {
  if (!fileName || fileName.startsWith('.')) {
    return false;
  }
  return SUPPORTED_LOG_EXT_REGEX.test(fileName);
}

/**
 * Normalize a log filename into a pairing key by removing `.txt`/`.log`
 * and stripping a leading `YYYYMMDD_HHMMSS_` timestamp prefix if present.
 */
export function extractMatchKey(fileName: string): string {
  const withoutExt = fileName.replace(SUPPORTED_LOG_EXT_REGEX, '');
  return withoutExt.replace(LEADING_DATETIME_REGEX, '');
}

/**
 * Extract VIN (17-char) and human-readable vehicle/simulation name.
 */
export function extractVehicleMetadata(
  matchKey: string,
  content: string,
): { vin: string | null; vehicleName: string | null } {
  const simMatch = PREPARING_APP_REGEX.exec(content);
  const simName = simMatch ? simMatch[1].trim() : null;

  const vinFromKey = VIN_REGEX.exec(matchKey)?.[1] ?? null;
  const vinFromContent = vinFromKey ? null : (VIN_REGEX.exec(content)?.[1] ?? null);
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
    folderName: folderName || 'Selected Folder',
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
