import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { TestLocale } from '@/tests/helpers/locale'
import type { Debate, DebateMessage } from '../types'
import { DebateRoom } from './debate-room'

const state = vi.hoisted(() => ({ debate: {} as object, messages: [] as object[], ask: vi.fn(), resolve: vi.fn(), send: vi.fn() }))
vi.mock('next/image', () => ({ default: () => null }))
vi.mock('../queries', () => {
  const mutation = (mutate = vi.fn()) => ({ mutate, isPending: false, error: null })
  return {
    useDebate: () => ({ data: state.debate, isLoading: false }),
    useDebateMessages: () => ({ data: state.messages, isLoading: false }),
    useRequestAiAnalysis: () => mutation(state.ask),
    useAutoFinalVerdict: () => mutation(),
    useResolveDebate: () => mutation(state.resolve),
    useSendDebateMessage: () => mutation(state.send),
  }
})
vi.mock('@/features/relationship/space', () => {
  const you = { id: 'a', name: 'Raka', avatarUrl: null, tone: 'blue' }
  const partner = { id: 'b', name: 'Nadia', avatarUrl: null, tone: 'pink' }
  return { useSpace: () => ({ relationship: { id: 'r' }, you, partner, personOf: (id: string) => (id === 'a' ? you : partner) }) }
})

const debate: Partial<Debate> = {
  id: 'd', title: 'Call every night?', status: 'active', max_messages: 20, ai_persona: 'lembut',
  ai_processing_requested_by: null, ai_processing_started_at: null,
}
const message = (id: string, minute: number, rest: Partial<DebateMessage>): Partial<DebateMessage> => ({
  id, role: 'user', sender_id: 'a', content: id, ai_analysis: null, is_final_verdict: false,
  created_at: `2026-12-04T10:0${minute}:00Z`, ...rest,
})
const analysis = { facts: ['A fact'], opinions: [{ who: 'Nadia', view: 'likes quiet evenings' }], common_ground: 'You both want to stay close', summary: 'In short' }
const answer = (id: string, minute: number, isFinal = false) =>
  message(id, minute, { role: 'ai', sender_id: null, is_final_verdict: isFinal, ai_analysis: analysis as unknown as DebateMessage['ai_analysis'] })

const view = (messages: object[], changes: Partial<Debate> = {}) => {
  Object.assign(state, { debate: { ...debate, ...changes }, messages })
  render(<TestLocale locale="en"><DebateRoom debateId="d" /></TestLocale>)
}
const askButton = () => screen.getByRole('button', { name: 'Ask the AI' })

describe('Debate room', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Element.prototype.scrollIntoView = vi.fn()
  })

  it('only offers the AI when there is something new to read', () => {
    view([message('First', 1, {}), answer('ai', 2)])
    expect(askButton()).toBeDisabled()
  })

  it('asks the chosen provider about new messages', () => {
    view([answer('ai', 1), message('Later', 2, {})])
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'groq' } })
    fireEvent.click(askButton())
    expect(state.ask).toHaveBeenCalledWith({ debateId: 'd', mode: 'comment', provider: 'groq' })
  })

  it('sends with Enter and keeps Shift+Enter for a new line', () => {
    view([])
    const field = screen.getByRole('textbox')
    fireEvent.change(field, { target: { value: '  Hi there ' } })
    fireEvent.keyDown(field, { key: 'Enter', shiftKey: true })
    expect(state.send).not.toHaveBeenCalled()
    fireEvent.keyDown(field, { key: 'Enter' })
    expect(state.send).toHaveBeenCalledWith({ debateId: 'd', content: 'Hi there' }, expect.anything())
  })

  it('asks before it ends the debate', () => {
    view([message('First', 1, {})])
    fireEvent.click(screen.getByRole('button', { name: 'End' }))
    expect(state.resolve).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: 'End debate' }))
    expect(state.resolve).toHaveBeenCalledWith('d', expect.anything())
  })

  it('shows the verdict and closes the conversation', () => {
    view([message('First', 1, {}), answer('verdict', 2, true)], { status: 'resolved' })
    expect(screen.getByRole('heading', { name: 'Final verdict' })).toBeInTheDocument()
    expect(screen.getByText('Nadia: likes quiet evenings')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })
})
