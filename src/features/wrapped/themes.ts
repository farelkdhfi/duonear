import type { WrappedTemplateId } from './types'

/**
 * - tiles: a tile for every part of the story
 * - lines: a quiet list with a line between the parts
 * - single: the days and one more thing
 */
type Layout = 'tiles' | 'lines' | 'single'

export interface WrappedTheme {
  layout: Layout
  /** Background and text of the whole card. */
  card: string
  /** For everything that is not a number or a name. */
  muted: string
  days: string
  tile: string
  /** Where the two characters sit. */
  characters: 'top' | 'bottom' | 'none'
  align: 'left' | 'center'
  stars?: boolean
}

export const WRAPPED_THEMES: Record<WrappedTemplateId, WrappedTheme> = {
  soft: {
    layout: 'tiles',
    card: 'bg-[#f8f1e7] text-[#2b2220]',
    muted: 'text-[#6d5f59]',
    days: 'font-semibold',
    tile: 'bg-white rounded-[22px]',
    characters: 'bottom',
    align: 'left',
  },
  bold: {
    layout: 'tiles',
    card: 'text-white',
    muted: 'text-white/85',
    days: 'font-extrabold',
    tile: 'bg-black/20 rounded-[22px]',
    characters: 'bottom',
    align: 'center',
  },
  minimal: {
    layout: 'single',
    card: 'bg-[#fcfcfb] text-[#161616]',
    muted: 'text-[#6b6b6b]',
    days: 'font-light',
    tile: '',
    characters: 'none',
    align: 'center',
  },
  noir: {
    layout: 'lines',
    card: 'bg-[#0b0b0c] text-white',
    muted: 'text-white/65',
    days: 'font-semibold',
    tile: 'border-white/20',
    characters: 'none',
    align: 'left',
  },
  bloom: {
    layout: 'tiles',
    card: 'bg-linear-to-b from-[#ffd3e4] via-[#ffe6ee] to-[#fff6f1] text-[#4b1c33]',
    muted: 'text-[#87506a]',
    days: 'font-semibold text-[#c93f7c]',
    tile: 'bg-white/75 rounded-[30px]',
    characters: 'top',
    align: 'center',
  },
  night: {
    layout: 'tiles',
    card: 'bg-linear-to-b from-[#0a1430] via-[#14264f] to-[#2b4a86] text-white',
    muted: 'text-[#c3d3f5]',
    days: 'font-semibold',
    tile: 'bg-white/12 rounded-[22px]',
    characters: 'bottom',
    align: 'left',
    stars: true,
  },
}

export const DEFAULT_COLORS = { primary: '#f0558f', secondary: '#4c8df0' }
