import { describe, expect, it } from 'vitest'
import { GoalApiError, toGoalError, getGoalErrorKey } from './errors'
describe('Goal errors', () => {
  it.each([['42501', 'forbidden'], ['PGRST301', 'notAuthenticated'], ['PGRST116', 'notFound'], ['22007', 'invalidInput'], ['22008', 'invalidInput'], ['22P02', 'invalidInput'], ['23502', 'invalidInput'], ['23514', 'invalidInput']])('maps database code %s to %s', (code, key) => {
    const error = toGoalError({ code, message: 'original' })
    expect(error).toBeInstanceOf(GoalApiError)
    expect(error.key).toBe(key)
    expect(error.message).toBe('original')
    expect(getGoalErrorKey(error)).toBe(key)
  })
  it.each([[401, 'notAuthenticated'], [403, 'forbidden'], [0, 'network'], [500, 'unknown']] as const)('maps HTTP status %s', (status, key) => {
    expect(toGoalError({message: 'request'}, status).key).toBe(key)
  })
  it.each(['Failed to fetch', 'NetworkError', 'network request failed'])('maps network failure %s', message => expect(toGoalError({message}).key).toBe('network'))
  it('falls back for unrecognized errors', () => {
    expect(toGoalError({code:'UNKNOWN', message:'unexpected'}).key).toBe('unknown')
    expect(getGoalErrorKey(new Error('unexpected'))).toBe('unknown')
    expect(new GoalApiError('forbidden').message).toBe('forbidden')
  })
})
