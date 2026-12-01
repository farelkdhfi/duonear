import { describe, expect, it } from 'vitest'
import { RelationshipApiError, toRelationshipError, getRelationshipErrorKey } from './errors'
describe('Relationship error mapping', () => {
  it.each([["PGRST301", "notAuthenticated"], ["PGRST116", "notFound"], ["42501", "forbidden"], ["P0002", "notFound"], ["22001", "invalidInput"], ["22007", "invalidInput"], ["22023", "invalidInput"], ["22P02", "invalidInput"], ["23514", "invalidInput"]])('maps code %s', (code,key) => {
    const error=toRelationshipError({code,message:'original'})
    expect(error).toBeInstanceOf(RelationshipApiError)
    expect(error.message).toBe('original')
    expect(getRelationshipErrorKey(error)).toBe(key)
  })
  it.each([[401,'notAuthenticated'],[403,'forbidden'],[0,'network']])('maps status %s', (status,key) => expect(toRelationshipError({message:'failure',status:Number(status)}).key).toBe(key))
  it.each(['Failed to fetch','NetworkError','network request failed','Load failed'])('maps network %s', message => expect(toRelationshipError({message}).key).toBe('network'))
  it.each([["CONFIRMATION_MISMATCH", "confirmationMismatch"], ["PARTNER_ALREADY_JOINED", "partnerAlreadyJoined"], ["Not authenticated", "notAuthenticated"], ["User is not part of any relationship", "noRelationship"], ["User already belongs to a relationship", "alreadyInRelationship"], ["Invalid invite code", "invalidInviteCode"], ["This relationship already has two members", "relationshipFull"], ["Relationship name cannot be empty", "invalidInput"]])('maps SQL message %s', (message,key)=>expect(toRelationshipError({message,code:'P0001'}).key).toBe(key))
  it('handles unknown error',()=>expect(toRelationshipError({message:'unexpected'}).key).toBe('unknown'))
  it('handles non API error',()=>expect(getRelationshipErrorKey(new Error('unexpected'))).toBe('unknown'))
  it('defaults error message to key',()=>expect(new RelationshipApiError('unknown').message).toBe('unknown'))
})
