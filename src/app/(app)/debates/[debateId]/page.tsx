import { PageLoader } from '@/components/layout/page-loader'
import { DebateRoom } from '@/features/debates/components/debate-room'
import { SpaceProvider } from '@/features/relationship/space'

/** Outside the shell, so nothing distracts from the conversation. */
export default async function DebatePage({ params }: { params: Promise<{ debateId: string }> }) {
  const { debateId } = await params
  return (
    <SpaceProvider loading={<PageLoader fullScreen />}>
      <DebateRoom debateId={debateId} />
    </SpaceProvider>
  )
}
