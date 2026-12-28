const tones = { pink: 'bg-blush', blue: 'bg-[#9ccbfb]' }

/** Shows who brought in how much, out of a total. */
export function ContributionBar({ parts, max, showLegend = true }: {
  parts: { label: string; amount: number; tone: keyof typeof tones }[]
  max: number
  showLegend?: boolean
}) {
  const sum = parts.reduce((total, part) => total + part.amount, 0)
  const full = Math.max(max, sum, 1) // Saving more than the target still fits in the bar.
  return (
    <div>
      <div aria-hidden className="flex h-3.5 gap-[3px] overflow-hidden rounded-full bg-white/10">
        {parts.filter((part) => part.amount > 0).map((part) => (
          <span key={part.tone} className={`rounded-full transition-[width] duration-700 ease-out ${tones[part.tone]}`} style={{ width: `${(part.amount / full) * 100}%` }} />
        ))}
      </div>
      {showLegend && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[14px] text-[#d2cdd5]">
          {parts.map((part) => (
            <li key={part.tone} className="flex items-center gap-2">
              <span aria-hidden className={`size-2.5 rounded-full ${tones[part.tone]}`} />
              {part.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
