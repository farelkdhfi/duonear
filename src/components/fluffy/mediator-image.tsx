import Image from 'next/image'
import formal from '@/assets/fluffy/mediator/formal.webp'
import happy from '@/assets/fluffy/mediator/happy.webp'
import kasar from '@/assets/fluffy/mediator/kasar.webp'
import lebay from '@/assets/fluffy/mediator/lebay.webp'
import lembut from '@/assets/fluffy/mediator/lembut.webp'
import thinking from '@/assets/fluffy/mediator/thinking.webp'

const images = { formal, lembut, kasar, lebay, thinking, happy }

/** The AI is a third character in cream, because it takes nobody's side. */
export function MediatorImage({ look, className = '' }: { look: keyof typeof images; className?: string }) {
  return <Image src={images[look]} alt="" sizes="144px" draggable={false} className={`h-auto shrink-0 select-none ${className}`} />
}
