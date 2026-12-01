import { describe, expect, it } from 'vitest'
import { getMemberName } from './utils'

const members = [
  { user_id: 'u1', display_name: 'Tika', avatar_url: null },
  { user_id: 'u2', display_name: null, avatar_url: null },
]

describe('getMemberName', () => {
  it('"-" kalau userId kosong', () => {
    expect(getMemberName(members, null)).toBe('-')
  })

  it('nama member kalau ketemu', () => {
    expect(getMemberName(members, 'u1')).toBe('Tika')
  })

  it('fallback "Pasangan" kalau display_name null', () => {
    expect(getMemberName(members, 'u2')).toBe('Pasangan')
  })

  it('fallback "Pasangan" kalau member tidak ditemukan', () => {
    expect(getMemberName(members, 'unknown')).toBe('Pasangan')
  })
})
