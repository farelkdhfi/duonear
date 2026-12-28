// Puts both characters on stage: camera, reflection, who feels what, and a
// render loop that lowers its own quality before it drops frames.
import * as THREE from 'three'
import { Fluffy, NEAR } from './character'
import { COATS, type CoatName } from './coats'
import { APART, DUETS, POKES, REUNION, type Cue, type FaceName, type Feelings } from './faces'
import { clamp, FLOOR } from './math'
import { makeGlow, makeReflection } from './parts'

/** The part of the world that is always visible, in scene units. The poster
 *  image was rendered with exactly this frame, so it lines up with the canvas. */
export const FRAME = { halfWidth: 2.32, halfHeight: 1.95 }

export interface Point { x: number; y: number }
export interface Heads { pink: Point; blue: Point }

export interface FluffyScene {
  resize(): void
  start(): void
  stop(): void
  /** 0 puts them side by side, 1 as far apart as the screen allows. */
  setApart(value: number): void
  /** Makes both look at this position for a moment. */
  movePointer(clientX: number, clientY: number): void
  /** Limits which faces each one shows. Null lets them follow their own mood. */
  setFeelings(feelings: Feelings | null): void
  /** Changes the colour of one character. */
  setCoat(who: 'pink' | 'blue', coat: CoatName): void
  /** Pokes the character at this position. Returns false when there is none. */
  poke(clientX: number, clientY: number): boolean
  isOver(clientX: number, clientY: number): boolean
  dispose(): void
}

interface Options {
  /** Share of the full amount of fur, from 0 to 1. */
  density: number
  maxPixelRatio: number
  reducedMotion: boolean
  /** Receives where the heads are, in pixels from the canvas corner. */
  onFrame?: (heads: Heads) => void
}

interface ScheduledCue { who: Fluffy; face: FaceName; at: number }

const pickOne = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)]
const nextTask = () => new Promise<void>((resolve) => setTimeout(resolve))

/** Runs a generator a few milliseconds at a time, so scrolling stays smooth. */
async function inSlices<T>(work: Generator<void, T>, isCancelled: () => boolean): Promise<T | null> {
  let sliceStart = performance.now()
  for (;;) {
    const { done, value } = work.next()
    if (done) return value as T
    if (performance.now() - sliceStart > 8) {
      await nextTask()
      if (isCancelled()) return null
      sliceStart = performance.now()
    }
  }
}

