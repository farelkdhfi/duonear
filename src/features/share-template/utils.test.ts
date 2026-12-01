import { describe, expect, it } from 'vitest'
import { getCustomGradientStyle, resolveTemplateColors } from './utils'
import { TEMPLATE_PRESETS, getFreePresets, getPresetById } from './presets'
import type { ShareTemplatePreference } from './types'

function pref(overrides: Partial<ShareTemplatePreference> = {}): ShareTemplatePreference {
  return {
    id: 'p1',
    relationship_id: 'r1',
    template_mode: 'preset',
    preset_id: 'galaxy',
    custom_color_from: null,
    custom_color_via: null,
    custom_color_to: null,
    ...overrides,
  }
}


describe('presets', () => {
  it('tepat 2 preset gratis', () => {
    const free = getFreePresets()

    expect(free.map((p) => p.id)).toEqual([
      'sunset',
      'galaxy',
    ])

    expect(
      free.every((p) => p.minPlan === 'free')
    ).toBe(true)
  })

  it('sisanya membutuhkan paket premium', () => {
    const premium = TEMPLATE_PRESETS.filter(
      (p) => p.minPlan === 'plus' || p.minPlan === 'pro'
    )

    expect(premium.length).toBeGreaterThan(0)

    expect(
      premium.length + getFreePresets().length
    ).toBe(TEMPLATE_PRESETS.length)
  })

  it('preset Ocean, Forest, dan Midnight membutuhkan Plus', () => {
    expect(getPresetById('ocean').minPlan).toBe('plus')
    expect(getPresetById('forest').minPlan).toBe('plus')
    expect(getPresetById('midnight').minPlan).toBe('plus')
  })

  it('id preset unik', () => {
    const ids = TEMPLATE_PRESETS.map((p) => p.id)

    expect(new Set(ids).size).toBe(ids.length)
  })

  it('getPresetById fallback ke preset pertama kalau tidak ketemu', () => {
    expect(getPresetById('ocean').id).toBe('ocean')

    expect(getPresetById('tidak-ada').id).toBe(
      TEMPLATE_PRESETS[0].id
    )
  })
})


describe('resolveTemplateColors', () => {
  it('default sunset kalau belum ada preferensi', () => {
    expect(resolveTemplateColors(null).gradientClass).toBe(getPresetById('sunset').gradientClass)
  })

  it('memakai preset yang dipilih', () => {
    expect(resolveTemplateColors(pref({ preset_id: 'ocean' })).gradientClass).toBe(
      getPresetById('ocean').gradientClass,
    )
  })

  it('mode custom dengan 3 warna lengkap -> class kosong (pakai inline style)', () => {
    const p = pref({
      template_mode: 'custom',
      custom_color_from: '#111111',
      custom_color_via: '#222222',
      custom_color_to: '#333333',
    })
    expect(resolveTemplateColors(p).gradientClass).toBe('')
  })

  it('mode custom tapi warna tidak lengkap -> fallback ke preset', () => {
    const p = pref({ template_mode: 'custom', custom_color_from: '#111111' })
    expect(resolveTemplateColors(p).gradientClass).toBe(getPresetById('galaxy').gradientClass)
  })
})

describe('getCustomGradientStyle', () => {
  it('undefined kalau bukan mode custom', () => {
    expect(getCustomGradientStyle(null)).toBeUndefined()
    expect(getCustomGradientStyle(pref())).toBeUndefined()
  })

  it('undefined kalau warna tidak lengkap', () => {
    expect(
      getCustomGradientStyle(pref({ template_mode: 'custom', custom_color_from: '#111111' })),
    ).toBeUndefined()
  })

  it('membentuk linear-gradient dari tiga warna', () => {
    const style = getCustomGradientStyle(
      pref({
        template_mode: 'custom',
        custom_color_from: '#111111',
        custom_color_via: '#222222',
        custom_color_to: '#333333',
      }),
    )
    expect(style?.backgroundImage).toBe(
      'linear-gradient(to bottom right, #111111, #222222, #333333)',
    )
  })
})
