import { describe, expect, it } from 'vitest'
import { normalizePhone } from './phone'

describe('normalizePhone', () => {
  it.each([
    ['081234567890', '081234567890'],
    ['0812-3456-7890', '081234567890'],
    ['0812 3456 7890', '081234567890'],
    ['+6281234567890', '081234567890'],
    ['6281234567890', '081234567890'],
    ['81234567890', '081234567890'],
    ['  081234567890  ', '081234567890'],
  ])('menormalkan "%s" -> %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected)
  })

  it.each([
    [''],
    ['abc'],
    ['0812'], // terlalu pendek
    ['0812345678901234'], // terlalu panjang
    ['021234567890'], // bukan nomor seluler (tidak diawali 08)
    ['+1 415 555 0100'], // nomor luar negeri
  ])('menolak "%s"', (input) => {
    expect(normalizePhone(input)).toBeNull()
  })
})
