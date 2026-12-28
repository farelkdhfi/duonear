'use client'

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import Image from 'next/image'
import poster from '@/assets/landingpage/fluffy-pair.webp'
import type { CoatName } from './coats'
import type { FaceName, Feelings } from './faces'
import type { FluffyScene, Heads } from './scene'

/**
 * One canvas serves the whole page and moves to whichever slot is on screen.
 * Two canvases would build all the fur twice.
 */
class FluffyDirector {
  private canvas: HTMLCanvasElement | null = null
  private scene: FluffyScene | null = null
  private slot: HTMLElement | null = null
  private readonly visible = new Set<HTMLElement>()
  private readonly distances = new Map<HTMLElement, number>()
  private currentLoad = 0
  private feelings: Feelings | null = null
  private readonly coats: Record<'pink' | 'blue', CoatName> = { pink: 'pink', blue: 'blue' }

  async load() {
    // Each load has a number, so one that was abandoned can tell and stop.
    const load = ++this.currentLoad
    const isCancelled = () => load !== this.currentLoad
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const small = window.matchMedia('(max-width: 768px), (pointer: coarse)').matches
    const canvas = document.createElement('canvas')
    canvas.className = 'absolute inset-0 h-full w-full opacity-0 transition-opacity duration-700'
    try {
      const { createFluffyScene } = await import('./scene')
      if (isCancelled()) return
      const scene = await createFluffyScene(
        canvas,
        { density: small ? 0.45 : 0.9, maxPixelRatio: 2, reducedMotion, onFrame: this.placeHeads },
        isCancelled,
      )
      if (!scene) return
      this.canvas = canvas
      this.scene = scene
      scene.setFeelings(this.feelings)
      scene.setCoat('pink', this.coats.pink)
      scene.setCoat('blue', this.coats.blue)
      this.update()
    } catch {
      // No WebGL: the poster image simply stays.
    }
  }

  addSlot(slot: HTMLElement) {
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) this.visible.add(slot)
      else this.visible.delete(slot)
      this.update()
    })
    const resize = new ResizeObserver(() => {
      if (this.slot === slot) this.scene?.resize()
    })
    observer.observe(slot)
    resize.observe(slot)
    return () => {
      observer.disconnect()
      resize.disconnect()
      this.visible.delete(slot)
      if (this.slot === slot) this.leaveSlot()
    }
  }

  setDistance(slot: HTMLElement | null, distance: number) {
    if (!slot) return
    this.distances.set(slot, distance)
    if (this.slot === slot) this.scene?.setApart(distance)
  }

  movePointer(x: number, y: number) {
    if (!this.slot || !this.scene) return
    this.scene.movePointer(x, y)
    this.slot.style.cursor = this.scene.isOver(x, y) ? 'pointer' : ''
  }

  lookAt(x: number, y: number) {
    this.scene?.movePointer(x, y)
  }

  /** Limits which faces each character shows. Null lets them play freely. */
  setFeelings(feelings: Feelings | null) {
    this.feelings = feelings
    this.scene?.setFeelings(feelings)
  }

  /** Changes the colour of one character. */
  setCoat(who: 'pink' | 'blue', coat: CoatName) {
    this.coats[who] = coat
    this.scene?.setCoat(who, coat)
  }

  /** Holds one face on both, for example while somebody types a password. */
  holdFace(face: FaceName | null) {
    this.setFeelings(face && { pink: [face], blue: [face] })
  }

  poke(x: number, y: number) {
    this.scene?.poke(x, y)
  }

  dispose() {
    this.currentLoad++
    this.leaveSlot()
    this.scene?.dispose()
    this.scene = this.canvas = null
  }

  private update() {
    const { scene, canvas } = this
    if (!scene || !canvas) return
    const next = this.visible.values().next().value
    if (!next) return scene.stop() // Nothing on screen, so nothing to draw.
    if (next !== this.slot) {
      this.leaveSlot()
      this.slot = next
      next.append(canvas)
      scene.setApart(this.distances.get(next) ?? 0)
      scene.resize()
      next.dataset.live = 'true'
      requestAnimationFrame(() => canvas.classList.remove('opacity-0'))
    }
    scene.start()
  }

  private leaveSlot() {
    this.scene?.stop()
    if (this.slot) delete this.slot.dataset.live
    this.slot = null
    this.canvas?.remove()
  }

  private readonly placeHeads = ({ pink, blue }: Heads) => {
    const style = this.slot?.style
    if (!style) return
    style.setProperty('--pink-x', `${pink.x.toFixed(1)}px`)
    style.setProperty('--pink-y', `${pink.y.toFixed(1)}px`)
    style.setProperty('--blue-x', `${blue.x.toFixed(1)}px`)
    style.setProperty('--blue-y', `${blue.y.toFixed(1)}px`)
  }
}

const DirectorContext = createContext<FluffyDirector | null>(null)

export function FluffyProvider({ children }: { children: ReactNode }) {
  const [director] = useState(() => new FluffyDirector())

  useEffect(() => {
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (!('WebGL2RenderingContext' in window) || connection?.saveData) return

    // The page is readable first. The 3D part starts when the browser is idle.
    const start = () => void director.load()
    const idle = 'requestIdleCallback' in window
      ? window.requestIdleCallback(start, { timeout: 1500 })
      : null
    const timer = idle === null ? setTimeout(start, 300) : undefined

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') director.movePointer(event.clientX, event.clientY)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      if (idle !== null) window.cancelIdleCallback(idle)
      clearTimeout(timer)
      window.removeEventListener('pointermove', onMove)
      director.dispose()
    }
  }, [director])

  return <DirectorContext value={director}>{children}</DirectorContext>
}

export const useFluffyDirector = () => useContext(DirectorContext)

/** Returns a slot ref and a function that sets how far apart the pair is. */
export function useFluffySlot() {
  const director = useContext(DirectorContext)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!director || !ref.current || !('IntersectionObserver' in window)) return
    return director.addSlot(ref.current)
  }, [director])

  return useMemo(
    () => ({ ref, setDistance: (distance: number) => director?.setDistance(ref.current, distance) }),
    [director],
  )
}

interface FluffyPairProps {
  slotRef: React.RefObject<HTMLDivElement | null>
  alt: string
  priority?: boolean
  className?: string
  children?: ReactNode
}

/** Shows the poster right away and the live characters once they are ready. */
export function FluffyPair({ slotRef, alt, priority, className = '', children }: FluffyPairProps) {
  const director = useContext(DirectorContext)
  return (
    <div
      ref={slotRef}
      onClick={(event) => director?.poke(event.clientX, event.clientY)}
      className={`group/slot absolute ${className}`}
    >
      <Image
        src={poster}
        alt={alt}
        priority={priority}
        sizes="(min-width: 768px) 860px, 100vw"
        draggable={false}
        className="absolute inset-0 h-full w-full select-none object-contain transition-opacity duration-500 group-data-live/slot:opacity-0"
      />
      {children}
    </div>
  )
}
