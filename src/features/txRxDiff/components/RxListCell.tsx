import { Fragment } from 'react';
import { CopyButton } from '../../../components/shared/CopyButton';
import { HighlightedText } from '../../../components/shared/HighlightedText';
import { LABELS } from '../../../config/labels';
import { THEME } from '../../../config/theme';
import type { ByteDiffPart, GroupedTx, RxVariant } from '../../../types/log';
import { formatLabel, formatLineNumbers } from '../../../utils/format';
import { formatHexBytes, isEmptyRxPacket, splitHexBytes } from '../../../utils/hex';
import { findHexKeywordRanges } from '../../../utils/keywordSearch';

interface RxListCellProps {
  side: 'left' | 'right';
  group: GroupedTx | null;
  byteDiff: ByteDiffPart[] | null;
  trimmedKeyword?: string;
}

type TokenKind = 'same' | 'removed' | 'added' | 'missing';

interface RenderedToken {
  byte: string;
  kind: TokenKind;
  bytePosition: number | null;
  tooltip?: string;
}

function getTokenClassName(kind: TokenKind): string {
  switch (kind) {
    case 'removed':
      return THEME.side.left.diffByteToken;
    case 'added':
      return THEME.side.right.diffByteToken;
    case 'missing':
      return THEME.diff.missingByte;
    case 'same':
    default:
      return THEME.diff.sameByte;
  }
}

function ChunkJoiner({ className }: { className: string }) {
  return (
    <span
      className={`${className} inline-flex items-center px-1 font-bold select-none ${THEME.typography.microBadge} ${THEME.badge.chunkJoiner}`}
      title={LABELS.singleDiff.rxChunkJoinerTitle}
    >
      +
    </span>
  );
}

function buildRenderedTokens(
  byteDiff: ByteDiffPart[],
  side: 'left' | 'right',
): RenderedToken[] {
  const isLeft = side === 'left';
  const ownOnlyStatus = isLeft ? 'only_left' : 'only_right';
  const tokenKind: TokenKind = isLeft ? 'removed' : 'added';
  const diffTooltip = isLeft
    ? LABELS.singleDiff.byteTooltips.diffLeft
    : LABELS.singleDiff.byteTooltips.diffRight;
  const onlyTooltip = isLeft
    ? LABELS.singleDiff.byteTooltips.onlyLeft
    : LABELS.singleDiff.byteTooltips.onlyRight;
  const shorterTooltip = isLeft
    ? LABELS.singleDiff.byteTooltips.shorterLeft
    : LABELS.singleDiff.byteTooltips.shorterRight;

  const hasBothNonEmpty =
    byteDiff.some((p) => p.leftByte !== null) &&
    byteDiff.some((p) => p.rightByte !== null);

  const tokens: RenderedToken[] = [];
  let byteCursor = 0;

  for (const part of byteDiff) {
    const ownByte = isLeft ? part.leftByte : part.rightByte;

    if (ownByte !== null) {
      const isModified = part.status === 'diff' || part.status === ownOnlyStatus;
      if (!isModified) {
        tokens.push({ byte: ownByte, kind: 'same', bytePosition: byteCursor++ });
        continue;
      }
      tokens.push({
        byte: ownByte,
        kind: tokenKind,
        bytePosition: byteCursor++,
        tooltip:
          part.status === 'diff'
            ? formatLabel(diffTooltip, {
                index: part.index,
                left: part.leftByte ?? '',
                right: part.rightByte ?? '',
              })
            : formatLabel(onlyTooltip, { index: part.index }),
      });
    } else if (hasBothNonEmpty) {
      tokens.push({
        byte: '--',
        kind: 'missing',
        bytePosition: null,
        tooltip: formatLabel(shorterTooltip, {
          index: part.index,
          left: part.leftByte ?? '',
          right: part.rightByte ?? '',
        }),
      });
    }
  }

  return tokens;
}

interface VariantHeaderProps {
  variant: RxVariant;
  variantNumber?: number;
  className?: string;
}

