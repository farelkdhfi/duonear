import type { FaceName } from '@/components/fluffy/faces'
import type { DailyCheckin, Mood } from './types'

/** What a character looks like after each kind of check-in. */
export const MOOD_FACES: Record<Mood, FaceName[]> = {
  happy: ['happy', 'giggle', 'soft', 'wink', 'laugh', 'cheeky'],
  neutral: ['calm', 'soft', 'curious', 'listen'],
  sad: ['down', 'sigh', 'plead'],
  tired: ['sleepy', 'yawn', 'sigh'],
  stressed: ['tense', 'fret', 'pout'],
}

const ASLEEP: FaceName[] = ['doze']

/** Without a check-in the character sleeps. */
export const facesFor = (checkin: DailyCheckin | null): FaceName[] => (checkin ? MOOD_FACES[checkin.mood] : ASLEEP)
