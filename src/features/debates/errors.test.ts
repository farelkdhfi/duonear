import { describe, expect, it } from 'vitest'
import { DebateApiError, getDebateErrorKey, getDebateErrorParams, toDebateError } from './errors'
describe('debate error mapping', () => {
  it.each([
    ['PGRST301','notAuthenticated'],['PGRST116','notFound'],['42501','forbidden'],['P0002','notFound'],['22001','invalidInput'],['22P02','invalidInput'],['23514','invalidInput'],['other','unknown'],
  ])('maps %s', (code,key) => expect(toDebateError({message:'db',code}).key).toBe(key))
  it.each([[401,'notAuthenticated'],[403,'forbidden'],[429,'rateLimited'],[0,'network'],[500,'unknown']] as const)('maps HTTP %s', (status,key) => expect(toDebateError({message:'http',status}).key).toBe(key))
  it.each([['FunctionsFetchError','network'],['FunctionsHttpError','aiFailed'],['FunctionsRelayError','aiFailed']])('maps %s',(name,key)=>expect(toDebateError({message:'edge',name}).key).toBe(key))
  it('reads edge response status',()=>expect(toDebateError({message:'edge',name:'FunctionsHttpError',context:{status:429}}).key).toBe('rateLimited'))
  it('ignores malformed status',()=>expect(toDebateError({message:'edge',context:{status:'429'}}).key).toBe('unknown'))
  it.each(['failed to fetch','NetworkError','network request failed','load failed'])('maps network message %s',message=>expect(toDebateError({message}).key).toBe('network'))
  it('preserves key, message and parameters',()=>{
    const error=new DebateApiError('roomLimitReached',{message:'limit',params:{max:3}})
    expect(error.name).toBe('DebateApiError'); expect(error.message).toBe('limit')
    expect(getDebateErrorKey(error)).toBe('roomLimitReached'); expect(getDebateErrorParams(error)).toEqual({max:3})
  })
  it('handles unknown exceptions',()=>{expect(getDebateErrorKey(new Error())).toBe('unknown');expect(getDebateErrorParams(null)).toBeUndefined()})
})
