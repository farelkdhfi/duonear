import { describe, expect, it } from 'vitest'
import { ActivityApiError, toActivityError, getActivityErrorKey } from './errors'
describe('activities errors', () => {
  it.each([
    {error:{message:'jwt',code:'PGRST301'},key:'notAuthenticated'},
    {error:{message:'rls',code:'42501'},key:'forbidden'},
    {error:{message:'unauthorized',status:401},key:'notAuthenticated'},
    {error:{message:'forbidden',status:403},key:'forbidden'},
    {error:{message:'offline',status:0},key:'network'},
    {error:{message:'Failed to fetch'},key:'network'},
    {error:{message:'NetworkError'},key:'network'},
    {error:{message:'Network request failed'},key:'network'},
    {error:{message:'Load failed'},key:'network'},
    {error:{message:'unexpected'},key:'unknown'}
  ])('maps $error.message to $key', ({error,key}) => {
    const mapped = toActivityError(error)
    expect(mapped).toBeInstanceOf(ActivityApiError)
    expect(mapped.message).toBe(error.message)
    expect(getActivityErrorKey(mapped)).toBe(key)
  })
  it('handles unknown errors and default messages', () => {
    expect(getActivityErrorKey(new Error('other'))).toBe('unknown')
    expect(new ActivityApiError('unknown').message).toBe('unknown')
  })
})
