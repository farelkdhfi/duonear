import type { CSSProperties } from 'react'
import Image from 'next/image'
import bell from '@/assets/objects/bell.webp'
import bubbles from '@/assets/objects/bubbles.webp'
import calendar from '@/assets/objects/calendar.webp'
import camera from '@/assets/objects/camera.webp'
import coins from '@/assets/objects/coins.webp'
import compass from '@/assets/objects/compass.webp'
import cone from '@/assets/objects/cone.webp'
import crown from '@/assets/objects/crown.webp'
import dice from '@/assets/objects/dice.webp'
import envelope from '@/assets/objects/envelope.webp'
import gem from '@/assets/objects/gem.webp'
import gift from '@/assets/objects/gift.webp'
import hearts from '@/assets/objects/hearts.webp'
import hourglass from '@/assets/objects/hourglass.webp'
import notebook from '@/assets/objects/notebook.webp'
import palette from '@/assets/objects/palette.webp'
import rocket from '@/assets/objects/rocket.webp'
import scales from '@/assets/objects/scales.webp'
import sprout from '@/assets/objects/sprout.webp'
import target from '@/assets/objects/target.webp'

const float = 'object-float 4.4s ease-in-out infinite'
const swing = 'object-swing 2.8s ease-in-out infinite'
const sway = 'object-sway 4s ease-in-out infinite'
const hop = 'object-hop 2.6s ease-in-out infinite'

/** Every object with the way it moves. The keyframes are in globals.css. */
const objects = {
  bell: { picture: bell, motion: swing, origin: '80% 13%' },
  bubbles: { picture: bubbles, motion: float },
  calendar: { picture: calendar, motion: float },
  camera: { picture: camera, motion: sway },
  coins: { picture: coins, motion: hop, origin: '50% 100%' },
  compass: { picture: compass, motion: 'object-search 5s ease-in-out infinite' },
  cone: { picture: cone, motion: sway, origin: '50% 95%' },
  crown: { picture: crown, motion: float },
  dice: { picture: dice, motion: 'object-roll 3.4s ease-in-out infinite' },
  envelope: { picture: envelope, motion: sway },
  gem: { picture: gem, motion: float },
  gift: { picture: gift, motion: hop, origin: '50% 100%' },
  hearts: { picture: hearts, motion: 'object-beat 2.2s ease-in-out infinite' },
  hourglass: { picture: hourglass, motion: 'object-turn 7s ease-in-out infinite' },
  notebook: { picture: notebook, motion: sway },
  palette: { picture: palette, motion: float },
  rocket: { picture: rocket, motion: 'object-launch 3s ease-in-out infinite' },
  scales: { picture: scales, motion: sway, origin: '50% 95%' },
  sprout: { picture: sprout, motion: sway, origin: '50% 95%' },
  target: { picture: target, motion: float },
}

export type ObjectName = keyof typeof objects

/** A 3D object that belongs to a page. The text next to it says what it stands for, so it has no alt text. */
export function ObjectImage({ name, sizes = '160px', priority, className = '' }: {
  name: ObjectName
  sizes?: string
  priority?: boolean
  className?: string
}) {
  const { picture, motion, origin }: { picture: typeof bell; motion: string; origin?: string } = objects[name]
  return (
    <span className={`block shrink-0 transition-transform duration-300 ease-out motion-safe:hover:scale-108 ${className}`}>
      <Image
        src={picture}
        alt=""
        sizes={sizes}
        priority={priority}
        draggable={false}
        style={{ '--motion': motion, transformOrigin: origin } as CSSProperties}
        className="h-auto w-full select-none motion-safe:animate-(--motion)"
      />
    </span>
  )
}
