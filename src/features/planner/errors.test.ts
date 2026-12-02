import { describe, expect, it } from 'vitest'
import { PlannerApiError, toPlannerError, getPlannerErrorKey } from './errors'
describe('Planner errors', () => {
  it.each([['42501', 'forbidden'], ['PGRST301', 'notAuthenticated'], ['PGRST116', 'notFound'], ['22007', 'invalidInput'], ['22008', 'invalidInput'], ['22P02', 'invalidInput'], ['23502', 'invalidInput'], ['23514', 'invalidInput']])('maps database code %s to %s', (code, key) => {
    const error = toPlannerError({ code, message: 'original' })
    expect(error).toBeInstanceOf(PlannerApiError)
    expect(error.key).toBe(key)
    expect(error.message).toBe('original')
    expect(getPlannerErrorKey(error)).toBe(key)
  })
  it.each([[401, 'notAuthenticated'], [403, 'forbidden'], [0, 'network'], [500, 'unknown']] as const)('maps HTTP status %s', (status, key) => {
    expect(toPlannerError({message: 'request'}, status).key).toBe(key)
  })
  it.each(['Failed to fetch', 'NetworkError', 'network request failed'])('maps network failure %s', message => expect(toPlannerError({message}).key).toBe('network'))
  it('falls back for unrecognized errors', () => {
    expect(toPlannerError({code:'UNKNOWN', message:'unexpected'}).key).toBe('unknown')
    expect(getPlannerErrorKey(new Error('unexpected'))).toBe('unknown')
    expect(new PlannerApiError('forbidden').message).toBe('forbidden')
  })
})
