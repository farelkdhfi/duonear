// One furry character: its meshes, its springs, and its face.
import * as THREE from 'three'
import { COATS, CREAM, type Coat, type Palette } from './coats'
import { ALONE, FACES, pickFace, REST, type Face, type FaceName, type Poke, type Pose } from './faces'
import { clamp, dirFrom, FLOOR, smooth } from './math'
import {
  BROW, furColors, lidColor, makeBrow, makeDye, makeEye, makeFur, makeMouth, makePhone, noBlocks, skinColor,
  type Dye, type Fur, type FurOptions, type Shared,
} from './parts'

/** Distance from the middle when the two sit side by side. */
export const NEAR = 1.07
/** How long a new colour takes to rise through the fur. */
const WAVE_SECONDS = 0.95

const EYES = [-1, 1].map((s) => ({ s, dir: dirFrom(s * 0.37, 0) }))
const CROWN = dirFrom(0, 0.62)
const PARTS = Object.keys(REST) as (keyof Pose)[]
const TMP = new THREE.Vector3()

const between = ([min, max]: [number, number]) => min + Math.random() * (max - min)
const shakeOf = (face: Face, now: number) => (face.shake ?? 0) * Math.sin(now * 27)

export class Fluffy {
  readonly root = new THREE.Group() // Position on the floor.
  private readonly body = new THREE.Group() // Squash and tilt, with the pivot at the floor.
  private readonly head = new THREE.Group()
  private readonly hands = new THREE.Group()
  private readonly phone = makePhone()
  private readonly mouth = makeMouth()
  private readonly furs: Fur[] = []
  private readonly paws: THREE.Group[] = []
  private eyes: ReturnType<typeof makeEye>[] = []
  private brows: ReturnType<typeof makeBrow>[] = []
  private bow: THREE.Group | null = null
  private readonly shared: Shared = {
    time: { value: 0 }, blush: { value: 1 }, sway: { value: new THREE.Vector3() }, blocks: noBlocks(), partnerOnly: noBlocks(),
  }
  private readonly dye: Dye
  /** Coloured parts without fur. Each one knows its colour in any coat. */
  private readonly paints: { color: THREE.Color; from: THREE.Color; to: THREE.Color; pick: (coat: Palette) => THREE.Color }[] = []
  partner: Fluffy | null = null

  // Movement
  x: number
  targetX: number
  y = 0
  hopPower = 0
  vs = 0
  vroll = 0
  private vy = 0
  private squash = 0
  private crouch = 0
  private yaw: number
  private vyaw = 0
  private pitch = 0
  private vpitch = 0
  private roll = 0
  private puff = 0
  private lastX: number
  private lastY = 0
  private readonly lag = new THREE.Vector3()
  private readonly phase: number

  // Face
  readonly lookGoal = new THREE.Vector3(0, 0, 1)
  faceName: FaceName = 'calm'
  faceUntil = 0
  lastPoke: Poke | null = null
  private face: Face = FACES.calm
  private recent: FaceName[] = []
  private readonly now: Pose = { ...REST }
  private readonly speed = Object.fromEntries(PARTS.map((k) => [k, 0])) as unknown as Pose
  private lookX = 0
  private lookY = 0
  private darts = [0, 0]
  private nextDart = 0
  private blink = 0
  private blinkAt = -9
  private blinkTime = 0.2
  private nextBlink = 1.2 + Math.random() * 3

  private constructor(readonly colorName: 'pink' | 'blue', readonly side: -1 | 1) {
    this.dye = makeDye(COATS[colorName])
    this.root.add(this.body)
    this.head.position.y = 1
    this.body.add(this.head)
    this.x = this.targetX = this.lastX = side * NEAR
    this.yaw = -side * 0.36
    this.phase = side * 1.3
  }

  /** Builds a character in small slices of work. */
  static *create(colorName: 'pink' | 'blue', side: -1 | 1, density: number): Generator<void, Fluffy> {
    const fluffy = new Fluffy(colorName, side)
    yield* fluffy.build(density)
    fluffy.place(0, 0)
    return fluffy
  }

