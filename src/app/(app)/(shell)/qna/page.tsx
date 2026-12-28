import { QnaScreen } from '@/features/qna/components/qna-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function QnaPage() {
  return (
    <SpaceProvider>
      <QnaScreen />
    </SpaceProvider>
  )
}
