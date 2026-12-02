import { describe, expect, it } from 'vitest'
import { QnaApiError, toQnaError, getQnaErrorKey } from './errors'
describe('qna errors', () => {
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
    {error:{message:'unexpected'},key:'unknown'},
    {error:{message:'missing',code:'P0002'},key:'notFound'},
    {error:{message:'bad',code:'22P02'},key:'invalidInput'},
    {error:{message:'check',code:'23514'},key:'invalidInput'},
    {error:{message:'QNA_EXHAUSTED',code:'42501'},key:'exhausted'}
  ])('maps $error.message to $key', ({error,key}) => {
    const mapped = toQnaError(error)
    expect(mapped).toBeInstanceOf(QnaApiError)
    expect(mapped.message).toBe(error.message)
    expect(getQnaErrorKey(mapped)).toBe(key)
  })
  it('handles unknown errors and default messages', () => {
    expect(getQnaErrorKey(new Error('other'))).toBe('unknown')
    expect(new QnaApiError('unknown').message).toBe('unknown')
  })
})