  private *build(density: number): Generator<void, void> {
    const { side } = this, coat = COATS[this.colorName], flow = new THREE.Vector3()
    const comb = (d: THREE.Vector3) => { // Fur runs away from a point on the forehead.
      flow.copy(CROWN).addScaledVector(d, -d.dot(CROWN)).negate()
      const l = flow.length()
      return flow.multiplyScalar(l > 1e-4 ? smooth(0, 0.35, l) / l : 0)
    }
    const mask = (d: THREE.Vector3) => {
      let m = 1
      for (const e of EYES) m = Math.min(m, d.y < e.dir.y ? smooth(0.115, 0.23, d.angleTo(e.dir)) : smooth(0.12, 0.29, d.angleTo(e.dir)))
      const mx = Math.atan2(d.x, d.z) / 0.10, my = (Math.asin(d.y) + 0.155) / 0.085
      // Hair above the mouth hangs down, so it needs more room there.
      if (d.z > 0) m = Math.min(m, smooth(0.5, 1.35, Math.hypot(mx, my > 0 ? my * 0.85 : my)))
      return m
    }
    const add = function* (this: Fluffy, parent: THREE.Object3D, o: Omit<FurOptions, 'dye' | 'shared'> & { dye?: Dye }) {
      const { group, fur, skin } = yield* makeFur({
        dye: this.dye, shared: this.shared, thicken: density ** -0.45, ...o, count: Math.round(o.count * density),
      })
      parent.add(group)
      this.furs.push(fur)
      if (!o.dye) {
        this.paint(skin.material.uniforms.uColor.value, (next) => skinColor(furColors(next)))
        this.paint(skin.material.uniforms.uRim.value, (next) => new THREE.Color(next.rim))
      }
      return group
    }.bind(this)
    yield* add(this.head, { count: 54000, hideBack: true, radius: 1, length: 0.15, width: 0.0046, combAmount: 0.75, droop: 0.12, cheeks: this.shared.blush, blocks: this.shared.blocks, comb, mask, seed: side + 7 })

    this.eyes = EYES.map((e) => {
      const eye = makeEye(coat, 0.175, this.shared.partnerOnly)
      eye.userData.dir = e.dir
      eye.position.copy(e.dir).multiplyScalar(0.925)
      eye.scale.set(0.94, 1.08, 1)
      this.head.add(eye)
      this.paint(eye.material.uniforms.uSkin.value, (next) => lidColor(furColors(next)))
      this.paint(eye.material.uniforms.uLidLine.value, (next) => new THREE.Color(next.line))
      return eye
    })
    this.brows = EYES.map((e) => { const b = makeBrow(e.s, coat.line); this.head.add(b); this.paint(b.material.uniforms.uColor.value, (next) => new THREE.Color(next.line)); return b })
    this.head.add(this.mouth)

    this.head.add(this.hands)
    const { phone } = this
    phone.rotation.set(-0.34, 0.12 * side, -0.1 * side)
    phone.scale.setScalar(0.92)
    this.hands.add(phone)
    for (const s of [-1, 1]) {
      const paw = yield* add(this.hands, {
        count: 11000, radius: 0.2, length: 0.07, width: 0.0042, droop: 0.12, spread: 0.12, combAmount: 0.9, seed: 20 + s + side * 3,
        comb: (d) => flow.set(-s * 0.8, 0.5, 0.25).addScaledVector(d, -d.dot(flow)),
      })
      paw.position.set(s * 0.215, -0.68, 0.84)
      paw.scale.set(1.08, 0.92, 0.95)
      paw.rotation.z = s * 0.35
      this.paws.push(paw)
    }

    if (this.colorName === 'pink') {
      const bow = new THREE.Group(), dye = makeDye(CREAM)
      for (const s of [-1, 1]) {
        const l = yield* add(bow, {
          dye, count: 7000, radius: 0.2, length: 0.042, width: 0.0034, droop: 0.03, spread: 0.1, combAmount: 0.7, seed: 40 + s,
          comb: (d) => flow.set(s, 0, 0).addScaledVector(d, -d.dot(flow)),
          // Narrow at the knot, wide and slightly notched at the outer end.
          shape: (d, out) => {
            const t = (d.x * s + 1) / 2, h = 0.055 + 0.15 * smooth(0, 0.85, t)
            return out.set(s * (0.03 + 0.3 * t - 0.05 * t * t * (1 - d.y * d.y) * 1.6), d.y * h, d.z * (0.05 + 0.055 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.15))))
          },
        })
        l.rotation.z = s * 0.1
      }
      const knot = yield* add(bow, { dye, count: 2200, radius: 0.075, length: 0.026, width: 0.0032, droop: 0, spread: 0.2, combAmount: 0.4, seed: 50, comb: () => flow.set(0, 0.6, 0) })
      knot.position.z = 0.05; knot.scale.set(0.78, 1.2, 0.85)
      const at = dirFrom(-0.62, 0.68)
      bow.position.copy(at).multiplyScalar(1.17)
      bow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), at)
      bow.rotateZ(0.5)
      bow.scale.setScalar(1.12)
      this.head.add(bow)
      this.bow = bow
    }
  }

  hop(power = 3.1) { if (this.y <= 0.001 && this.crouch <= 0) { this.crouch = 0.13; this.hopPower = power } }

  show(name: FaceName, now: number, time?: number) {
    this.face = FACES[name]
    this.faceName = name
    this.faceUntil = now + (time ?? between(this.face.time))
    // People often blink while their expression changes.
    if (Math.random() < 0.5 && !this.face.lid) this.startBlink(now)
  }
  // Picks something this character has not shown recently.
  improvise(now: number, moods: FaceName[] = ALONE) {
    const name = pickFace(moods, this.recent)
    this.recent.push(name); while (this.recent.length > Math.min(6, Math.max(0, moods.length - 2))) this.recent.shift()
    this.show(name, now)
  }
  private paint(color: THREE.Color, pick: (coat: Palette) => THREE.Color) {
    this.paints.push({ color, from: color.clone(), to: color.clone(), pick })
  }
  /** Changes colour. The new one rises through the fur, unless it has to be there at once. */
  wear(coat: Coat, atOnce: boolean) {
    const { now, next, wave } = this.dye
    // A change that was still going on carries on from about where it was.
    const progress = wave.value
    now.value.forEach((color, i) => color.lerp(next.value[i], progress))
    next.value = furColors(coat)
    wave.value = atOnce ? 1 : 0.001
    for (const paint of this.paints) { paint.from.copy(paint.color); paint.to = paint.pick(coat) }
    if (atOnce) return this.spread(0)
    if (coat.mood === 'up') this.hop(2.7)
    else this.vs -= 2.6
  }
  private spread(dt: number) {
    const { now, next, wave } = this.dye
    if (wave.value === 0) return
    wave.value = Math.min(1, wave.value + dt / WAVE_SECONDS)
    const share = smooth(0.25, 0.75, wave.value)
    for (const { color, from, to } of this.paints) color.copy(from).lerp(to, share)
    if (wave.value < 1) return
    now.value = next.value
    wave.value = 0
  }
  /** Takes on the current face at once, for people who prefer less motion. */
  settle() { for (const k of PARTS) { this.now[k] = this.face[k] ?? REST[k]; this.speed[k] = 0 } }
  startBlink(now: number) { this.blinkAt = now; this.blinkTime = 0.16 + Math.random() * 0.1 }

  update(dt: number, now: number, onLand: (who: Fluffy) => void) {
    this.spread(dt)
    // Travel in small hops when the target is far away.
    const gap = this.targetX - this.x
    if (Math.abs(gap) > 0.09 && this.y <= 0.001 && this.crouch <= 0) this.hop(2.1)
    if (this.y > 0) this.x += clamp(gap * 3.2, -2.3, 2.3) * dt
    else this.x += gap * Math.min(1, dt * 4)

    if (this.crouch > 0) {
      this.crouch -= dt
      if (this.crouch <= 0) { this.vy = this.hopPower; this.y = 0.002; this.vs = 2.2 }
    }
    if (this.y > 0) {
      this.vy -= 10.5 * dt; this.y += this.vy * dt
      if (this.y <= 0) { this.vs = Math.max(-4.2, this.vy * 1.15); this.y = 0; this.vy = 0; onLand(this) }
    }

    const { face, now: v, speed: w } = this
    for (const k of PARTS) {
      // Slightly loose springs: a face overshoots a little and settles.
      const stiff = face.slow ? 26 : k === 'lid' || k === 'lidL' || k === 'lidR' ? 330 : 150, damp = face.slow ? 9 : k[0] === 'l' ? 32 : 17
      w[k] += (((face[k] ?? REST[k]) - v[k]) * stiff - w[k] * damp) * dt
      v[k] += w[k] * dt
    }

    const shake = (face.shake ?? 0) * Math.sin(now * 27), breathe = Math.sin(now * 1.9 + this.phase) * 0.012
    const goal = this.crouch > 0 ? -0.17 : this.y > 0 ? Math.min(0.1, Math.abs(this.vy) * 0.035) : breathe + shake * 0.022
    this.vs += ((goal - this.squash) * 210 - this.vs * 12) * dt
    this.squash = clamp(this.squash + this.vs * dt, -0.27, 0.2)
    this.puff += ((face.puff ?? 0) - this.puff) * Math.min(1, dt * 7)

    // Eyes lead, the whole ball follows a little.
    const wantX = this.lookGoal.x + v.lookX * -this.side, wantY = this.lookGoal.y + v.lookY
    const nod = (face.nod ?? 0) * Math.max(0, Math.sin(now * 5.2)) * 0.09
    this.vyaw += ((-this.side * 0.30 + wantX * 0.26 - this.yaw) * 42 - this.vyaw * 9) * dt; this.yaw += this.vyaw * dt
    this.vpitch += ((-wantY * 0.17 + nod - this.pitch) * 42 - this.vpitch * 9) * dt; this.pitch += this.vpitch * dt
    const roll = this.side * (0.035 - v.tilt + v.lean * 0.13) + Math.sin(now * 0.8 + this.phase) * 0.022 - gap * 0.06 + v.wave * Math.sin(now * 7) * 0.025
    this.vroll += ((roll - this.roll) * 60 - this.vroll * 6.5) * dt; this.roll += this.vroll * dt

    // Eyes are never perfectly still. They make small, quick jumps.
    this.nextDart -= dt
    if (this.nextDart < 0) { this.darts = [(Math.random() - 0.5) * 0.16, (Math.random() - 0.5) * 0.1]; this.nextDart = 0.35 + Math.random() * 1.5 }
    const eyeSpeed = Math.min(1, dt * 16)
    this.lookX += (wantX + this.darts[0] - this.lookX) * eyeSpeed; this.lookY += (wantY + this.darts[1] - this.lookY) * eyeSpeed

    this.nextBlink -= dt
    if (this.nextBlink < 0) { this.startBlink(now); this.nextBlink = Math.random() < 0.2 ? 0.3 : 1.8 + Math.random() * 3.6 }
    const b = (now - this.blinkAt) / this.blinkTime
    this.blink = b < 0 || b > 1 ? 0 : b < 0.35 ? b / 0.35 : 1 - smooth(0.35, 1, b) // Closes fast, opens slowly.
  }

  // Moves the actual meshes. Called once per frame, however many steps ran.
  place(dt: number, now: number) {
    const { face, now: v } = this
    const sy = 1 + this.squash, sxz = (1 / Math.sqrt(sy)) * (1 + this.puff * 0.035)
    this.root.position.set(this.x - this.side * v.lean * 0.05, FLOOR + this.y, 0)
    this.body.scale.set(sxz * 1.03, sy * 0.96, sxz * 1.03)
    this.body.rotation.set(0, 0, this.roll)
    this.head.rotation.set(this.pitch, this.yaw, 0, 'YXZ')
    this.hands.position.y = Math.sin(now * 1.9 + this.phase + 0.6) * 0.008 + this.squash * 0.1

    // The phone goes behind the fur while both hands are busy.
    this.phone.position.set(-0.02 * this.side, -0.52, 1.10 - clamp(v.cover * 2, 0, 1) * 0.5)
    // The free hand waves or touches the cheek, the other one keeps the phone.
    this.paws.forEach((paw, i) => {
      const s = i ? 1 : -1, cover = clamp(v.cover, 0, 1.1)
      paw.position.set(s * 0.215, -0.68, 0.84)
      TMP.copy(dirFrom(s * 0.35, 0)).multiplyScalar(1.2)
      paw.position.lerp(TMP, cover)
      paw.position.z += Math.sin(Math.PI * clamp(cover, 0, 1)) * 0.18 // Around the face, not through it.
      if (s !== this.side) return
      const wave = clamp(v.wave, 0, 1.1), cheek = clamp(v.cheek, 0, 1.1)
      TMP.copy(dirFrom(s * (0.86 + Math.sin(now * 11) * 0.07 * wave), 0.02)).multiplyScalar(1.16)
      paw.position.lerp(TMP, wave)
      TMP.copy(dirFrom(s * 0.52, -0.33)).multiplyScalar(1.10)
      paw.position.lerp(TMP, cheek)
    })

    // Eyes. The head already turns towards the goal, so that part is taken out.
    TMP.set(clamp(this.lookX - (this.yaw + this.side * 0.30) * 0.6 - this.side * 0.05, -0.32, 0.32), clamp(this.lookY * 0.5 + 0.02, -0.28, 0.28), 1).normalize()
    this.eyes.forEach((eye, i) => {
      const u = eye.material.uniforms, own = i ? v.lidR : v.lidL, lid = clamp(Math.max(this.blink, v.lid, own), 0, 1)
      u.uLook.value.copy(TMP); u.uLid.value = lid; u.uIris.value = v.iris
      const squint = clamp(Math.max(v.squint, own > 0.05 ? own : 0), 0, 1)
      u.uSmile.value = squint
      eye.position.copy(EYES[i].dir).multiplyScalar(0.925 - lid * 0.085) // Sinks into the fur when closed.
      eye.scale.set(0.94 + v.wide * 0.05, 1.08 + v.wide * 0.10, 1)
    })

    // Brows, with a trace of movement even at rest.
    this.brows.forEach((brow, i) => {
      const s = i ? 1 : -1, idle = Math.sin(now * 1.1 + this.phase + i * 1.7) * 0.10 + this.y * 0.8 - this.blink * 0.25
      const lift = (v.raise + idle + v.cock * s * 0.6) * 0.075
      const dir = dirFrom(s * (BROW.yaw - Math.max(0, -v.worry) * 0.03), BROW.pitch + lift)
      brow.position.copy(dir).multiplyScalar(BROW.radius)
      brow.quaternion.setFromAxisAngle(dir, -s * v.worry * 0.30 + v.cock * 0.12)
    })

    const m = this.mouth.material.uniforms
    const talk = (face.talk ?? 0) * (0.5 + 0.5 * Math.sin(now * 15 + Math.sin(now * 6.3) * 2)) * (0.6 + 0.4 * Math.sin(now * 3.1))
    m.uOpen.value = clamp(v.open + talk * 0.42 + shakeOf(face, now) * 0.08 + Math.min(0.3, this.y * 0.6) + Math.sin(now * 1.9 + this.phase) * 0.015, 0, 1)
    m.uWidth.value = clamp(v.width - talk * 0.12, 0.12, 0.95)
    m.uSmile.value = v.smile; m.uRound.value = clamp(v.round, 0, 1); m.uCat.value = clamp(v.cat, 0, 1.2)
    m.uSkew.value = v.skew * this.side; m.uTongue.value = clamp(v.tongue, 0, 1.15)
    this.shared.blush.value = Math.max(0, v.blush)
    this.root.updateMatrixWorld(true)

    // Where the light is blocked: partner, both hands, bow.
    const [other, left, right, top] = this.shared.blocks.value
    if (this.partner) {
      other.set(this.partner.x, FLOOR + 1 + this.partner.y, 0, 1.02)
      this.shared.partnerOnly.value[0].copy(other)
    }
    this.paws.forEach((paw, i) => { TMP.setFromMatrixPosition(paw.matrixWorld); (i ? right : left).set(TMP.x, TMP.y, TMP.z, 0.25) })
    if (this.bow) { TMP.setFromMatrixPosition(this.bow.matrixWorld); top.set(TMP.x, TMP.y, TMP.z, 0.2) }

    // Fur trails behind the movement.
    const height = this.y + this.squash * 0.9
    if (dt > 0) {
      this.lag.set(-((this.x - this.lastX) / dt) * 0.34 - this.vyaw * 0.25, clamp(-((height - this.lastY) / dt) * 0.3, -0.9, 0.9), 0)
      this.shared.sway.value.lerp(this.lag, Math.min(1, dt * 9))
    }
    this.lastX = this.x; this.lastY = height
    this.shared.time.value = now
  }

  /** Draws only part of the fur, from 0 to 1. */
  setDetail(k: number) { for (const f of this.furs) f.geometry.instanceCount = Math.round(f.userData.full * k) }
}
