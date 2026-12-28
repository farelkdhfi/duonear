import { CheckinHistory } from '@/features/checkins/components/checkin-history'
import { SpaceProvider } from '@/features/relationship/space'

export default function CheckinHistoryPage() {
  return (
    <SpaceProvider>
      <CheckinHistory />
    </SpaceProvider>
  )
}
