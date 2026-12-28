import type { ComponentProps, ReactNode } from 'react'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'

const widths = { wide: 'max-w-[1120px]', narrow: 'max-w-[760px]' }

/** The width and spacing of every page in the app. */
export function PageFrame({ width = 'wide', children }: { width?: keyof typeof widths; children: ReactNode }) {
  return <div className={`mx-auto w-full px-4 pb-10 pt-6 sm:px-6 md:pt-9 ${widths[width]}`}>{children}</div>
}

export function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="mb-3 inline-flex min-h-10 items-center gap-2 rounded-full pr-3 text-[15px] font-medium text-soft transition hover:text-white focus-visible:outline-2 focus-visible:outline-blush">
      <ArrowLeft size={17} aria-hidden />
      {label}
    </Link>
  )
}

interface PageProps {
  title: ReactNode
  description?: ReactNode
  back?: ComponentProps<typeof BackLink>
  actions?: ReactNode
  width?: keyof typeof widths
  children: ReactNode
}

export function Page({ title, description, back, actions, width, children }: PageProps) {
  return (
    <PageFrame width={width}>
      {back && <BackLink {...back} />}
      <header className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-balance break-words text-[clamp(32px,4vw,46px)] font-semibold leading-[1.05] tracking-[-0.04em]">{title}</h1>
          {description && <p className="mt-2.5 max-w-[56ch] text-[16px] leading-[1.5] text-soft">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </header>
      {children}
    </PageFrame>
  )
}
