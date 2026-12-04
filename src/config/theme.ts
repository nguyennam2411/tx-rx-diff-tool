/**
 * Centralized Design Tokens for colors, typography, surfaces, buttons, and layout.
 * Edit values here to update styling consistently across the entire application.
 */
export const THEME = {
  layout: {
    appBg: 'min-h-screen bg-slate-100 text-slate-900',
    container: 'mx-auto max-w-[1600px]',
    modalMaxWidth: 'max-w-[1360px]',
    defaultPageSize: 100,
    generalDetailPageSize: 200,
  },

  typography: {
    appTitle: 'text-base font-semibold tracking-tight text-slate-900 sm:text-lg',
    modalTitle: 'text-sm font-semibold text-slate-900 sm:text-base',
    sectionTitle: 'text-xs font-semibold text-slate-800',
    itemTitle: 'text-xs font-semibold text-slate-900',
    tableCaption: 'text-xs font-semibold text-slate-700',
    emptyTitle: 'text-sm font-medium text-slate-700',
    warningTitle: 'text-sm font-medium text-amber-900',
    warningSubtext: 'text-xs text-amber-700',
    body: 'text-xs text-slate-700',
    bodyMedium: 'text-xs font-medium',
    bodySemibold: 'text-xs font-semibold',
    bodyMuted: 'text-xs text-slate-500',
    bodyFaint: 'text-xs text-slate-400',
    bodySmall: 'text-[11px]',
    button: 'text-xs font-medium',
    buttonSmall: 'text-[11px] font-medium',
    microBadge: 'text-[10px]',
    tableHeader: 'text-[11px] font-semibold tracking-wider text-slate-600 uppercase',
    detailTableHeader: 'text-[11px] text-slate-500 uppercase',
    statCount: 'font-mono text-sm font-bold tabular-nums',
    codeInline: 'font-mono text-xs',
    codeCompact: 'font-mono text-[11px]',
    codeMicro: 'font-mono text-[10px]',
    statusDetailText: 'text-[11px] leading-relaxed whitespace-normal break-words',
  },

  surface: {
    header: 'border-b border-slate-200 bg-white',
    logoBox: 'rounded-lg bg-slate-900 font-mono text-xs font-bold tracking-tight text-white',
    card: 'rounded-lg border border-slate-200 bg-white',
    cardPadding: 'rounded-lg border border-slate-200 p-3',
    cardMuted: 'rounded-lg border border-slate-200 bg-slate-50',
    tableShell: 'overflow-hidden rounded-lg border border-slate-200 bg-white shadow-2xs',
    detailTableShell: 'overflow-hidden rounded-lg border border-slate-200',
    tableSectionHeader: 'border-b border-slate-200 bg-slate-100',
    tableStickyHead: 'sticky top-0 z-10 border-b border-slate-200 bg-slate-100/95 backdrop-blur-xs',
    detailTableHead: 'border-b border-slate-200 bg-slate-50',
    tableFooter: 'border-t border-slate-200 bg-slate-50 text-xs text-slate-600',
    emptyDashed: 'rounded-lg border border-dashed border-slate-300 bg-white',
    modalBackdrop: 'bg-slate-900/50 backdrop-blur-xs',
    modalDialog: 'rounded-xl border border-slate-200 bg-white shadow-2xl',
    modalHeader: 'border-b border-slate-200 bg-slate-50',
    warningBanner: 'rounded-lg border border-amber-200 bg-amber-50/70',
    diffBanner: 'rounded-lg border border-rose-200 bg-rose-50/70',
  },

  border: {
    cellRight: 'border-r border-slate-200',
    dividerY: 'divide-y divide-slate-200',
    subtleDividerY: 'divide-y divide-slate-100',
    subtleTop: 'border-t border-slate-100',
    subtleBottom: 'border-b border-slate-100',
  },

  button: {
    /** Unified black selected state across all filter cards & toggle buttons */
    activeFilter: 'border-slate-900 bg-slate-900 text-white',
    inactiveFilterCard:
      'border-slate-200 bg-slate-50/60 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70',
    inactiveToggle:
      'border-slate-300 bg-white text-slate-700 hover:bg-slate-100',
    inactiveToggleSubtle:
      'border-slate-200 bg-white text-slate-600 hover:bg-slate-50',
    primary: 'rounded-md bg-slate-900 text-white transition hover:bg-slate-800',
    secondary:
      'rounded-md border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50',
    secondaryLight:
      'rounded-md border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50',
    exportLeft:
      'rounded-l-md border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50',
    exportRight:
      'rounded-r-md border border-l-0 border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50',
    compactAction:
      'rounded border border-slate-200 bg-slate-50 text-slate-700 transition hover:bg-slate-100',
    compactOutline:
      'rounded border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50',
    tabGroup: 'rounded-lg border border-slate-200 bg-slate-100 p-1',
    tabActive: 'bg-white text-slate-900 shadow-xs',
    tabInactive: 'text-slate-600 hover:text-slate-900',
    iconClear: 'rounded p-0.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-600',
    ghostLink: 'text-slate-600 transition hover:text-slate-900',
  },

  input: {
    search:
      'w-full rounded-md border border-slate-200 bg-slate-50/70 py-1 pr-7 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:bg-white focus:outline-none',
    gutter:
      'min-w-[2.75rem] shrink-0 border-r border-slate-200 bg-slate-100/80 text-right font-mono text-xs text-slate-400 tabular-nums select-none',
    textarea:
      'h-full flex-1 resize-none overflow-auto bg-transparent px-3 pt-2.5 pb-2.5 font-mono text-xs leading-[18px] whitespace-pre text-slate-800 placeholder:font-sans placeholder:text-slate-400 focus:bg-white focus:outline-none',
    dropzoneActiveCard: 'border-indigo-500 ring-2 ring-indigo-200',
    dropzoneOverlay: 'bg-indigo-50/90',
    dropzonePill: 'border-indigo-300 bg-white text-indigo-700',
  },

  side: {
    left: {
      dot: 'bg-rose-500',
      labelText: 'text-rose-600',
      diffBadgeBox: 'border-rose-200 bg-rose-50 text-rose-900',
      diffInlineToken: 'rounded bg-rose-100 px-1 py-0.5 font-medium text-rose-800',
      diffByteToken: 'bg-rose-100 font-semibold text-rose-900 ring-1 ring-rose-300/80',
      diffLineBg: 'bg-rose-50/80 text-rose-900',
    },
    right: {
      dot: 'bg-emerald-500',
      labelText: 'text-emerald-600',
      diffBadgeBox: 'border-emerald-200 bg-emerald-50 text-emerald-900',
      diffInlineToken: 'rounded bg-emerald-100 px-1 py-0.5 font-medium text-emerald-800',
      diffByteToken: 'bg-emerald-100 font-semibold text-emerald-900 ring-1 ring-emerald-300/80',
      diffLineBg: 'bg-emerald-50/80 text-emerald-900',
    },
  },

  diff: {
    rowBg: 'bg-rose-50/40',
    bannerTitle: 'text-rose-900',
    accentCountText: 'text-rose-700',
    defaultPill: 'border-rose-200 bg-rose-50 text-rose-800',
    bannerPill: 'border-rose-200 bg-white text-rose-800',
    errorLine: 'bg-rose-50 text-rose-800',
    warningLine: 'bg-amber-50 text-amber-800',
    missingByte: 'border border-dashed border-slate-300 text-slate-300 select-none',
    sameByte: 'text-slate-800',
  },

  feedback: {
    copiedIcon: 'text-emerald-600',
    copiedText: 'text-emerald-700',
  },

  badge: {
    neutralPill: 'rounded bg-slate-100 text-slate-700',
    neutralBox: 'rounded border border-slate-200 bg-slate-100 text-slate-700',
    timeoutBadge: 'rounded border border-amber-200 bg-amber-50 text-amber-800',
    noDataBadge: 'rounded border border-slate-300 bg-slate-100 text-slate-600',
    multiChunkBadge: 'rounded border border-indigo-200 bg-indigo-50 text-indigo-700',
    chunkJoiner: 'rounded bg-slate-200/90 text-slate-600',
    vinPill: 'rounded bg-slate-100 text-slate-700',
    modalVinPill: 'rounded bg-slate-200/80 text-slate-800',
  },

  status: {
    ALL_DOT: 'bg-slate-400',
    MATCH: {
      badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-700',
      rowTintClass: 'hover:bg-slate-50/80',
      filterDotClass: 'bg-emerald-500',
      summaryTextClass: 'text-emerald-700',
    },
    DIFF: {
      badgeClass: 'border-rose-200 bg-rose-50 text-rose-700',
      rowTintClass: 'bg-rose-50/20 hover:bg-rose-50/40',
      filterDotClass: 'bg-rose-500',
      summaryTextClass: 'text-rose-700',
    },
    MULTI_VARIANT: {
      badgeClass: 'border-amber-300 bg-amber-50 text-amber-800',
      rowTintClass: 'bg-amber-50/20 hover:bg-amber-50/40',
      filterDotClass: 'bg-amber-500',
      summaryTextClass: 'text-amber-700',
    },
    ONLY_LEFT: {
      badgeClass: 'border-orange-200 bg-orange-50 text-orange-800',
      rowTintClass: 'bg-orange-50/15 hover:bg-orange-50/35',
      filterDotClass: 'bg-orange-500',
      summaryTextClass: 'text-orange-700',
    },
    ONLY_RIGHT: {
      badgeClass: 'border-sky-200 bg-sky-50 text-sky-800',
      rowTintClass: 'bg-sky-50/15 hover:bg-sky-50/35',
      filterDotClass: 'bg-sky-500',
      summaryTextClass: 'text-sky-700',
    },
  },
} as const;
