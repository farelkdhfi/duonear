/* ---------- expressions ----------
   Every face is a set of numbers. A character glides from one set to the next,
   so any expression can blend into any other.
   lid / lidL / lidR: 0 open, 1 closed   squint: lower lid pushed up by a smile
   raise: brows up or down               worry: inner ends up (1) or down (-1)
   cock: one brow higher                 wave / cheek: where the free hand goes
   cover: both hands over the eyes, with the phone put away */
export interface Pose {
  lid: number; lidL: number; lidR: number; squint: number; wide: number; iris: number
  lookX: number; lookY: number; raise: number; worry: number; cock: number
  smile: number; open: number; width: number; round: number; cat: number; skew: number; tongue: number
  blush: number; tilt: number; lean: number; wave: number; cheek: number; cover: number
}

/** What a face adds to a resting pose, and how long it lasts in seconds. */
export interface Face extends Partial<Pose> {
  time: [min: number, max: number]
  shake?: number; talk?: number; nod?: number; puff?: number; slow?: number
}

export const REST: Pose = {
  lid: 0, lidL: 0, lidR: 0, squint: 0, wide: 0, iris: 1, lookX: 0, lookY: 0, raise: 0, worry: 0.1, cock: 0,
  smile: 0.85, open: 0.1, width: 0.62, round: 0, cat: 0, skew: 0, tongue: 0, blush: 1, tilt: 0, lean: 0, wave: 0, cheek: 0, cover: 0,
}
export const FACES = {
  calm: { time: [1, 2.2] },
  soft: { squint: 0.22, raise: 0.15, open: 0.03, smile: 1.1, width: 0.6, tilt: 0.06, time: [1.4, 2.6] },
  happy: { squint: 0.2, raise: 0.5, open: 0.55, smile: 1, width: 0.78, blush: 1.4, time: [1.6, 2.6] },
  laugh: { lid: 1, squint: 1, raise: 0.6, open: 0.78, smile: 1, width: 0.82, blush: 1.6, shake: 1, time: [1.1, 1.7] },
  giggle: { lid: 1, squint: 1, raise: 0.25, open: 0.06, smile: 1, width: 0.6, blush: 1.7, shake: 0.6, cheek: 1, tilt: 0.08, time: [1.3, 2] },
  shy: { lid: 0.16, squint: 0.3, worry: 0.8, lookX: -0.5, lookY: -0.75, cat: 1, smile: 0.2, open: 0, width: 0.6, blush: 2.3, tilt: 0.12, cheek: 1, time: [2, 3] },
  wow: { wide: 1, iris: 0.86, raise: 1.3, open: 0.85, round: 1, smile: 0, width: 0.42, time: [1.1, 1.8] },
  curious: { wide: 0.35, raise: 0.4, cock: 1, open: 0.16, round: 0.9, smile: 0, width: 0.24, tilt: 0.17, time: [1.6, 2.6] },
  wink: { lidR: 1, squint: 0.35, raise: 0.35, cock: -0.5, open: 0.3, smile: 1, skew: 0.7, width: 0.68, blush: 1.3, tilt: -0.08, time: [0.9, 1.3] },
  cheeky: { lidL: 0.95, squint: 0.4, raise: 0.5, open: 0.22, smile: 1, width: 0.7, tongue: 1, tilt: 0.12, blush: 1.4, time: [1.3, 1.9] },
  pout: { lid: 0.1, raise: -0.35, worry: -0.85, smile: -0.8, open: 0, width: 0.36, blush: 1.9, lookX: 0.7, tilt: -0.05, puff: 1, time: [1.5, 2.3] },
  plead: { wide: 0.45, iris: 1.12, raise: 0.55, worry: 1.7, smile: -0.35, open: 0.02, width: 0.36, lookY: 0.25, blush: 1.5, tilt: 0.1, time: [1.8, 2.8] },
  kiss: { lid: 1, squint: 0.55, raise: 0.35, worry: 0.5, smile: 0, open: 0.12, round: 1, width: 0.2, blush: 2, lean: 1, time: [1, 1.3] },
  sleepy: { lid: 0.42, raise: -0.1, worry: 0.7, smile: 0.35, open: 0.02, width: 0.45, lookY: -0.3, tilt: 0.1, slow: 1, time: [1.6, 2.4] },
  yawn: { lid: 1, squint: 0.35, raise: 0.9, worry: 0.9, smile: 0, open: 0.95, round: 1, width: 0.44, lookY: 0.35, slow: 1, time: [1.3, 1.6] },
  chat: { raise: 0.25, open: 0.25, smile: 0.8, width: 0.6, talk: 1, time: [2, 3] },
  listen: { raise: 0.3, squint: 0.15, open: 0.04, smile: 1, width: 0.55, nod: 1, tilt: 0.07, time: [2, 3] },
  hello: { squint: 0.25, raise: 0.6, open: 0.5, smile: 1, width: 0.75, blush: 1.4, wave: 1, tilt: 0.1, time: [1.6, 2.2] },
  hide: { lid: 1, squint: 0.6, raise: 0.5, smile: 1, open: 0.03, width: 0.55, blush: 1.5, cover: 1, tilt: 0.05, time: [2, 3] },
  peek: { wide: 0.3, raise: 0.9, smile: 1, open: 0.12, width: 0.5, blush: 1.7, cover: 0.5, tilt: 0.05, time: [2, 3] },
  down: { lid: 0.12, raise: 0.25, worry: 1.7, smile: -0.7, open: 0, width: 0.4, lookY: -0.55, blush: 0.9, tilt: 0.1, slow: 1, time: [2.6, 4] },
  sigh: { lid: 0.24, raise: 0.35, worry: 1.9, smile: -0.35, open: 0.2, round: 0.7, width: 0.26, lookX: -0.5, lookY: -0.6, blush: 0.9, tilt: 0.14, slow: 1, time: [1.8, 2.6] },
  tense: { wide: 0.45, iris: 0.8, raise: 0.35, worry: 1.4, smile: -0.5, open: 0.3, width: 0.66, blush: 1.2, shake: 0.8, time: [1.8, 2.8] },
  fret: { lid: 1, squint: 0.75, raise: -0.3, worry: 1, smile: -0.45, open: 0.16, width: 0.56, blush: 1.4, cheek: 1, shake: 0.65, tilt: 0.06, time: [1.5, 2.3] },
  doze: { lid: 1, raise: -0.05, worry: 0.3, smile: 0.25, open: 0.14, round: 1, width: 0.18, tilt: 0.16, slow: 1, time: [4, 7] },
} satisfies Record<string, Face>

