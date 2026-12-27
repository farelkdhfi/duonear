import type { ReactNode } from 'react'

const tones = {
  error: 'bg-[#43202b] text-[#ffc2cf]',
  info: 'bg-[#1c3044] text-[#c3e0ff]',
}

export function Notice({ tone, children }: { tone: keyof typeof tones; children: ReactNode }) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-[20px] px-5 py-3.5 text-[14px] font-medium leading-[1.5] ${tones[tone]}`}
    >
      {children}
    </p>
  )
}
