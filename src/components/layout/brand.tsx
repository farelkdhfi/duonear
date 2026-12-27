import Image from 'next/image'
import Link from 'next/link'
import logo from '@/assets/logo-white.png'

export function Brand({ href, label, onNavigate }: { href: string; label: string; onNavigate?: () => void }) {
  return (
    <Link
      href={href}
      aria-label={label}
      onClick={onNavigate}
      className="flex w-max items-center gap-1 rounded-full text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blush"
    >
      <Image src={logo} alt="" width={26} height={26} priority className="size-6 object-contain" />
      <span className="text-[16px] font-semibold tracking-wide">DUONEAR</span>
    </Link>
  )
}
