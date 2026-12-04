/** Display only: do not translate user answers or change question identity. */
export function getLocalizedQuestion(
  question: { question_text: string; question_text_en?: string | null },
  locale: string,
): string {
  return locale === 'en' && question.question_text_en?.trim()
    ? question.question_text_en
    : question.question_text;
}
