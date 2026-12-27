import Link from 'next/link'
import { useFormatter } from 'next-intl'

/** The newest entry of a feature: its text, a label, and when it was made. */
export function LatestItem({ href, text, tag, createdAt }: { href: string; text: string; tag: string; createdAt: string }) {
  const format = useFormatter()
  return (
    <Link
      href={href}
      className="flex flex-1 flex-col justify-between gap-5 rounded-[22px] bg-white/[0.06] p-5 transition-colors duration-200 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blush"
    >
      <span className="line-clamp-3 break-words text-[18px] font-medium leading-snug tracking-[-0.01em]">{text}</span>
      <span className="flex items-center justify-between gap-3 text-[14px] text-soft">
        <span className="rounded-full bg-white/10 px-3 py-1 font-medium text-white">{tag}</span>
        <time dateTime={createdAt}>{format.dateTime(new Date(createdAt), { day: 'numeric', month: 'short' })}</time>
      </span>
    </Link>
  )
}