/** Resolves to null when it was cancelled. Throws when WebGL is missing. */
export async function createFluffyScene(
  canvas: HTMLCanvasElement,
  { density, maxPixelRatio, reducedMotion, onFrame }: Options,
  isCancelled: () => boolean = () => false,
): Promise<FluffyScene | null> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setClearColor(0x000000, 0)

  const pink = await inSlices(Fluffy.create('pink', -1, density), isCancelled)
  const blue = pink && (await inSlices(Fluffy.create('blue', 1, density), isCancelled))
  if (!pink || !blue) {
    renderer.dispose()
    return null
  }
  pink.partner = blue
  blue.partner = pink

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 60)
  const world = new THREE.Group()
  const pair = [pink, blue]
  const glows = [makeGlow(COATS.pink.glow), makeGlow(COATS.blue.glow)]
  const glowGoals = glows.map((glow) => glow.material.uniforms.uColor.value.clone() as THREE.Color)
  const coats: Record<'pink' | 'blue', CoatName> = { pink: 'pink', blue: 'blue' }
  const reflection = makeReflection()
  world.add(pink.root, blue.root)
  scene.add(reflection.quad, ...glows, world)

  const pointer = new THREE.Vector2()
  const size = new THREE.Vector2(1, 1)
  const tmp = new THREE.Vector3()
  const heads: Heads = { pink: { x: 0, y: 0 }, blue: { x: 0, y: 0 } }
  const partnerOf = (f: Fluffy) => (f === pink ? blue : pink)

  let now = 0
  let apart = 0
  let zoom = 0

  /* ---------- camera ---------- */
  let ratio = Math.min(maxPixelRatio, window.devicePixelRatio || 1)

  function resize() {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1
    size.set(w, h)
    renderer.setPixelRatio(ratio)
    renderer.setSize(w, h, false)
    reflection.target.setSize(Math.ceil(w / 2), Math.ceil(h / 2))
    reflection.mat.uniforms.uPx.value.set(2 / w, 2 / h)
    camera.aspect = w / h
  }

  // Wide screens use the free space, narrow ones zoom out a little.
  const farX = () => clamp(FRAME.halfHeight * (size.x / size.y) - 1.6, 1.9, 3.2)

  function frameCamera() {
    const halfWidth = FRAME.halfWidth + Math.max(0, farX() + 1.4 - FRAME.halfWidth) * zoom
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    const distance = Math.max(halfWidth / (t * camera.aspect), FRAME.halfHeight / t)
    camera.position.set(0, 0.62, distance)
    camera.lookAt(0, 0.42, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    reflection.mat.uniforms.uFloor.value = tmp.set(0, FLOOR, 0.35).project(camera).y * 0.5 + 0.5
  }

  /* ---------- behaviour ---------- */
  let script: ScheduledCue[] = []
  let lastDuet: Cue[] | null = null
  let nextScript = 1.2
  let nextIdleHop = 3.5
  let nextGlance = 2.5
  let glance: 'viewer' | 'partner' | 'around' = 'viewer'
  let pointerAt = -99
  let missedEachOther = false
  let feelings: Feelings | null = null

  function play(cues: Cue[], a: Fluffy) {
    script = cues.map(([who, face, at]) => ({ who: who === 'a' ? a : partnerOf(a), face, at: now + at }))
    glance = 'partner'
    nextGlance = now + 3.5
    nextScript = now + 7 + Math.random() * 3
  }

  // They play a small scene together, or each one follows its own mood.
  function direct() {
    for (const cue of script) if (now >= cue.at) cue.who.show(cue.face, now)
    script = script.filter((cue) => cue.at > now)

    if (apart > 0.5) missedEachOther = true
    if (feelings) {
      // Somebody who feels sad does not start a playful scene.
    } else if (missedEachOther && apart < 0.05 && blue!.x - pink!.x < NEAR * 2 + 0.2) {
      missedEachOther = false
      play(REUNION, pickOne(pair))
    } else if (script.length === 0 && now > nextScript) {
      if (apart < 0.05 && Math.random() < 0.55) {
        lastDuet = pickOne(DUETS.filter((duet) => duet !== lastDuet))
        play(lastDuet, pickOne(pair))
      } else nextScript = now + 3 + Math.random() * 3
    }

    for (const f of pair) {
      const waiting = script.some((cue) => cue.who === f)
      if (now < f.faceUntil + (waiting ? 0.8 : 0)) continue
      if (feelings) f.improvise(now, feelings[f.colorName])
      else if (f.faceName !== 'calm') f.show('calm', now)
      else if (!waiting) f.improvise(now, apart > 0.4 ? APART : undefined)
    }
  }

  function look() {
    const followPointer = now - pointerAt < 2.6
    if (!followPointer && now > nextGlance) {
      const toPartner = apart > 0.2 ? 0.95 : 0.7
      glance = glance === 'viewer' ? (Math.random() < toPartner ? 'partner' : 'around') : 'viewer'
      nextGlance = now + (glance === 'viewer' ? 2 + Math.random() * 2 : 1.4 + Math.random() * 1.6)
    }
    for (const f of pair) {
      if (followPointer) {
        tmp.set(f.x, FLOOR + 1.1, 1).project(camera)
        f.lookGoal.set(clamp((pointer.x - tmp.x) * 1.25, -1, 1), clamp((pointer.y - tmp.y) * 0.9, -1, 1), 1)
      } else if (glance === 'partner') f.lookGoal.set(-f.side * 0.95, partnerOf(f).y * 0.5, 1)
      else if (glance === 'around') f.lookGoal.set(f.side * 0.45, 0.4, 1)
      else f.lookGoal.set(-f.side * 0.12, 0.02, 1)
    }
  }

  function onLand(f: Fluffy) {
    const other = partnerOf(f)
    if (Math.abs(f.x - other.x) < 2.4 && f.hopPower > 2.6) {
      other.vs -= 0.9
      other.vroll -= f.side * 0.5
    }
  }

  function step(dt: number) {
    now += dt
    direct()
    look()
    zoom += (apart - zoom) * Math.min(1, dt * 3.5)
    for (const f of pair) f.targetX = f.side * (NEAR + (farX() - NEAR) * apart)
    const lively = feelings ? pair.filter((f) => feelings![f.colorName].includes('happy')) : pair
    if (now > nextIdleHop && apart === 0 && lively.length > 0) {
      pickOne(lively).hop(1.9 + Math.random() * 0.8)
      nextIdleHop = now + 4.5 + Math.random() * 4
    }
    // Small steps keep the springs stable after a slow frame.
    const steps = Math.max(1, Math.ceil(dt / 0.0085))
    for (let i = 1; i <= steps; i++) for (const f of pair) f.update(dt / steps, now - dt + (dt * i) / steps, onLand)
    for (const f of pair) f.place(dt, now)
    glows.forEach((glow, i) => glow.material.uniforms.uColor.value.lerp(glowGoals[i], Math.min(1, dt * 3)))
  }

  /* ---------- drawing ---------- */
  let detail = 1
  let tick = 0

  function mirror() {
    // Same camera, mirrored world: the result lines up with the floor exactly.
    world.scale.y = -1
    world.position.y = 2 * FLOOR
    world.updateMatrixWorld(true)
    for (const f of pair) f.setDetail(detail * 0.16)
    reflection.quad.visible = false
    for (const g of glows) g.visible = false
    renderer.setRenderTarget(reflection.target)
    renderer.clear()
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    world.scale.y = 1
    world.position.y = 0
    world.updateMatrixWorld(true)
    reflection.quad.visible = true
    for (const g of glows) g.visible = true
  }

  function render() {
    frameCamera()
    glows.forEach((g, i) => {
      g.position.x = pair[i].x * 1.02
      g.material.uniforms.uLift.value = pair[i].y
    })
    if (tick++ % 2 === 0) mirror() // The blurred reflection can lag one frame.
    for (const f of pair) f.setDetail(detail)
    renderer.render(scene, camera)
    if (!onFrame) return
    for (const f of pair) {
      tmp.set(f.x, FLOOR + 2.02 + f.y, 0).project(camera)
      const head = heads[f.colorName]
      head.x = (tmp.x * 0.5 + 0.5) * size.x
      head.y = (0.5 - tmp.y * 0.5) * size.y
    }
    onFrame(heads)
  }

  let running = false
  let request = 0
  let last = 0
  let frames = 0
  let average = 0

  function loop(time: number) {
    if (!running) return
    request = requestAnimationFrame(loop)
    const elapsed = last ? time - last : 16
    last = time
    // When the device cannot keep up, lower the resolution first, then the fur.
    if (++frames > 25) {
      average = average ? average * 0.94 + elapsed * 0.06 : elapsed
      if (frames > 60 && average > 21) {
        if (ratio > 1.25) {
          ratio = Math.max(1.25, ratio * 0.8)
          resize()
        } else if (detail > 0.4) detail *= 0.8
        average = 0
        frames = 0
      }
    }
    step(clamp(elapsed / 1000, 0.001, 0.05))
    render()
  }

  function find(clientX: number, clientY: number) {
    const box = canvas.getBoundingClientRect()
    const x = ((clientX - box.left) / box.width) * 2 - 1, y = 1 - ((clientY - box.top) / box.height) * 2
    for (const f of pair) {
      tmp.set(f.x + 1.1, FLOOR + 1 + f.y, 0).project(camera)
      const edge = tmp.x
      tmp.set(f.x, FLOOR + 1 + f.y, 0).project(camera)
      if (Math.hypot(x - tmp.x, (y - tmp.y) / camera.aspect) < edge - tmp.x) return f
    }
    return null
  }

  function standStill() {
    zoom = apart
    for (const f of pair) {
      f.x = f.targetX = f.side * (NEAR + (farX() - NEAR) * apart)
      f.lookGoal.set(-f.side * 0.55, 0, 1)
      f.place(0, 0)
    }
    tick = 0 // A single frame needs an up-to-date reflection.
    render()
  }

  resize()
  frameCamera()
  for (const f of pair) f.place(0, 0)
  // Compiling shaders in the background avoids a stall on the first frame.
  await renderer.compileAsync(scene, camera)

  function stop() {
    running = false
    cancelAnimationFrame(request)
  }

  function dispose() {
    stop()
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return
      object.geometry.dispose()
      object.material.dispose()
    })
    reflection.target.dispose()
    renderer.dispose()
  }

  if (isCancelled()) {
    dispose()
    return null
  }

  return {
    resize() {
      resize()
      if (reducedMotion) standStill()
      else render()
    },
    start() {
      if (reducedMotion) return standStill()
      if (running) return
      running = true
      last = frames = average = 0
      request = requestAnimationFrame(loop)
    },
    stop,
    setApart(value) {
      if (value === apart) return
      apart = value
      if (reducedMotion) standStill()
    },
    movePointer(clientX, clientY) {
      const box = canvas.getBoundingClientRect()
      pointer.set(((clientX - box.left) / box.width) * 2 - 1, 1 - ((clientY - box.top) / box.height) * 2)
      pointerAt = now
    },
    setFeelings(next) {
      const previous = feelings
      feelings = next
      for (const f of pair) {
        const faces = next?.[f.colorName] ?? ['soft']
        if (String(faces) === String(previous?.[f.colorName] ?? ['soft'])) continue
        script = script.filter((cue) => cue.who !== f)
        nextScript = now + 2
        f.improvise(now, faces)
        if (reducedMotion) f.settle()
      }
      if (reducedMotion) standStill()
    },
    setCoat(who, coat) {
      if (coats[who] === coat) return
      coats[who] = coat
      const i = who === 'pink' ? 0 : 1
      glowGoals[i].set(COATS[coat].glow)
      pair[i].wear(COATS[coat], reducedMotion)
      if (!reducedMotion) return
      glows[i].material.uniforms.uColor.value.copy(glowGoals[i])
      standStill()
    },
    isOver: (clientX, clientY) => find(clientX, clientY) !== null,
    poke(clientX, clientY) {
      const f = find(clientX, clientY)
      if (!f) return false
      if (reducedMotion) return true
      // A different reaction each time, and the partner always notices.
      const reaction = pickOne(POKES.filter((p) => p !== f.lastPoke))
      f.lastPoke = reaction
      f.hop(reaction.hop)
      f.show(reaction.first, now, reaction.hold)
      script = [
        { who: partnerOf(f), face: reaction.other, at: now + 0.3 },
        { who: f, face: reaction.then, at: now + reaction.hold },
      ]
      nextScript = now + 4.5
      nextIdleHop = now + 5
      return true
    },
    dispose,
  }
}
