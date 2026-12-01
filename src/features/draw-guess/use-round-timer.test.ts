import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useRoundTimer } from './use-round-timer'

const NOW = new Date('2026-12-01T10:00:00.000Z')

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(NOW)
})

afterEach(() => {
  vi.useRealTimers()
})

const at = (offsetMs: number) => new Date(NOW.getTime() + offsetMs).toISOString()

describe('useRoundTimer', () => {
  it('null ketika tidak enabled', () => {
    const { result } = renderHook(() =>
      useRoundTimer({ endsAt: at(60_000), serverNow: at(0), enabled: false, onExpire: vi.fn() }),
    )
    expect(result.current.remainingMs).toBeNull()
    expect(result.current.remainingSeconds).toBeNull()
  })

  it('menghitung sisa detik (dibulatkan ke atas)', () => {
    const { result } = renderHook(() =>
      useRoundTimer({ endsAt: at(60_000), serverNow: at(0), enabled: true, onExpire: vi.fn() }),
    )
    expect(result.current.remainingSeconds).toBe(60)

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(result.current.remainingSeconds).toBe(50)
  })

  it('memakai jam server: jam device yang lebih lambat tidak mengubah sisa waktu', () => {
    // server bilang sekarang = NOW + 30 detik (jam device tertinggal 30 detik)
    const { result } = renderHook(() =>
      useRoundTimer({
        endsAt: at(60_000),
        serverNow: at(30_000),
        enabled: true,
        onExpire: vi.fn(),
      }),
    )
    // sisa menurut server = 30 detik, bukan 60
    expect(result.current.remainingSeconds).toBe(30)
  })

  it('memanggil onExpire tepat sekali saat waktu habis', () => {
    const onExpire = vi.fn()
    renderHook(() =>
      useRoundTimer({ endsAt: at(2_000), serverNow: at(0), enabled: true, onExpire }),
    )

    expect(onExpire).not.toHaveBeenCalled()

    act(() => {
      vi.advanceTimersByTime(2_500)
    })
    expect(onExpire).toHaveBeenCalledTimes(1)

    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(onExpire).toHaveBeenCalledTimes(1)
  })

  it('sisa waktu tidak pernah negatif', () => {
    const { result } = renderHook(() =>
      useRoundTimer({ endsAt: at(1_000), serverNow: at(0), enabled: true, onExpire: vi.fn() }),
    )
    act(() => {
      vi.advanceTimersByTime(5_000)
    })
    expect(result.current.remainingMs).toBe(0)
    expect(result.current.remainingSeconds).toBe(0)
  })

  it('langsung expire kalau ronde sudah lewat saat dimuat (misal refresh)', () => {
    const onExpire = vi.fn()
    renderHook(() =>
      useRoundTimer({ endsAt: at(-1_000), serverNow: at(0), enabled: true, onExpire }),
    )
    expect(onExpire).toHaveBeenCalledTimes(1)
  })
})
