import Image from 'next/image'
import duonear from '@/assets/ai-wave/duonear.webp'
import formal from '@/assets/ai-wave/formal.webp'
import kasar from '@/assets/ai-wave/kasar.webp'
import lebay from '@/assets/ai-wave/lebay.webp'
import lembut from '@/assets/ai-wave/lembut.webp'
import type { WaveLook } from './shader'

const pictures: Record<WaveLook, typeof duonear> = { duonear, formal, kasar, lebay, lembut }

/** The small version of the wave, next to a message or in a menu. Two pictures turn against each other, which makes it ripple. */
export function AiMark({ look = 'duonear', className = '' }: { look?: WaveLook; className?: string }) {
  const picture = 'absolute inset-0 size-full select-none'
  return (
    <span aria-hidden className={`relative block aspect-square shrink-0 ${className}`}>
      <Image src={pictures[look]} alt="" sizes="96px" draggable={false} className={`${picture} saturate-150 motion-safe:animate-[spin_9s_linear_infinite]`} />
      <Image src={pictures[look]} alt="" sizes="96px" draggable={false} className={`${picture} opacity-40 mix-blend-screen motion-safe:animate-[spin_13s_linear_infinite_reverse]`} />
    </span>
  )
}
