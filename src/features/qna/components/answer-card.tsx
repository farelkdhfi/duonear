import type { ReactNode } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { cardClass } from '@/components/ui/card'
import type { Person } from '@/features/relationship/space'

/** One person's side of a question. */
export function AnswerCard({ person, className = '', children }: { person: Person; className?: string; children: ReactNode }) {
  return (
    <section className={cardClass(person.tone, `flex flex-col p-5 sm:p-7 ${className}`)}>
      <h2 className="mb-4 flex items-center gap-3 text-[17px] font-semibold">
        <Avatar name={person.name} url={person.avatarUrl} tone={person.tone} />
        <span className="min-w-0 truncate">{person.name}</span>
      </h2>
      {children}
    </section>
  )
}

export function AnswerText({ children }: { children: ReactNode }) {
  return <p className="whitespace-pre-line break-words text-[18px] leading-[1.6]">{children}</p>
}

/** Both answers next to each other, yours first. */
export function BothAnswers({ session, you, partner, className }: {
  session: { answer_a_user_id: string | null; answer_a_text: string | null; answer_b_text: string | null }
  you: Person
  partner: Person
  className?: string
}) {
  const { answer_a_text: a, answer_b_text: b } = session
  const [mine, theirs] = session.answer_a_user_id === you.id ? [a, b] : [b, a]
  return (
    <div className="grid gap-3 sm:gap-4 md:grid-cols-2">
      <AnswerCard person={you} className={className}><AnswerText>{mine}</AnswerText></AnswerCard>
      <AnswerCard person={partner} className={className}><AnswerText>{theirs}</AnswerText></AnswerCard>
    </div>
  )
}
