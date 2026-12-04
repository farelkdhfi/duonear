import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { TestLocale } from '@/tests/helpers/locale'
import type { ActiveQnaSession } from '../types'
import { AnswerInput } from './answer-input'
import { QuestionCard } from './question-card'
import { QnaReveal } from './qna-reveal'
import { QnaHistoryList } from './qna-history'
import LatestQnaCard from '@/features/dashboard/components/latest-qna-card'

vi.mock('../queries', () => ({
  useRerollQuestion: () => ({ mutate: vi.fn(), isPending: false }),
  useSubmitAnswer: () => ({ mutate: vi.fn(), isPending: false, error: null }),
  useSessionDetail: () => ({ data: completed, isLoading: false }),
  useQnaHistory: () => ({ data: [completed], isLoading: false }),
  useDeleteSession: () => ({ mutate: vi.fn() }),
  useStartNewQna: () => ({ mutate: vi.fn(), isPending: false, error: null }),
}))

const session: ActiveQnaSession = {
  session_id: 'session', question_id: 'question', category: 'love_and_us', status: 'pending',
  question_text: 'Apa kenangan favoritmu?', question_text_en: 'What is your favorite memory?',
  my_answer: null, my_submitted_at: null, partner_has_answered: false,
  created_at: '2026-12-04T00:00:00Z',
}

const completed = {
  ...session, status: 'completed', completed_at: session.created_at,
  answer_a_user_id: 'a', answer_a_text: 'Jawaban asli', answer_b_user_id: 'b', answer_b_text: 'Original answer',
}

function view(locale: 'id' | 'en', value = session) {
  return <TestLocale locale={locale}><QuestionCard session={value} /><AnswerInput session={value} /></TestLocale>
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

describe('Q&A completed-session displays', () => {
  it('localizes reveal without changing the answers', () => {
    render(<TestLocale locale="en"><QnaReveal sessionId="session" currentUserId="a" /></TestLocale>)
    expect(screen.getByText(session.question_text_en!)).toBeInTheDocument()
    expect(screen.getByText('Jawaban asli')).toBeInTheDocument()
    expect(screen.getByText('Original answer')).toBeInTheDocument()
  })
  it('localizes history', () => {
    render(<TestLocale locale="en"><QnaHistoryList currentUserId="a" /></TestLocale>)
    expect(screen.getByText(session.question_text_en!)).toBeInTheDocument()
  })
  it('localizes the latest question on the dashboard', () => {
    render(<TestLocale locale="en"><LatestQnaCard /></TestLocale>)
    expect(screen.getByText(session.question_text_en!)).toBeInTheDocument()
  })
})
