import { act, render } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../queries', () => ({
  useAddScreenTime: vi.fn(),
}))

import { useAddScreenTime } from '../queries'
import { ScreenTimeTracker } from './screen-time-tracker'

const addTime = vi.fn()

function setVisibility(state: DocumentVisibilityState) {
  Object.defineProperty(document, 'visibilityState', {
    configurable: true,
    value: state,
  })

  document.dispatchEvent(new Event('visibilitychange'))
}

function advance(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

beforeEach(() => {
  vi.useFakeTimers()
  addTime.mockReset()

  vi.mocked(useAddScreenTime).mockReturnValue({
    mutate: addTime,
  } as never)

  setVisibility('visible')
})

describe('ScreenTimeTracker', () => {
  it('does not send heartbeat before 30 seconds', () => {
    render(<ScreenTimeTracker />)

    advance(29_999)

    expect(addTime).not.toHaveBeenCalled()
  })

  it('records 30 seconds when visible', () => {
    render(<ScreenTimeTracker />)

    advance(30_000)

    expect(addTime).toHaveBeenCalledTimes(1)
    expect(addTime).toHaveBeenCalledWith(30)
  })

  it('continues tracking while visible', () => {
    render(<ScreenTimeTracker />)

    advance(90_000)

    expect(addTime).toHaveBeenCalledTimes(3)
  })

  it('does not track while hidden', () => {
    setVisibility('hidden')

    render(<ScreenTimeTracker />)

    advance(60_000)

    expect(addTime).not.toHaveBeenCalled()
  })

  it('resumes tracking when visible again', () => {
    render(<ScreenTimeTracker />)

    setVisibility('hidden')
    advance(30_000)

    expect(addTime).not.toHaveBeenCalled()

    setVisibility('visible')
    advance(30_000)

    expect(addTime).toHaveBeenCalledTimes(1)
    expect(addTime).toHaveBeenCalledWith(30)
  })

  it('stops tracking after unmount', () => {
    const { unmount } = render(<ScreenTimeTracker />)

    advance(30_000)

    unmount()

    advance(90_000)

    expect(addTime).toHaveBeenCalledTimes(1)
  })

  it('does not count hidden duration as visible time', () => {
    setVisibility('hidden')

    render(<ScreenTimeTracker />)

    advance(25_000)

    setVisibility('visible')

    advance(5_000)

    const total = addTime.mock.calls.reduce(
      (sum, [seconds]) => sum + seconds,
      0,
    )

    expect(total).toBeLessThanOrEqual(5)
  })

    it('records exactly 5 seconds after being hidden for 25 seconds', () => {
    setVisibility('hidden')
    render(<ScreenTimeTracker />)

    advance(25_000)
    setVisibility('visible')
    advance(5_000)

    expect(addTime).toHaveBeenCalledTimes(1)
    expect(addTime).toHaveBeenCalledWith(5)
  })

  it('preserves visible duration when the page becomes hidden', () => {
    render(<ScreenTimeTracker />)

    advance(10_000)
    setVisibility('hidden')
    advance(20_000)

    expect(addTime).toHaveBeenCalledTimes(1)
    expect(addTime).toHaveBeenCalledWith(10)
  })

  it('accumulates multiple visible periods correctly', () => {
    render(<ScreenTimeTracker />)

    advance(5_000)
    setVisibility('hidden')

    advance(10_000)
    setVisibility('visible')

    advance(10_000)
    setVisibility('hidden')

    advance(5_000)

    expect(addTime).toHaveBeenCalledTimes(1)
    expect(addTime).toHaveBeenCalledWith(15)
  })

  it('preserves fractional seconds across heartbeats', () => {
    setVisibility('hidden')
    render(<ScreenTimeTracker />)

    advance(29_500)
    setVisibility('visible')
    advance(500)

    expect(addTime).not.toHaveBeenCalled()

    advance(500)
    setVisibility('hidden')
    advance(29_500)

    expect(addTime).toHaveBeenCalledTimes(1)
    expect(addTime).toHaveBeenCalledWith(1)
  })

  it('does not continue counting after becoming hidden', () => {
    render(<ScreenTimeTracker />)

    advance(10_000)
    setVisibility('hidden')
    advance(110_000)

    expect(addTime).toHaveBeenCalledTimes(1)
    expect(addTime).toHaveBeenCalledWith(10)
  })

    it('does not track while waiting for the exclusive lock', () => {
    const original = Object.getOwnPropertyDescriptor(
      navigator,
      'locks',
    )

    const request = vi.fn(
      () => new Promise<void>(() => {}),
    )

    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: { request },
    })

    const { unmount } = render(<ScreenTimeTracker />)

    try {
      advance(90_000)

      expect(request).toHaveBeenCalledTimes(1)
      expect(request).toHaveBeenCalledWith(
        'duonear:screen-time-tracker',
        expect.objectContaining({
          mode: 'exclusive',
        }),
        expect.any(Function),
      )
      expect(addTime).not.toHaveBeenCalled()
    } finally {
      unmount()

      if (original) {
        Object.defineProperty(
          navigator,
          'locks',
          original,
        )
      } else {
        Reflect.deleteProperty(navigator, 'locks')
      }
    }
  })

  it('tracks only after acquiring the exclusive lock', async () => {
    const original = Object.getOwnPropertyDescriptor(
      navigator,
      'locks',
    )

    let acquire: (() => void) | undefined

    const request = vi.fn(
      (
        _name: string,
        _options: unknown,
        callback: () => Promise<void>,
      ) =>
        new Promise<void>((resolve, reject) => {
          acquire = () => {
            callback().then(resolve, reject)
          }
        }),
    )

    Object.defineProperty(navigator, 'locks', {
      configurable: true,
      value: { request },
    })

    const { unmount } = render(<ScreenTimeTracker />)

    try {
      advance(30_000)
      expect(addTime).not.toHaveBeenCalled()

      await act(async () => {
        acquire?.()
      })

      advance(30_000)

      expect(addTime).toHaveBeenCalledTimes(1)
      expect(addTime).toHaveBeenCalledWith(30)
    } finally {
      await act(async () => {
        unmount()
      })

      if (original) {
        Object.defineProperty(
          navigator,
          'locks',
          original,
        )
      } else {
        Reflect.deleteProperty(navigator, 'locks')
      }
    }
  })
})