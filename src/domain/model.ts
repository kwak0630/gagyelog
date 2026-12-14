export type TransactionKind = 'income' | 'expense' | 'transfer' | 'adjust'

export const THEME_MODES = ['system', 'light', 'dark'] as const
export type ThemeMode = (typeof THEME_MODES)[number]

export const POINT_COLORS = [
  'mustard',
  'cobalt',
  'indigo',
  'teal',
  'sage',
  'terracotta',
  'coral',
  'charcoal',
] as const
export type PointColor = (typeof POINT_COLORS)[number]

export const FONT_SCALES = ['xs', 's', 'm', 'l', 'xl'] as const
export type FontScale = (typeof FONT_SCALES)[number]
