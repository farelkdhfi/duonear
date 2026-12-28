import { useFormatter } from 'next-intl'
import { Avatar } from '@/components/ui/avatar'
import type { Person } from '@/features/relationship/space'
import type { DebateMessage } from '../types'

const looks = {
  blue: 'bg-[#1f3a57] rounded-br-lg',
  pink: 'bg-[#472839] rounded-bl-lg',
}

/** You on the right in blue, your partner on the left in pink. */
export function ChatBubble({ message, person, isMine, continues }: {
  message: DebateMessage
  person: Person
  isMine: boolean
  /** The message right above is from the same person. */
  continues: boolean
}) {
  const format = useFormatter()
  return (
    <div className={`flex items-end gap-2.5 ${continues ? 'mt-1.5' : 'mt-5'} ${isMine ? 'flex-row-reverse' : ''}`}>
      <Avatar name={person.name} url={person.avatarUrl} tone={person.tone} className={`size-9 ${continues ? 'invisible' : 'self-start mt-7'}`} />
      <div className={`min-w-0 max-w-[82%] sm:max-w-[70%] ${isMine ? 'text-right' : ''}`}>
        <p className={continues ? 'sr-only' : 'mb-1.5 px-1 text-[14px] font-medium text-soft'}>{person.name}</p>
        <div className={`inline-block max-w-full rounded-[24px] px-5 py-3 text-left ${looks[person.tone]}`}>
          <p className="whitespace-pre-wrap break-words text-[16px] leading-[1.5]">{message.content}</p>
          <time dateTime={message.created_at} className="mt-1 block text-right text-[13px] tabular-nums text-white/60">
            {format.dateTime(new Date(message.created_at), { hour: '2-digit', minute: '2-digit' })}
          </time>
        </div>
      </div>
    </div>
  )
}
