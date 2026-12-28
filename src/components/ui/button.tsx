import type { ComponentProps } from 'react'
import Link from 'next/link'

const variants = {
  primary: 'bg-white text-[#141214] hover:bg-[#fbd9e8]',
  quiet: 'bg-white/10 text-white hover:bg-white/[0.16]',
  danger: 'bg-[#ff9db2] text-[#3a0d18] hover:bg-[#ffb5c5]',
}

const sizes = {
  lg: 'h-13 gap-2.5 px-8 text-[16px]',
  md: 'h-11 px-5 text-[15px]',
  sm: 'h-10 px-4 text-[14px]',
  iconLg: 'size-13 shrink-0',
  icon: 'size-10 shrink-0',
}

interface ButtonLook {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  className?: string
}

/** The look of every button, also for links that act like one. */
export function buttonClass({ variant = 'primary', size = 'md', className = '' }: ButtonLook = {}) {
  return `inline-flex items-center justify-center gap-2 rounded-full font-semibold transition duration-200 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blush disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 ${variants[variant]} ${sizes[size]} ${className}`
}

export function Button({ variant, size, className, ...props }: ButtonLook & ComponentProps<'button'>) {
  return <button type="button" {...props} className={buttonClass({ variant, size, className })} />
}

export function ButtonLink({ variant, size, className, ...props }: ButtonLook & ComponentProps<typeof Link>) {
  return <Link {...props} className={buttonClass({ variant, size, className })} />
}
