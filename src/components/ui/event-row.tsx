/** One planned moment: a small calendar tile with the title and the time. */
export function EventRow({ top, day, title, detail, highlighted = false }: {
  top: string
  day: string | number
  title: string
  detail: string
  highlighted?: boolean
}) {
  return (
    <li className="flex items-center gap-4 rounded-[20px] bg-white/[0.06] p-3">
      <span className={`grid size-13 shrink-0 place-content-center rounded-[14px] text-center text-ink ${highlighted ? 'bg-blush' : 'bg-[#e9e4ea]'}`}>
        <span className="text-[12px] font-medium leading-none">{top}</span>
        <span className="mt-1 text-[20px] font-semibold leading-none">{day}</span>
      </span>
      <span className="min-w-0">
        <span className="line-clamp-2 break-words text-[16px] font-medium leading-snug">{title}</span>
        <span className="text-[14px] text-soft">{detail}</span>
      </span>
    </li>
  )
}
