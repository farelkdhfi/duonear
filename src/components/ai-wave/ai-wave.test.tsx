import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({ createWave: vi.fn(), draw: vi.fn(), dispose: vi.fn() }))
vi.mock('./shader', () => ({ createWave: mocks.createWave }))
vi.mock('next/image', () => ({ default: () => null }))

import { AiWave } from './ai-wave'

let see: (isIntersecting: boolean) => void
let frames: FrameRequestCallback[]
let isStill: boolean

beforeEach(() => {
  vi.clearAllMocks()
  mocks.createWave.mockReturnValue({ draw: mocks.draw, dispose: mocks.dispose })
  frames = []
  isStill = false
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback))
  vi.stubGlobal('cancelAnimationFrame', () => { frames = [] })
  vi.stubGlobal('matchMedia', () => ({ matches: isStill }))
  vi.stubGlobal('ResizeObserver', class { observe() {} disconnect() {} })
  vi.stubGlobal('IntersectionObserver', class {
    constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
      see = (isIntersecting) => act(() => callback([{ isIntersecting }]))
    }
    observe() {}
    disconnect() {}
  })
})
afterEach(() => vi.unstubAllGlobals())

const playFrame = (at: number) => frames.splice(0).forEach((frame) => frame(at))

describe('AiWave', () => {
  it('moves only while it is on screen', () => {
    render(<AiWave />)
    playFrame(16)
    expect(mocks.draw).not.toHaveBeenCalled()

    see(true)
    playFrame(16)
    playFrame(32)
    expect(mocks.draw).toHaveBeenCalledTimes(2)
    const [first, second] = mocks.draw.mock.calls.map(([frame]) => frame.time)
    expect(second).toBeGreaterThan(first)

    see(false)
    playFrame(48)
    expect(mocks.draw).toHaveBeenCalledTimes(2)
  })

  it('gets less sharp when frames are slow, but not at a steady 30 frames per second', () => {
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(800)
    vi.stubGlobal('ResizeObserver', class {
      constructor(private callback: () => void) {}
      observe() { this.callback() }
      disconnect() {}
    })
    const { container } = render(<AiWave />)
    const canvas = container.querySelector('canvas')!
    see(true)
    let now = 0
    for (let frame = 0; frame < 200; frame++) playFrame((now += 33))
    expect(canvas.width).toBe(800)
    for (let frame = 0; frame < 200; frame++) playFrame((now += 80))
    expect(canvas.width).toBeLessThan(800)
    expect(canvas.width).toBeGreaterThan(200)
    vi.restoreAllMocks()
  })

  it('stays still for people who prefer less motion', () => {
    isStill = true
    render(<AiWave />)
    see(true)
    expect(mocks.draw).toHaveBeenCalledTimes(1)
    expect(frames).toHaveLength(0)
  })

  it('keeps the picture when the browser cannot draw the wave', () => {
    mocks.createWave.mockReturnValue(null)
    const { container } = render(<AiWave />)
    expect(container.querySelector('canvas')).toBeNull()
    expect(container.querySelector('[data-live]')).toBeNull()
  })

  it('cleans up after itself', () => {
    const { container, unmount } = render(<AiWave />)
    expect(container.querySelector('canvas')).not.toBeNull()
    unmount()
    expect(mocks.dispose).toHaveBeenCalledTimes(1)
  })
})
