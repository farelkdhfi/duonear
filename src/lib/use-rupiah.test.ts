import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useRupiah } from './use-rupiah'
const number=vi.hoisted(()=>vi.fn())
vi.mock('next-intl',()=>({useFormatter:()=>({number})}))
describe('useRupiah',()=>{
  it('formats regular IDR using active formatter',()=>{number.mockReturnValue('Rp15.000');const {result}=renderHook(()=>useRupiah());expect(result.current.rupiah(15000)).toBe('Rp15.000');expect(number).toHaveBeenCalledWith(15000,{style:'currency',currency:'IDR',currencyDisplay:'narrowSymbol',maximumFractionDigits:0})})
  it('formats compact IDR using active formatter',()=>{number.mockReturnValue('Rp1 jt');const {result}=renderHook(()=>useRupiah());expect(result.current.rupiahCompact(1000000)).toBe('Rp1 jt');expect(number).toHaveBeenCalledWith(1000000,{style:'currency',currency:'IDR',currencyDisplay:'narrowSymbol',notation:'compact',maximumFractionDigits:1})})
})
