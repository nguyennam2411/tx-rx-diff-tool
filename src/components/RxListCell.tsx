import { Check, Copy } from 'lucide-react';
import { Fragment, useState } from 'react';
import type { ByteDiffPart, GroupedTx } from '../types/log';
import { isEmptyRxPacket, splitHexBytes } from '../utils/hex';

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
      return 'bg-rose-100 font-semibold text-rose-900 ring-1 ring-rose-300/80';
    case 'added':
      return 'bg-emerald-100 font-semibold text-emerald-900 ring-1 ring-emerald-300/80';
    case 'missing':
      return 'border border-dashed border-slate-300 text-slate-300 select-none';
    case 'same':
    default:
      return 'text-slate-800';
  }
}

function formatLineNumbers(lines: number[]): string {
  if (lines.length === 0) {
    return '—';
  }
  if (lines.length <= 4) {
    return lines.join(', ');
  }
  return `${lines.slice(0, 4).join(', ')} +${lines.length - 4}`;
}

function CopyHexButton({ hex, title = 'Copy chuỗi hex RX' }: { hex: string; title?: string }) {
  const [copied, setCopied] = useState(false);

  if (!hex) {
    return null;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCopy()}
      className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800"
      title={title}
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-600" />
          <span className="text-emerald-700">Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

export function RxListCell({ side, group, byteDiff }: RxListCellProps) {
  if (!group || group.variants.length === 0) {
    return (
      <span className="font-mono text-xs text-slate-400" title="Tool không gửi lệnh TX này">
        —
      </span>
    );
  }

  // Conditional Compare mode (both sides have exactly 1 variant)
  if (byteDiff !== null && group.variants.length === 1) {
    const variant = group.variants[0];
    const isTimeout = variant.rxFull === '';
    const isNoData = isEmptyRxPacket(variant.rxFull);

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
                  ? `Byte #${part.index}: Tool A (${part.leftByte}) ≠ Tool B (${part.rightByte})`
                  : `Byte #${part.index}: Dư ở Tool A`,
            });
          } else {
            tokens.push({ byte: part.leftByte, kind: 'same' });
          }
        } else if (hasBothNonEmpty) {
          tokens.push({
            byte: '--',
            kind: 'missing',
            tooltip: `Byte #${part.index}: Tool A ngắn hơn (Tool B có ${part.rightByte})`,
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
                  ? `Byte #${part.index}: Tool B (${part.rightByte}) ≠ Tool A (${part.leftByte})`
                  : `Byte #${part.index}: Dư ở Tool B`,
            });
          } else {
            tokens.push({ byte: part.rightByte, kind: 'same' });
          }
        } else if (hasBothNonEmpty) {
          tokens.push({
            byte: '--',
            kind: 'missing',
            tooltip: `Byte #${part.index}: Tool B ngắn hơn (Tool A có ${part.leftByte})`,
          });
        }
      }
    }

    return (
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
              x{variant.count}
            </span>

            <span
              className="font-mono text-[10px] text-slate-500"
              title={`Dòng gốc: ${variant.lineNumbers.join(', ')}`}
            >
              Line: {formatLineNumbers(variant.lineNumbers)}
            </span>

            {isTimeout ? (
              <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                NO DATA · Timeout
              </span>
            ) : isNoData ? (
              <span className="inline-flex items-center rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                NO DATA
              </span>
            ) : null}

            {variant.rxChunks.length > 1 && (
              <span className="inline-flex items-center rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                {variant.rxChunks.length} mảnh RX
              </span>
            )}
          </div>

          <CopyHexButton hex={variant.rxFull} />
        </div>

        {!isTimeout && (
          <div className="flex flex-wrap items-center gap-y-1 font-mono text-xs leading-5">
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
                      className="mr-1.5 inline-flex items-center rounded bg-slate-200/90 px-1 text-[10px] font-bold text-slate-600 select-none"
                      title="Ngăn cách mảnh BLE RX"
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
        const isNoData = isEmptyRxPacket(variant.rxFull);

        return (
          <div
            key={`${variantNumber}-${variant.rxFull}`}
            className="rounded border border-slate-200 bg-slate-50/70 p-2"
          >
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                  {hasMultipleVariants
                    ? `#${variantNumber} · x${variant.count}`
                    : `x${variant.count}`}
                </span>

                <span
                  className="font-mono text-[10px] text-slate-500"
                  title={`Dòng gốc: ${variant.lineNumbers.join(', ')}`}
                >
                  Line: {formatLineNumbers(variant.lineNumbers)}
                </span>

                {isTimeout ? (
                  <span className="inline-flex items-center rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                    NO DATA · Timeout
                  </span>
                ) : isNoData ? (
                  <span className="inline-flex items-center rounded border border-slate-300 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                    NO DATA
                  </span>
                ) : null}

                {variant.rxChunks.length > 1 && (
                  <span className="inline-flex items-center rounded border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-medium text-indigo-700">
                    {variant.rxChunks.length} mảnh RX
                  </span>
                )}
              </div>

              <CopyHexButton
                hex={variant.rxFull}
                title={
                  hasMultipleVariants
                    ? `Copy chuỗi hex RX (#${variantNumber})`
                    : 'Copy chuỗi hex RX'
                }
              />
            </div>

            {!isTimeout && (
              <div className="flex flex-wrap items-center gap-y-0.5 font-mono text-xs leading-5 text-slate-800 break-all">
                {variant.rxChunks.map((chunk, cIdx) => (
                  <Fragment key={`${cIdx}-${chunk}`}>
                    <span>{splitHexBytes(chunk).join(' ')}</span>
                    {cIdx < variant.rxChunks.length - 1 && (
                      <span
                        className="mx-1.5 inline-flex items-center rounded bg-slate-200/90 px-1 text-[10px] font-bold text-slate-600 select-none"
                        title="Ngăn cách mảnh BLE RX"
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
