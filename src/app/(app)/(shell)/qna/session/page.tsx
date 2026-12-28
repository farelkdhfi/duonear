import { SessionScreen } from '@/features/qna/components/session-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function QnaSessionPage() {
  return (
    <SpaceProvider>
      <SessionScreen />
    </SpaceProvider>
  )
}
