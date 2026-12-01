import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createFakeSupabase, callsFor } from '@/tests/helpers/fake-supabase'
import { getMyProfile, updateMyProfile, updateMyAvatar } from './api'
const mocks=vi.hoisted(()=>({createClient:vi.fn(),upload:vi.fn(),getPublicUrl:vi.fn(),bucket:vi.fn()}))
vi.mock('@/lib/supabase/client',()=>({createClient:mocks.createClient}))
const user={id:'user-a'}
const profile={id:user.id,display_name:'Test'}
const file=()=>new File(['image'],'avatar.png',{type:'image/png'})
function setup(config:Parameters<typeof createFakeSupabase>[0]={}, currentUser:{id:string}|null=user){
  const client=createFakeSupabase(config,currentUser)
  mocks.bucket.mockReturnValue({upload:mocks.upload,getPublicUrl:mocks.getPublicUrl})
  mocks.createClient.mockReturnValue({...client,storage:{from:mocks.bucket}})
  return client
}
describe('Profile API',()=>{
  beforeEach(()=>{vi.resetAllMocks();vi.useFakeTimers();vi.setSystemTime(new Date('2026-06-15T12:00:00Z'))})
  it('reads only current profile',async()=>{const client=setup({'profiles.select':{data:profile}});await expect(getMyProfile()).resolves.toEqual(profile);expect(callsFor(client,'profiles','select')[0].filters).toContainEqual(['eq','id',user.id])})
  it('updates current profile with timestamp',async()=>{const client=setup({'profiles.update':{data:profile}});await expect(updateMyProfile({display_name:'Test'})).resolves.toEqual(profile);expect(callsFor(client,'profiles','update')[0]).toMatchObject({payload:{display_name:'Test',updated_at:'2026-06-15T12:00:00.000Z'},filters:[['eq','id',user.id]]})})
  it('uploads avatar to user path and persists URL',async()=>{
    const client=setup({'profiles.update':{data:profile}});const image=file();const path=`${user.id}/avatar-${Date.now()}.png`;const publicUrl='https://example.test/avatar.png'
    mocks.upload.mockResolvedValue({error:null});mocks.getPublicUrl.mockReturnValue({data:{publicUrl}})
    await expect(updateMyAvatar(image)).resolves.toEqual(profile)
    expect(mocks.bucket).toHaveBeenCalledWith('avatars');expect(mocks.upload).toHaveBeenCalledWith(path,image,{cacheControl:'3600',upsert:false});expect(mocks.getPublicUrl).toHaveBeenCalledWith(path)
    expect(callsFor(client,'profiles','update')[0]).toMatchObject({payload:{avatar_url:publicUrl},filters:[['eq','id',user.id]]})
  })
  it.each([['read',()=>getMyProfile()],['update',()=>updateMyProfile({username:'test'})],['avatar',()=>updateMyAvatar(file())]] as const)('blocks unauthenticated %s',async(_label,call)=>{const client=setup({},null);await expect(call()).rejects.toMatchObject({key:'notAuthenticated'});expect(client.from).not.toHaveBeenCalled();expect(mocks.upload).not.toHaveBeenCalled()})
  it('maps read error',async()=>{setup({'profiles.select':{error:{code:'42501',message:'denied'}}});await expect(getMyProfile()).rejects.toMatchObject({key:'forbidden'})})
  it('maps update error',async()=>{setup({'profiles.update':{error:{code:'22001',message:'long'}}});await expect(updateMyProfile({username:'test'})).rejects.toMatchObject({key:'invalidInput'})})
  it('stops after upload error',async()=>{const client=setup();mocks.upload.mockResolvedValue({error:{status:403,message:'denied'}});await expect(updateMyAvatar(file())).rejects.toMatchObject({key:'forbidden'});expect(client.from).not.toHaveBeenCalled();expect(mocks.getPublicUrl).not.toHaveBeenCalled()})
  it('maps avatar profile write failure',async()=>{setup({'profiles.update':{error:{code:'42501',message:'denied'}}});mocks.upload.mockResolvedValue({error:null});mocks.getPublicUrl.mockReturnValue({data:{publicUrl:'https://example.test/avatar.png'}});await expect(updateMyAvatar(file())).rejects.toMatchObject({key:'forbidden'})})
})
