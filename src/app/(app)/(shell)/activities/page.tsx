import { ActivitiesScreen } from '@/features/activities/components/activities-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function ActivitiesPage() {
  return (
    <SpaceProvider>
      <ActivitiesScreen />
    </SpaceProvider>
  )
}
