import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TestLocale } from '@/tests/helpers/locale'
import type { ActiveQnaSession, QnaSessionDetail } from '../types'
import { OpenQuestion } from './open-question'
import { Reveal } from './reveal'
import { QnaHistory } from './qna-history'
import LatestQnaCard from '@/features/dashboard/components/latest-qna-card'

vi.mock('next/image', () => ({ default: () => null }))
vi.mock('../queries', () => {
  const mutation = () => ({ mutate: vi.fn(), isPending: false, error: null })
  return {
    useRerollQuestion: mutation,
    useSubmitAnswer: mutation,
    useDeleteSession: mutation,
    useStartNewQna: mutation,
    useSessionDetail: () => ({ data: completed, isLoading: false }),
    useQnaHistory: () => ({ data: [completed], isLoading: false }),
  }
})
vi.mock('@/features/relationship/space', () => ({
  useSpace: () => ({
    you: { id: 'a', name: 'Raka', avatarUrl: null, tone: 'blue' },
    partner: { id: 'b', name: 'Nadia', avatarUrl: null, tone: 'pink' },
  }),
}))

const session: ActiveQnaSession = {
  session_id: 'session', question_id: 'question', category: 'love_and_us', status: 'pending',
  question_text: 'Apa kenangan favoritmu?', question_text_en: 'What is your favorite memory?',
  my_answer: null, my_submitted_at: null, partner_has_answered: false,
  created_at: '2026-12-04T00:00:00Z',
}

const completed: QnaSessionDetail = {
  session_id: 'session', category: session.category, question_text: session.question_text, question_text_en: session.question_text_en,
  created_at: session.created_at, status: 'completed', completed_at: session.created_at,
  answer_a_user_id: 'a', answer_a_text: 'Jawaban asli', answer_a_submitted_at: null, answer_b_user_id: 'b', answer_b_text: 'Original answer', answer_b_submitted_at: null,
}

function view(locale: 'id' | 'en', value = session) {
  return <TestLocale locale={locale}><OpenQuestion session={value} /></TestLocale>
}

describe('Q&A bilingual session', () => {
  it('switches question language without rerolling or clearing a draft', () => {
    const { rerender } = render(view('id'))
    expect(screen.getByText(session.question_text)).toBeInTheDocument()
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Draft pribadi' } })
    rerender(view('en'))
    expect(screen.getByText(session.question_text_en!)).toBeInTheDocument()
    expect(screen.queryByText(session.question_text)).not.toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveValue('Draft pribadi')
    rerender(view('id'))
    expect(screen.getByText(session.question_text)).toBeInTheDocument()
    expect(screen.getByRole('textbox')).toHaveValue('Draft pribadi')
  })
  it('clears the draft when the actual question ID changes, even if the text matches', () => {
    const { rerender } = render(view('id'))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Old draft' } })
    rerender(view('id', { ...session, question_id: 'new-question' }))
    expect(screen.getByRole('textbox')).toHaveValue('')
  })
})

describe('What you see before both have answered', () => {
  it('tells that the partner has answered, and stops offering another question', () => {
    render(view('en', { ...session, partner_has_answered: true }))
    expect(screen.getByRole('status')).toHaveTextContent('Nadia has answered')
    expect(screen.queryByRole('button', { name: 'Another question' })).not.toBeInTheDocument()
  })
  it('shows your own answer while the partner still thinks', () => {
    render(view('en', { ...session, my_answer: 'My side' }))
    expect(screen.getByText('My side')).toBeInTheDocument()
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
  })
})

describe('Q&A completed-session displays', () => {
  it('localizes reveal without changing the answers', () => {
    render(<TestLocale locale="en"><Reveal session={completed} /></TestLocale>)
    expect(screen.getByText(session.question_text_en!)).toBeInTheDocument()
    expect(screen.getByText('Jawaban asli')).toBeInTheDocument()
    expect(screen.getByText('Original answer')).toBeInTheDocument()
  })
  it('localizes history', () => {
    render(<TestLocale locale="en"><QnaHistory /></TestLocale>)
    expect(screen.getByText(session.question_text_en!)).toBeInTheDocument()
  })
  it('localizes the latest question on the dashboard', () => {
    render(<TestLocale locale="en"><LatestQnaCard /></TestLocale>)
    expect(screen.getByText(session.question_text_en!)).toBeInTheDocument()
  })
})
