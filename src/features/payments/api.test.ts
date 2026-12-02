import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPayment, getPaymentStatus } from './api'
const fetchMock=vi.fn()
beforeEach(()=>{fetchMock.mockReset();vi.stubGlobal('fetch',fetchMock)})
afterEach(()=>vi.unstubAllGlobals())
describe('payment HTTP client',()=>{
  it('posts plan and phone as JSON',async()=>{
    const data={order_id:'o',payment_url:'https://example.test/pay',amount:17999,plan_type:'plus',expires_at:'2026-12-03'}
    fetchMock.mockResolvedValue(new Response(JSON.stringify(data),{status:200}))
    const input={plan:'plus' as const,phone:'081234567890'}
    expect(await createPayment(input)).toEqual(data)
    expect(fetchMock).toHaveBeenCalledWith('/api/payments/create',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(input)})
  })
  it.each(['pending','paid','expired','failed'])('loads %s status with encoded order id',async status=>{
    const data={order_id:'a/b ?',status}
    fetchMock.mockResolvedValue(new Response(JSON.stringify(data),{status:200}))
    expect(await getPaymentStatus('a/b ?')).toEqual(data)
    expect(fetchMock).toHaveBeenCalledWith('/api/payments/a%2Fb%20%3F/status',{cache:'no-store'})
  })
  it.each([()=>createPayment({plan:'pro',phone:'081234567890'}),()=>getPaymentStatus('o')])('propagates server error',async call=>{
    fetchMock.mockResolvedValue(new Response(JSON.stringify({error:'denied'}),{status:403}))
    await expect(call()).rejects.toThrow('denied')
  })
  it('handles non-JSON error',async()=>{
    fetchMock.mockResolvedValue(new Response('unavailable',{status:502}))
    await expect(getPaymentStatus('o')).rejects.toThrow('Terjadi kesalahan')
  })
  it('propagates network failure',async()=>{
    fetchMock.mockRejectedValue(new Error('offline'))
    await expect(getPaymentStatus('o')).rejects.toThrow('offline')
  })
})
