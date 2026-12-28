export interface Palette { root: string; base: string; tip: string; rim: string; blush: string; line: string }

export interface Coat extends Palette {
  /** The light it leaves on the floor. */
  glow: string
  /** How it is put on: with a jump, or by sinking down a little. */
  mood: 'up' | 'down'
}

/** All light and warm. Dark fur made the characters look scary. */
export const COATS = {
  pink: { root: '#f3a6cb', base: '#fbbcd9', tip: '#ffe3f0', rim: '#8a4a6c', blush: '#ff86ae', line: '#a8557c', glow: '#4a2a3e', mood: 'up' },
  blue: { root: '#93c3f5', base: '#aed6fd', tip: '#e2f2ff', rim: '#3f6c98', blush: '#ffb3d0', line: '#4a78b0', glow: '#23384f', mood: 'up' },
  white: { root: '#dedae4', base: '#f4f1f7', tip: '#ffffff', rim: '#77717f', blush: '#ffb1c6', line: '#8f8799', glow: '#3b3840', mood: 'up' },
  deepBlue: { root: '#6a9fee', base: '#89b7fa', tip: '#cfe3ff', rim: '#2b4f8d', blush: '#c3a5ee', line: '#365e9f', glow: '#1b3156', mood: 'down' },
  purple: { root: '#a48ce6', base: '#c0abf5', tip: '#e8deff', rim: '#594690', blush: '#ee9bd0', line: '#6f5aac', glow: '#362a55', mood: 'down' },
  red: { root: '#f07472', base: '#fe958d', tip: '#ffd6ce', rim: '#8c2e35', blush: '#ff5358', line: '#a4383f', glow: '#55262a', mood: 'up' },
} satisfies Record<string, Coat>

export type CoatName = keyof typeof COATS

/** The bow. */
export const CREAM: Palette = { root: '#f4ecee', base: '#fffafa', tip: '#ffffff', rim: '#3a3438', blush: '#ffffff', line: '#999999' }
