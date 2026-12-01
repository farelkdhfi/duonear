import { describe, expect, it } from 'vitest'
import { ProfileApiError, toProfileError, getProfileErrorKey } from './errors'
describe('Profile error mapping', () => {
  it.each([["PGRST301", "notAuthenticated"], ["42501", "forbidden"], ["22001", "invalidInput"], ["22P02", "invalidInput"], ["23514", "invalidInput"]])('maps code %s', (code,key) => {
    const error=toProfileError({code,message:'original'})
    expect(error).toBeInstanceOf(ProfileApiError)
    expect(error.message).toBe('original')
    expect(getProfileErrorKey(error)).toBe(key)
  })
  it.each([[401,'notAuthenticated'],[403,'forbidden'],[0,'network']])('maps status %s', (status,key) => expect(toProfileError({message:'failure',status:Number(status)}).key).toBe(key))
  it.each(['Failed to fetch','NetworkError','network request failed','Load failed'])('maps network %s', message => expect(toProfileError({message}).key).toBe('network'))
  it('handles unknown error',()=>expect(toProfileError({message:'unexpected'}).key).toBe('unknown'))
  it('handles non API error',()=>expect(getProfileErrorKey(new Error('unexpected'))).toBe('unknown'))
  it('defaults error message to key',()=>expect(new ProfileApiError('unknown').message).toBe('unknown'))
})
