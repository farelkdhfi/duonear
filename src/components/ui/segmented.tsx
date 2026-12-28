/** A few choices side by side, with one selected. */
export function Segmented<Value extends string>({ label, value, options, onChange, className = '' }: {
  label: string
  value: Value
  options: { value: Value; label: string; count?: number }[]
  onChange: (value: Value) => void
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={`flex w-max max-w-full gap-1 overflow-x-auto rounded-full bg-white/[0.06] p-1 [scrollbar-width:none] ${className}`}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className="flex h-10 shrink-0 items-center gap-2 rounded-full px-4 text-[14px] font-medium text-soft transition duration-200 hover:text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blush aria-pressed:bg-white aria-pressed:text-ink"
        >
          {option.label}
          {option.count !== undefined && <span className="tabular-nums opacity-60">{option.count}</span>}
        </button>
      ))}
    </div>
  )
}
