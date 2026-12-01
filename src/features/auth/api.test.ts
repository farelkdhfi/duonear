import { beforeEach, describe, expect, it, vi } from 'vitest'
import { login, register, logout } from './api'
const auth = vi.hoisted(()=>({signInWithPassword:vi.fn(),signUp:vi.fn(),signOut:vi.fn()}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth})}))
const credentials={email:'user@example.test',password:'secret123'}
const values={...credentials,username:'user123',displayName:'Test User',confirmPassword:credentials.password}
describe('Auth API',()=>{
  beforeEach(()=>{vi.resetAllMocks()})
  it('logs in with credentials',async()=>{
    const data={user:{id:'u'},session:{access_token:'dummy'}}
    auth.signInWithPassword.mockResolvedValue({data,error:null})
    await expect(login(credentials)).resolves.toEqual(data)
    expect(auth.signInWithPassword).toHaveBeenCalledWith(credentials)
  })
  it('maps login failure',async()=>{
    auth.signInWithPassword.mockResolvedValue({error:{code:'invalid_credentials',message:'invalid'}})
    await expect(login(credentials)).rejects.toMatchObject({key:'invalidCredentials'})
  })
  it('sends signup metadata but not confirmPassword',async()=>{
    const data={user:{identities:[{}]},session:null}
    auth.signUp.mockResolvedValue({data,error:null})
    await expect(register(values)).resolves.toEqual(data)
    expect(auth.signUp).toHaveBeenCalledWith({...credentials,options:{data:{username:values.username,display_name:values.displayName}}})
  })
  it('maps duplicate identity response',async()=>{
    auth.signUp.mockResolvedValue({data:{user:{identities:[]}},error:null})
    await expect(register(values)).rejects.toMatchObject({key:'emailTaken'})
  })
  it('maps signup failure',async()=>{
    auth.signUp.mockResolvedValue({error:{code:'weak_password',message:'weak'}})
    await expect(register(values)).rejects.toMatchObject({key:'weakPassword'})
  })
  it('logs out',async()=>{
    auth.signOut.mockResolvedValue({error:null})
    await expect(logout()).resolves.toBeUndefined()
    expect(auth.signOut).toHaveBeenCalledOnce()
  })
  it('maps logout failure',async()=>{
    auth.signOut.mockResolvedValue({error:{status:429,message:'limit'}})
    await expect(logout()).rejects.toMatchObject({key:'rateLimited'})
  })
})
