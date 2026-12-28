'use client'

import { useEffect, useRef } from 'react'
import { AiMark } from './ai-mark'
import { createWave, type WaveLook } from './shader'

const MAX_PIXELS = 900
const CALM = 0.35
const SHARP = 320 // A wave of this many pixels is never the reason for slow frames.
const SLOW_MS = 42 // Some browsers stay at 30 frames per second to save power. That is not slow.
const SMALL = 130 // Below this many pixels, thinner threads would blur into each other.

/**
 * The voice of the AI: a radio wave in a circle that never stands still.
 * It costs nothing while it is off screen, and gets less sharp before it gets slow.
 */
export function AiWave({ look = 'duonear', energy = CALM, className = '' }: {
  look?: WaveLook
  /** From 0 for resting to 1 for busy. */
  energy?: number
  className?: string
}) {
  const frame = useRef<HTMLDivElement>(null)
  const goal = useRef(energy)
  useEffect(() => { goal.current = energy }, [energy])

  useEffect(() => {
    const box = frame.current
    if (!box || !('IntersectionObserver' in window)) return
    const canvas = document.createElement('canvas')
    canvas.className = 'absolute inset-0 size-full'
    const wave = createWave(canvas, look, box.clientWidth < SMALL ? 6 : 13)
    if (!wave) return // The picture below stays.
    box.append(canvas)
    box.dataset.live = 'true'

    const isStill = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let quality = Math.min(2, window.devicePixelRatio || 1)
    let request = 0, last = 0, slow = 0, isVisible = false
    let time = 20 + Math.random() * 40, level = goal.current
    const touch: [number, number, number] = [0, 0, 0]
    let touchGoal = 0

    const resize = () => {
      const side = Math.max(1, Math.round(Math.min(MAX_PIXELS, box.clientWidth * quality)))
      if (canvas.width !== side) canvas.width = canvas.height = side
    }
    const draw = () => wave.draw({ time, energy: level, touch })
    const loop = (now: number) => {
      request = requestAnimationFrame(loop)
      const passed = last ? now - last : 16
      last = now
      slow = slow * 0.95 + (passed > SLOW_MS ? 0.05 : 0)
      if (slow > 0.6 && canvas.width > SHARP) {
        quality *= 0.75
        slow = 0
        resize()
      }
      const dt = Math.min(0.05, passed / 1000)
      level += (goal.current * (0.85 + 0.15 * Math.sin(time * 1.1)) - level) * Math.min(1, dt * 3)
      touch[2] += (touchGoal - touch[2]) * Math.min(1, dt * 5)
      time += dt * (0.75 + 1.1 * level)
      draw()
    }
    const update = () => {
      cancelAnimationFrame(request)
      last = 0
      if (isStill) draw()
      else if (isVisible && !document.hidden) request = requestAnimationFrame(loop)
    }

    const sizes = new ResizeObserver(() => { resize(); if (isStill) draw() })
    const sight = new IntersectionObserver(([entry]) => { isVisible = entry.isIntersecting; update() })
    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || !isVisible) return
      const area = box.getBoundingClientRect()
      const x = ((event.clientX - area.left) / area.width) * 2 - 1, y = 1 - ((event.clientY - area.top) / area.height) * 2
      const isNear = Math.hypot(x, y) < 1.1
      touchGoal = isNear ? 1 : 0
      if (isNear) [touch[0], touch[1]] = [x, y]
    }
    sizes.observe(box)
    sight.observe(box)
    document.addEventListener('visibilitychange', update)
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => {
      cancelAnimationFrame(request)
      sizes.disconnect()
      sight.disconnect()
      document.removeEventListener('visibilitychange', update)
      window.removeEventListener('pointermove', onMove)
      wave.dispose()
      canvas.remove()
      delete box.dataset.live
    }
  }, [look])

  return (
    <div ref={frame} aria-hidden className={`group/wave relative aspect-square shrink-0 ${className}`}>
      <AiMark look={look} className="absolute inset-[5%] group-data-live/wave:hidden" />
    </div>
  )
}
