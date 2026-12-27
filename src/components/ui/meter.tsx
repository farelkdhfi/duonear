const tones = { pink: 'bg-blush', blue: 'bg-[#9ccbfb]' }

/** A labelled bar from 0 to `max`. */
export function Meter({ label, value, max, text, tone }: {
  label: string
  value: number
  max: number
  text: string
  tone: keyof typeof tones
}) {
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3 text-[14px]">
        <span className="min-w-0 truncate text-soft">{label}</span>
        <span className="shrink-0 font-medium tabular-nums">{text}</span>
      </div>
      <div
        role="meter"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-valuenow={Math.min(value, max)}
        aria-valuetext={text}
        className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/10"
      >
        <div
          className={`h-full rounded-full transition-transform duration-700 ease-out ${tones[tone]}`}
          style={{ transform: `translateX(${(share - 1) * 100}%)` }}
        />
      </div>
    </div>
  )
}
