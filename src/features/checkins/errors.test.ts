import { describe, expect, it } from 'vitest'
import { CheckinApiError, toCheckinError, getCheckinErrorKey } from './errors'
describe('Checkin errors', () => {
  it.each([['PGRST301', 'notAuthenticated'], ['42501', 'forbidden'], ['22001', 'invalidInput'], ['22P02', 'invalidInput'], ['23514', 'invalidInput']])('maps database code %s to %s', (code, key) => {
    const error = toCheckinError({ code, message: 'original' })
    expect(error).toBeInstanceOf(CheckinApiError)
    expect(error.key).toBe(key)
    expect(error.message).toBe('original')
    expect(getCheckinErrorKey(error)).toBe(key)
  })
  it.each([[401, 'notAuthenticated'], [403, 'forbidden'], [0, 'network'], [500, 'unknown']] as const)('maps HTTP status %s', (status, key) => {
    expect(toCheckinError({message: 'request', status}).key).toBe(key)
  })
  it.each(['Failed to fetch', 'NetworkError', 'network request failed'])('maps network failure %s', message => expect(toCheckinError({message}).key).toBe('network'))
  it('falls back for unrecognized errors', () => {
    expect(toCheckinError({code:'UNKNOWN', message:'unexpected'}).key).toBe('unknown')
    expect(getCheckinErrorKey(new Error('unexpected'))).toBe('unknown')
    expect(new CheckinApiError('forbidden').message).toBe('forbidden')
  })
})
