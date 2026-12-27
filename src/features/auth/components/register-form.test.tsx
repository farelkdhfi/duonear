import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithQuery } from '@/tests/helpers/render'
import RegisterForm from './register-form'
const mocks=vi.hoisted(()=>({register:vi.fn(),replace:vi.fn(),oauth:vi.fn(),translate:(key:string)=>key}))
vi.mock('../api',()=>({register:mocks.register}))
vi.mock('next-intl',()=>({useTranslations:()=>mocks.translate}))
vi.mock('next/navigation',()=>({useRouter:()=>({replace:mocks.replace})}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth:{signInWithOAuth:mocks.oauth}})}))
async function start(){const user=userEvent.setup();renderWithQuery(<RegisterForm />);await user.click(screen.getByRole('button',{name:'signUpWithEmail'}));return user}
async function fill(confirmation='secret123'){
  const user=await start()
  for(const [placeholder,value] of [['farel','test_user'],['Farel Kadhafi','Test User'],['you@example.com','user@example.test'],['••••••••','secret123']]){
    await user.type(await screen.findByPlaceholderText(placeholder),value);await user.click(screen.getByRole('button',{name:'continue'}))
  }
  await screen.findByRole('button',{name:'createAccount'})
  await user.type(screen.getByPlaceholderText('••••••••'),confirmation)
  await user.click(screen.getByRole('button',{name:'createAccount'}))
}
describe('RegisterForm',()=>{
  beforeEach(()=>{vi.resetAllMocks()})
  it('blocks invalid username step',async()=>{const user=await start();await user.type(screen.getByPlaceholderText('farel'),'ab');await user.click(screen.getByRole('button',{name:'continue'}));expect(await screen.findByText('usernameMin')).toBeInTheDocument();expect(mocks.register).not.toHaveBeenCalled()})
  it('moves to the next step with Enter',async()=>{const user=await start();await user.type(screen.getByPlaceholderText('farel'),'test_user{Enter}');expect(await screen.findByPlaceholderText('Farel Kadhafi')).toBeInTheDocument();expect(mocks.register).not.toHaveBeenCalled()})
  it('returns to method selection',async()=>{const user=await start();await user.click(screen.getByRole('button',{name:'goBack'}));expect(screen.getByRole('button',{name:'signUpWithEmail'})).toBeInTheDocument()})
  it('blocks mismatched password',async()=>{await fill('different123');expect(await screen.findByText('passwordMismatch')).toBeInTheDocument();expect(mocks.register).not.toHaveBeenCalled()})
  it('submits complete registration and redirects with session',async()=>{mocks.register.mockResolvedValue({session:{}});await fill();await waitFor(()=>expect(mocks.replace).toHaveBeenCalledWith('/dashboard'));expect(mocks.register.mock.calls[0][0]).toEqual({username:'test_user',displayName:'Test User',email:'user@example.test',password:'secret123',confirmPassword:'secret123'})})
  it('shows email confirmation when session is absent',async()=>{mocks.register.mockResolvedValue({session:null});await fill();expect(await screen.findByText('emailConfirmation')).toBeInTheDocument();expect(mocks.replace).not.toHaveBeenCalled()})
})