function VariantHeader({ variant, variantNumber, className = '' }: VariantHeaderProps) {
  const isTimeout = variant.rxFull === '';
  const isNoData = isEmptyRxPacket(variant.rxFull);

  return (
    <div className={`flex flex-wrap items-center justify-between gap-1.5 ${className}`}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center px-1.5 py-0.5 font-semibold ${THEME.typography.codeMicro} ${THEME.badge.neutralBox}`}
        >
          {variantNumber !== undefined ? `#${variantNumber} · x${variant.count}` : `x${variant.count}`}
        </span>

        <span
          className={`${THEME.typography.codeMicro} text-slate-500`}
          title={formatLabel(LABELS.singleDiff.sourceLinesTemplate, {
            lines: variant.lineNumbers.join(', '),
          })}
        >
          {LABELS.singleDiff.linePrefix} {formatLineNumbers(variant.lineNumbers)}
        </span>

        {isTimeout ? (
          <span
            className={`inline-flex items-center px-1.5 py-0.5 font-semibold ${THEME.typography.microBadge} ${THEME.badge.timeoutBadge}`}
          >
            {LABELS.singleDiff.noDataTimeoutBadge}
          </span>
        ) : isNoData ? (
          <span
            className={`inline-flex items-center px-1.5 py-0.5 font-semibold ${THEME.typography.microBadge} ${THEME.badge.noDataBadge}`}
          >
            {LABELS.singleDiff.noDataBadge}
          </span>
        ) : null}

        {variant.rxChunks.length > 1 && (
          <span
            className={`inline-flex items-center px-1.5 py-0.5 font-medium ${THEME.typography.microBadge} ${THEME.badge.multiChunkBadge}`}
          >
            {formatLabel(LABELS.singleDiff.rxChunkTemplate, {
              count: variant.rxChunks.length,
            })}
          </span>
        )}
      </div>

      <CopyButton
        value={variant.rxFull}
        title={
          variantNumber !== undefined
            ? formatLabel(LABELS.singleDiff.copyRxVariantTitleTemplate, {
                index: variantNumber,
              })
            : LABELS.singleDiff.copyRxTitle
        }
      />
    </div>
  );
}

export function RxListCell({
  side,
  group,
  byteDiff,
  trimmedKeyword = '',
}: RxListCellProps) {
  if (!group || group.variants.length === 0) {
    return (
      <span
        className={`${THEME.typography.codeInline} text-slate-400`}
        title={LABELS.singleDiff.emptyRxTitle}
      >
        {LABELS.sides.empty}
      </span>
    );
  }

  // Conditional Compare mode (both sides have exactly 1 variant)
  if (byteDiff !== null && group.variants.length === 1) {
    const variant = group.variants[0];
    const isTimeout = variant.rxFull === '';

    const chunkEndByteOffsets = new Set<number>();
    let offset = 0;
    for (let i = 0; i < variant.rxChunks.length - 1; i++) {
      offset += splitHexBytes(variant.rxChunks[i]).length;
      if (offset > 0) {
        chunkEndByteOffsets.add(offset);
      }
    }

    const tokens = buildRenderedTokens(byteDiff, side);

    const formattedRx = formatHexBytes(variant.rxFull);
    const rxKeywordRanges = trimmedKeyword
      ? findHexKeywordRanges(formattedRx, trimmedKeyword)
      : [];

    return (
      <div className="flex flex-col gap-1.5">
        <VariantHeader variant={variant} />

        {!isTimeout && (
          <div className={`flex flex-wrap items-center gap-y-1 leading-5 ${THEME.typography.codeInline}`}>
            {tokens.map((token, idx) => {
              const pos = token.bytePosition;
              const isKeywordByte =
                pos !== null &&
                rxKeywordRanges.some(
                  ([s, e]) => s < pos * 3 + 2 && e > pos * 3,
                );
              const showPlus =
                pos !== null && chunkEndByteOffsets.has(pos + 1);
              const tokenColorClass = isKeywordByte
                ? THEME.keywordSearch.matchToken
                : getTokenClassName(token.kind);

              return (
                <Fragment key={`${idx}-${token.byte}`}>
                  <span
                    className={`mr-1 inline-flex w-6 items-center justify-center rounded py-0.5 ${tokenColorClass}`}
                    title={token.tooltip}
                  >
                    {token.byte}
                  </span>
                  {showPlus && <ChunkJoiner className="mr-1.5" />}
                </Fragment>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Listing mode (MULTI_VARIANT, ONLY_LEFT, ONLY_RIGHT): no byte-diff colors
  const hasMultipleVariants = group.variants.length > 1;

  return (
    <div className="flex flex-col gap-2">
      {group.variants.map((variant, idx) => {
        const variantNumber = idx + 1;
        const isTimeout = variant.rxFull === '';

        return (
          <div
            key={`${variantNumber}-${variant.rxFull}`}
            className="rounded border border-slate-200 bg-slate-50/70 p-2"
          >
            <VariantHeader
              variant={variant}
              variantNumber={hasMultipleVariants ? variantNumber : undefined}
              className="mb-1.5"
            />

            {!isTimeout && (
              <div className={`flex flex-wrap items-center gap-y-0.5 leading-5 text-slate-800 break-all ${THEME.typography.codeInline}`}>
                {variant.rxChunks.map((chunk, cIdx) => (
                  <Fragment key={`${cIdx}-${chunk}`}>
                    <HighlightedText
                      text={formatHexBytes(chunk)}
                      keyword={trimmedKeyword}
                      isHex={true}
                    />
                    {cIdx < variant.rxChunks.length - 1 && (
                      <ChunkJoiner className="mx-1.5" />
                    )}
                  </Fragment>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
