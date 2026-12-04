import { describe, expect, it } from 'vitest'
import { getLocalizedQuestion } from './localization'

const question = { question_text: 'Apa kenangan favoritmu?', question_text_en: 'What is your favorite memory?' }

describe('Q&A question localization', () => {
  it('uses English when selected', () => {
    expect(getLocalizedQuestion(question, 'en')).toBe(question.question_text_en)
  })
  it('preserves Indonesian when selected', () => {
    expect(getLocalizedQuestion(question, 'id')).toBe(question.question_text)
  })
  it.each([null, undefined, '', '  '])('falls back for a missing translation (%s)', value => {
    expect(getLocalizedQuestion({ ...question, question_text_en: value }, 'en')).toBe(question.question_text)
  })
})
