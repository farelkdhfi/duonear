import { describe, expect, it } from 'vitest'
import { isActivePath, navGroups, navItems } from './nav-config'

describe('menu', () => {
  it('lists every page exactly once', () => {
    expect(navGroups.flatMap((group) => group.items).sort()).toEqual(Object.keys(navItems).sort())
  })
  it('marks a page and its subpages as active, but not a page with a similar name', () => {
    expect(isActivePath('/goals', '/goals')).toBe(true)
    expect(isActivePath('/goals/1', '/goals')).toBe(true)
    expect(isActivePath('/goals-archive', '/goals')).toBe(false)
    expect(isActivePath(null, '/goals')).toBe(false)
  })
})
