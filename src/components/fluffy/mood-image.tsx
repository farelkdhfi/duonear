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

/** For the shared cards, which need plain images. */
export const moodImages = {
  pink: { happy: pinkHappy, neutral: pinkNeutral, sad: pinkSad, tired: pinkTired, stressed: pinkStressed },
  blue: { happy: blueHappy, neutral: blueNeutral, sad: blueSad, tired: blueTired, stressed: blueStressed },
}

/** A still picture of one character in a certain mood. The mood is named next to it, so it has no alt text. */
export function MoodImage({ tone, mood, className = '' }: {
  tone: keyof typeof moodImages
  mood: keyof typeof moodImages.pink
  className?: string
}) {
  return <Image src={moodImages[tone][mood]} alt="" sizes="104px" draggable={false} className={`h-auto select-none ${className}`} />
}
