import type { ReactNode } from 'react'

const tones = {
  plain: 'bg-white/10 text-white',
  pink: 'bg-blush text-ink',
  blue: 'bg-mist text-ink',
  warning: 'bg-[#f5cf8e] text-ink',
}

export function Tag({ tone = 'plain', children }: { tone?: keyof typeof tones; children: ReactNode }) {
  return <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-medium leading-tight ${tones[tone]}`}>{children}</span>
}
