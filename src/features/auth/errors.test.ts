import { describe, expect, it } from 'vitest'
import { AuthApiError, toAuthError, getAuthErrorKey } from './errors'
describe('Auth error mapping', () => {
  it.each([["invalid_credentials", "invalidCredentials"], ["email_not_confirmed", "emailNotConfirmed"], ["user_already_exists", "emailTaken"], ["email_exists", "emailTaken"], ["weak_password", "weakPassword"], ["over_request_rate_limit", "rateLimited"], ["over_email_send_rate_limit", "rateLimited"], ["email_address_invalid", "invalidEmail"], ["signup_disabled", "signupDisabled"], ["user_banned", "userBanned"]])('maps code %s', (code,key) => {
    const error=toAuthError({code,message:'original'})
    expect(error).toBeInstanceOf(AuthApiError)
    expect(error.message).toBe('original')
    expect(getAuthErrorKey(error)).toBe(key)
  })
  it.each([[429,'rateLimited'],[0,'network']])('maps status %s', (status,key) => expect(toAuthError({message:'failure',status:Number(status)}).key).toBe(key))
  it('maps retryable fetch',()=>expect(toAuthError({message:'failure',name:'AuthRetryableFetchError'}).key).toBe('network'))
  it('maps legacy credentials',()=>expect(toAuthError({message:'Invalid login credentials'}).key).toBe('invalidCredentials'))
  it('handles unknown error',()=>expect(toAuthError({message:'unexpected'}).key).toBe('unknown'))
  it('handles non API error',()=>expect(getAuthErrorKey(new Error('unexpected'))).toBe('unknown'))
  it('defaults error message to key',()=>expect(new AuthApiError('unknown').message).toBe('unknown'))
})
