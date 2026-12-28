import type { ComponentProps } from 'react'

const surfaces = {
  plain: 'bg-surface',
  pink: 'bg-surface-pink',
  blue: 'bg-surface-blue',
  cream: 'bg-surface-cream',
}

export type Surface = keyof typeof surfaces

export const cardClass = (surface: Surface = 'plain', className = '') =>
  `min-w-0 rounded-[32px] ${surfaces[surface]} ${className}`

export function Card({ surface, className, ...props }: ComponentProps<'section'> & { surface?: Surface }) {
  return <section {...props} className={cardClass(surface, className)} />
}
