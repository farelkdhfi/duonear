import { CheckinScreen } from '@/features/checkins/components/checkin-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function CheckInPage() {
  return (
    <SpaceProvider>
      <CheckinScreen />
    </SpaceProvider>
  )
}
