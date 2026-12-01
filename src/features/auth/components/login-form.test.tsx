import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { renderWithQuery } from '@/tests/helpers/render'
import { AuthApiError } from '../errors'
import LoginForm from './login-form'
const mocks=vi.hoisted(()=>({login:vi.fn(),replace:vi.fn(),oauth:vi.fn(),translate:(key:string)=>key}))
vi.mock('../api',()=>({login:mocks.login}))
vi.mock('next-intl',()=>({useTranslations:()=>mocks.translate}))
vi.mock('next/navigation',()=>({useRouter:()=>({replace:mocks.replace})}))
vi.mock('@/lib/supabase/client',()=>({createClient:()=>({auth:{signInWithOAuth:mocks.oauth}})}))
async function submit(password='secret123'){
  const user=userEvent.setup();renderWithQuery(<LoginForm />)
  await user.type(screen.getByLabelText('email'),'user@example.test');await user.type(screen.getByLabelText('password'),password);await user.click(screen.getByRole('button',{name:'signIn'}))
}
describe('LoginForm',()=>{
  beforeEach(()=>{vi.resetAllMocks()})
  it('toggles password visibility',async()=>{const user=userEvent.setup();renderWithQuery(<LoginForm />);const input=screen.getByLabelText('password');expect(input).toHaveAttribute('type','password');await user.click(screen.getByRole('button',{name:'showPassword'}));expect(input).toHaveAttribute('type','text');await user.click(screen.getByRole('button',{name:'hidePassword'}));expect(input).toHaveAttribute('type','password')})
  it('blocks short password before API call',async()=>{await submit('123');expect(await screen.findByText('passwordMin')).toBeInTheDocument();expect(mocks.login).not.toHaveBeenCalled()})
  it('submits valid credentials and redirects',async()=>{mocks.login.mockResolvedValue({});await submit();await waitFor(()=>expect(mocks.replace).toHaveBeenCalledWith('/dashboard'));expect(mocks.login.mock.calls[0][0]).toEqual({email:'user@example.test',password:'secret123'})})
  it('shows translated login failure without redirect',async()=>{mocks.login.mockRejectedValue(new AuthApiError('invalidCredentials'));await submit();expect(await screen.findByText('invalidCredentials')).toBeInTheDocument();expect(mocks.replace).not.toHaveBeenCalled()})
  it('requests Google OAuth with callback',async()=>{mocks.oauth.mockResolvedValue({error:null});renderWithQuery(<LoginForm />);await userEvent.click(screen.getByRole('button',{name:'continueWithGoogle'}));expect(mocks.oauth).toHaveBeenCalledWith({provider:'google',options:{redirectTo:`${window.location.origin}/auth/callback`}})})
})
