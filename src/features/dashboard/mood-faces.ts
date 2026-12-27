import type { FaceName } from '@/components/fluffy/faces'
import type { DailyCheckin, Mood } from '@/features/checkins/types'

/** What a character looks like after each kind of check-in. */
export const MOOD_FACES: Record<Mood, FaceName[]> = {
  happy: ['happy', 'giggle', 'soft', 'wink', 'laugh', 'cheeky'],
  neutral: ['calm', 'soft', 'curious', 'listen'],
  sad: ['down', 'sigh', 'plead'],
  tired: ['sleepy', 'yawn', 'sigh'],
  stressed: ['tense', 'fret', 'pout'],
}

export const facesFor = (checkin: DailyCheckin | null): FaceName[] => (checkin ? MOOD_FACES[checkin.mood] : ['doze'])