export type FaceName = keyof typeof FACES

/** The faces each character may show while it has a certain feeling. */
export interface Feelings { pink: FaceName[]; blue: FaceName[] }

export const ALONE: FaceName[] = ['soft', 'happy', 'giggle', 'wow', 'curious', 'wink', 'cheeky', 'pout', 'sleepy', 'hello', 'plead', 'shy']
/** Moods for when the two are far apart. */
export const APART: FaceName[] = ['hello', 'plead', 'chat', 'listen', 'curious', 'soft', 'hello']

export type Cue = [who: 'a' | 'b', face: FaceName, at: number]
// Short scenes for two: [who, face, start]. "a" is either one of them.
export const DUETS: Cue[][] = [
  [['a', 'kiss', 0], ['b', 'wow', 0.7], ['b', 'shy', 1.7], ['a', 'giggle', 1.9]],
  [['a', 'chat', 0], ['b', 'listen', 0.3], ['b', 'laugh', 2.4], ['a', 'laugh', 2.6]],
  [['a', 'cheeky', 0], ['b', 'pout', 0.8], ['a', 'plead', 2.1], ['b', 'giggle', 3.4], ['a', 'happy', 3.7]],
  [['a', 'plead', 0], ['b', 'curious', 0.5], ['b', 'kiss', 2], ['a', 'shy', 2.8]],
  [['a', 'yawn', 0], ['b', 'curious', 0.5], ['b', 'yawn', 1.7], ['a', 'sleepy', 1.7], ['a', 'giggle', 3.3]],
  [['a', 'hello', 0], ['b', 'hello', 0.7], ['a', 'happy', 2.1], ['b', 'wink', 2.6]],
]
/** They close the gap, laugh, and get a little shy. */
export const REUNION: Cue[] = [['a', 'laugh', 0], ['b', 'laugh', 0.15], ['a', 'kiss', 1.5], ['b', 'shy', 2.3], ['a', 'giggle', 2.8]]

export interface Poke { hop: number; first: FaceName; hold: number; then: FaceName; other: FaceName }
/** Reactions to a tap. */
export const POKES: Poke[] = [
  { hop: 3.5, first: 'laugh', hold: 1.0, then: 'happy', other: 'giggle' },
  { hop: 3.3, first: 'wow', hold: 0.7, then: 'laugh', other: 'laugh' },
  { hop: 2.2, first: 'giggle', hold: 1.3, then: 'shy', other: 'happy' },
  { hop: 2.0, first: 'pout', hold: 1.3, then: 'cheeky', other: 'wow' },
  { hop: 3.0, first: 'wow', hold: 0.6, then: 'wink', other: 'curious' },
]

/** Prefers a face that was not shown recently. After a change of mood, all of them may have been. */
export function pickFace(moods: FaceName[], recent: FaceName[]) {
  const fresh = moods.filter((name) => !recent.includes(name))
  const choices = fresh.length ? fresh : moods
  return choices[Math.floor(Math.random() * choices.length)]
}
