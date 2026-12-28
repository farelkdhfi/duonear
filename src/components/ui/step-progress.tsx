/** How far along a form with several steps is. Steps count from 1. */
export function StepProgress({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-4">
      <div aria-hidden className="flex flex-1 gap-1.5">
        {Array.from({ length: total }, (_, index) => (
          <span key={index} className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${step > index ? 'bg-blush' : 'bg-white/10'}`} />
        ))}
      </div>
      <span className="text-[14px] tabular-nums text-soft">{step} / {total}</span>
    </div>
  )
}
