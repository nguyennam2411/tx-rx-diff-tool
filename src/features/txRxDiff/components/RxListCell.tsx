import { Fragment } from 'react';
import { CopyButton } from '../../../components/shared/CopyButton';
import { LABELS } from '../../../config/labels';
import { THEME } from '../../../config/theme';
import type { ByteDiffPart, GroupedTx, RxVariant } from '../../../types/log';
import { formatLabel, formatLineNumbers } from '../../../utils/format';
import { isEmptyRxPacket, splitHexBytes } from '../../../utils/hex';

interface RxListCellProps {
  side: 'left' | 'right';
  group: GroupedTx | null;
  byteDiff: ByteDiffPart[] | null;
}

type TokenKind = 'same' | 'removed' | 'added' | 'missing';

interface RenderedToken {
  byte: string;
  kind: TokenKind;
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

export function RxListCell({ side, group, byteDiff }: RxListCellProps) {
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

    const tokens: RenderedToken[] = [];
    const hasBothNonEmpty =
      byteDiff.some((p) => p.leftByte !== null) &&
      byteDiff.some((p) => p.rightByte !== null);

    for (const part of byteDiff) {
      if (side === 'left') {
        if (part.leftByte !== null) {
          if (part.status === 'diff' || part.status === 'only_left') {
            tokens.push({
              byte: part.leftByte,
              kind: 'removed',
              tooltip:
                part.status === 'diff'
                  ? formatLabel(LABELS.singleDiff.byteTooltips.diffLeft, {
                      index: part.index,
                      left: part.leftByte,
                      right: part.rightByte ?? '',
                    })
                  : formatLabel(LABELS.singleDiff.byteTooltips.onlyLeft, {
                      index: part.index,
                    }),
            });
          } else {
            tokens.push({ byte: part.leftByte, kind: 'same' });
          }
        } else if (hasBothNonEmpty) {
          tokens.push({
            byte: '--',
            kind: 'missing',
            tooltip: formatLabel(LABELS.singleDiff.byteTooltips.shorterLeft, {
              index: part.index,
              right: part.rightByte ?? '',
            }),
          });
        }
      } else {
        if (part.rightByte !== null) {
          if (part.status === 'diff' || part.status === 'only_right') {
            tokens.push({
              byte: part.rightByte,
              kind: 'added',
              tooltip:
                part.status === 'diff'
                  ? formatLabel(LABELS.singleDiff.byteTooltips.diffRight, {
                      index: part.index,
                      right: part.rightByte,
                      left: part.leftByte ?? '',
                    })
                  : formatLabel(LABELS.singleDiff.byteTooltips.onlyRight, {
                      index: part.index,
                    }),
            });
          } else {
            tokens.push({ byte: part.rightByte, kind: 'same' });
          }
        } else if (hasBothNonEmpty) {
          tokens.push({
            byte: '--',
            kind: 'missing',
            tooltip: formatLabel(LABELS.singleDiff.byteTooltips.shorterRight, {
              index: part.index,
              left: part.leftByte ?? '',
            }),
          });
        }
      }
    }

    return (
      <div className="flex flex-col gap-1.5">
        <VariantHeader variant={variant} />

        {!isTimeout && (
          <div className={`flex flex-wrap items-center gap-y-1 leading-5 ${THEME.typography.codeInline}`}>
            {tokens.map((token, idx) => {
              const showPlus =
                token.kind !== 'missing' && chunkEndByteOffsets.has(idx + 1);
              return (
                <Fragment key={`${idx}-${token.byte}`}>
                  <span
                    className={`mr-1 inline-flex w-6 items-center justify-center rounded py-0.5 ${getTokenClassName(token.kind)}`}
                    title={token.tooltip}
                  >
                    {token.byte}
                  </span>
                  {showPlus && (
                    <span
                      className={`mr-1.5 inline-flex items-center px-1 font-bold select-none ${THEME.typography.microBadge} ${THEME.badge.chunkJoiner}`}
                      title={LABELS.singleDiff.rxChunkJoinerTitle}
                    >
                      +
                    </span>
                  )}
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
                    <span>{splitHexBytes(chunk).join(' ')}</span>
                    {cIdx < variant.rxChunks.length - 1 && (
                      <span
                        className={`mx-1.5 inline-flex items-center px-1 font-bold select-none ${THEME.typography.microBadge} ${THEME.badge.chunkJoiner}`}
                        title={LABELS.singleDiff.rxChunkJoinerTitle}
                      >
                        +
                      </span>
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
