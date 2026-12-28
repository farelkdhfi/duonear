'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Eraser } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import type { Stroke } from '../types'

const COLORS = [
  { name: 'black', value: '#171717' },
  { name: 'red', value: '#ef4444' },
  { name: 'orange', value: '#f97316' },
  { name: 'yellow', value: '#eab308' },
  { name: 'green', value: '#22c55e' },
  { name: 'blue', value: '#3b82f6' },
  { name: 'purple', value: '#a855f7' },
  { name: 'pink', value: '#ec4899' },
] as const
const SIZES = [{ name: 'thin', value: 3 }, { name: 'medium', value: 7 }, { name: 'thick', value: 14 }] as const
const BASE_WIDTH = 600
const FLUSH_MS = 50

interface DrawCanvasProps {
  roundId: string
  isDrawer: boolean
  locked: boolean // true setelah ronde selesai: tidak bisa menggambar lagi
}

export default function DrawCanvas({ roundId, isDrawer, locked }: DrawCanvasProps) {
  const t = useTranslations('drawGuess.canvas')
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const channelRef = useRef<ReturnType<ReturnType<typeof createClient>['channel']> | null>(null)
  const readyRef = useRef(false)

  const strokesRef = useRef<Stroke[]>([])
  const currentRef = useRef<Stroke | null>(null)
  const pendingRef = useRef<[number, number][]>([])
  const flushTimerRef = useRef<number | null>(null)

  const [color, setColor] = useState<string>(COLORS[0].value)
  const [size, setSize] = useState<number>(SIZES[1].value)
  const canDraw = isDrawer && !locked

  /* ---------------- rendering ---------------- */

  const drawSegment = useCallback(
    (stroke: Stroke, from: [number, number], to: [number, number]) => {
      const canvas = canvasRef.current
      const ctx = canvas?.getContext('2d')
      if (!canvas || !ctx) return

      ctx.strokeStyle = stroke.color
      ctx.fillStyle = stroke.color
      ctx.lineWidth = (stroke.size * canvas.width) / BASE_WIDTH
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'

      ctx.beginPath()
      ctx.moveTo(from[0] * canvas.width, from[1] * canvas.height)
      ctx.lineTo(to[0] * canvas.width, to[1] * canvas.height)
      ctx.stroke()
    },
    [],
  )

  const renderAll = useCallback(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    for (const stroke of strokesRef.current) {
      const pts = stroke.points
      if (pts.length === 1) drawSegment(stroke, pts[0], pts[0])
      for (let i = 1; i < pts.length; i++) drawSegment(stroke, pts[i - 1], pts[i])
    }
  }, [drawSegment])

  /* ---------------- ukuran canvas ---------------- */

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return

    const resize = () => {
      const dpr = window.devicePixelRatio || 1
      const width = wrap.clientWidth
      canvas.width = Math.round(width * dpr)
      canvas.height = Math.round(width * 0.75 * dpr) // rasio 4:3
      renderAll()
    }

    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [renderAll])

  /* ---------------- broadcast channel ---------------- */

  useEffect(() => {
    strokesRef.current = []
    renderAll()

    const supabase = createClient()
    const channel = supabase.channel(`draw-strokes-${roundId}`, {
      config: { broadcast: { self: false } },
    })

    channel
      .on('broadcast', { event: 'stroke' }, ({ payload }) => {
        if (isDrawer) return
        const { id, color, size, points } = payload as Stroke

        let stroke = strokesRef.current.find((s) => s.id === id)
        if (!stroke) {
          stroke = { id, color, size, points: [] }
          strokesRef.current.push(stroke)
        }

        for (const p of points) {
          const last = stroke.points[stroke.points.length - 1]
          stroke.points.push(p)
          drawSegment(stroke, last ?? p, p)
        }
      })
      .on('broadcast', { event: 'clear' }, () => {
        if (isDrawer) return
        strokesRef.current = []
        renderAll()
      })
      .on('broadcast', { event: 'sync-state' }, ({ payload }) => {
        if (isDrawer) return
        strokesRef.current = (payload as { strokes: Stroke[] }).strokes
        renderAll()
      })
      .on('broadcast', { event: 'sync-request' }, () => {
        if (!isDrawer) return
        channel.send({
          type: 'broadcast',
          event: 'sync-state',
          payload: { strokes: strokesRef.current },
        })
      })
      .subscribe((status) => {
        if (status === 'SUBSCRIBED') {
          readyRef.current = true
          // pasangan yang baru masuk atau reconnect minta gambar yang sudah ada
          if (!isDrawer) {
            channel.send({ type: 'broadcast', event: 'sync-request', payload: {} })
          }
        }
      })

    channelRef.current = channel

    return () => {
      readyRef.current = false
      if (flushTimerRef.current) window.clearTimeout(flushTimerRef.current)
      supabase.removeChannel(channel)
      channelRef.current = null
    }
  }, [roundId, isDrawer, drawSegment, renderAll])

  /* ---------------- input penggambar ---------------- */

  const flush = useCallback(() => {
    flushTimerRef.current = null
    const stroke = currentRef.current
    const points = pendingRef.current
    if (!stroke || points.length === 0 || !readyRef.current) return

    pendingRef.current = []
    channelRef.current?.send({
      type: 'broadcast',
      event: 'stroke',
      payload: { id: stroke.id, color: stroke.color, size: stroke.size, points },
    })
  }, [])

  function getPoint(e: React.PointerEvent): [number, number] {
    const rect = canvasRef.current!.getBoundingClientRect()
    const x = Math.min(Math.max((e.clientX - rect.left) / rect.width, 0), 1)
    const y = Math.min(Math.max((e.clientY - rect.top) / rect.height, 0), 1)
    return [Math.round(x * 10000) / 10000, Math.round(y * 10000) / 10000]
  }

  function handlePointerDown(e: React.PointerEvent) {
    if (!canDraw) return
    e.currentTarget.setPointerCapture(e.pointerId)

    const p = getPoint(e)
    const stroke: Stroke = {
      id: crypto.randomUUID(),
      color,
      size,
      points: [p],
    }

    strokesRef.current.push(stroke)
    currentRef.current = stroke
    pendingRef.current = [p]
    drawSegment(stroke, p, p)

    if (!flushTimerRef.current) flushTimerRef.current = window.setTimeout(flush, FLUSH_MS)
  }

  function handlePointerMove(e: React.PointerEvent) {
    const stroke = currentRef.current
    if (!canDraw || !stroke) return

    const p = getPoint(e)
    const last = stroke.points[stroke.points.length - 1]
    stroke.points.push(p)
    pendingRef.current.push(p)
    drawSegment(stroke, last, p)

    if (!flushTimerRef.current) flushTimerRef.current = window.setTimeout(flush, FLUSH_MS)
  }

  function handlePointerUp() {
    if (!currentRef.current) return
    flush()
    currentRef.current = null
  }

  function handleClear() {
    if (!canDraw) return
    strokesRef.current = []
    renderAll()
    channelRef.current?.send({ type: 'broadcast', event: 'clear', payload: {} })
  }

  return (
    <div className="min-w-0 space-y-3">
      <div ref={wrapRef} className="aspect-[4/3] w-full overflow-hidden rounded-[28px] bg-white">
        <canvas
          ref={canvasRef}
          role="img"
          aria-label={t('label')}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`block size-full touch-none ${canDraw ? 'cursor-crosshair' : 'cursor-default'}`}
        />
      </div>

      {canDraw && (
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[28px] bg-surface px-3 py-2">
          <div role="group" aria-label={t('colors')} className="flex flex-1 justify-between sm:flex-none sm:gap-1">
            {COLORS.map(({ name, value }) => (
              <button
                key={name}
                type="button"
                aria-label={t(`color.${name}`)}
                aria-pressed={color === value}
                onClick={() => setColor(value)}
                className="group grid size-10 place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-blush"
              >
                <span style={{ backgroundColor: value }} className="size-7 rounded-full ring-1 ring-white/25 transition duration-200 group-aria-pressed:scale-110 group-aria-pressed:ring-3 group-aria-pressed:ring-white" />
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1 max-sm:w-full max-sm:justify-between">
            <div role="group" aria-label={t('sizes')} className="flex gap-1">
              {SIZES.map(({ name, value }) => (
                <button
                  key={name}
                  type="button"
                  aria-label={t(`size.${name}`)}
                  aria-pressed={size === value}
                  onClick={() => setSize(value)}
                  className="grid size-10 place-items-center rounded-full text-soft transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-blush aria-pressed:bg-white aria-pressed:text-ink"
                >
                  <span className="rounded-full bg-current" style={{ width: value + 3, height: value + 3 }} />
                </button>
              ))}
            </div>
            <Button variant="quiet" size="sm" onClick={handleClear}><Eraser size={16} aria-hidden />{t('clear')}</Button>
          </div>
        </div>
      )}
    </div>
  )
}
