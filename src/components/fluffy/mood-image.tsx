import type { CSSProperties } from 'react'
import Image from 'next/image'
import blueHappy from '@/assets/fluffy/moods/blue-happy.webp'
import blueNeutral from '@/assets/fluffy/moods/blue-neutral.webp'
import blueSad from '@/assets/fluffy/moods/blue-sad.webp'
import blueStressed from '@/assets/fluffy/moods/blue-stressed.webp'
import blueTired from '@/assets/fluffy/moods/blue-tired.webp'
import pinkHappy from '@/assets/fluffy/moods/pink-happy.webp'
import pinkNeutral from '@/assets/fluffy/moods/pink-neutral.webp'
import pinkSad from '@/assets/fluffy/moods/pink-sad.webp'
import pinkStressed from '@/assets/fluffy/moods/pink-stressed.webp'
import pinkTired from '@/assets/fluffy/moods/pink-tired.webp'
import youHappy from '@/assets/fluffy/moods/you-happy.webp'
import youNeutral from '@/assets/fluffy/moods/you-neutral.webp'
import youSad from '@/assets/fluffy/moods/you-sad.webp'
import youStressed from '@/assets/fluffy/moods/you-stressed.webp'
import youTired from '@/assets/fluffy/moods/you-tired.webp'

/** For the shared cards, which need plain images. */
export const moodImages = {
  pink: { happy: pinkHappy, neutral: pinkNeutral, sad: pinkSad, tired: pinkTired, stressed: pinkStressed },
  blue: { happy: blueHappy, neutral: blueNeutral, sad: blueSad, tired: blueTired, stressed: blueStressed },
  /** Every mood in its own colour, for picking one. */
  mood: { happy: youHappy, neutral: youNeutral, sad: youSad, tired: youTired, stressed: youStressed },
}

type Mood = keyof typeof moodImages.pink

/** How each mood moves. The keyframes are in globals.css. */
const motions: Record<Mood, string> = {
  happy: 'mood-jump 0.9s ease-in-out infinite',
  neutral: 'mood-sway 3.2s ease-in-out infinite',
  sad: 'mood-sink 3.4s ease-in-out infinite',
  tired: 'mood-nod 4s ease-in-out infinite',
  stressed: 'mood-tremble 0.32s linear infinite',
}

/** A picture of one character in a certain mood. The mood is named next to it, so it has no alt text. */
export function MoodImage({ tone, mood, isMoving = false, className = '' }: {
  tone: keyof typeof moodImages
  mood: Mood
  isMoving?: boolean
  className?: string
}) {
  return (
    <Image
      src={moodImages[tone][mood]}
      alt=""
      sizes="130px"
      draggable={false}
      style={isMoving ? { '--motion': motions[mood] } as CSSProperties : undefined}
      className={`h-auto select-none ${isMoving ? 'origin-bottom motion-safe:animate-(--motion)' : ''} ${className}`}
    />
  )
}
