import { PlansScreen } from '@/features/subscription/components/plans-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function PlansPage() {
  return (
    <SpaceProvider>
      <PlansScreen />
    </SpaceProvider>
  )
}
