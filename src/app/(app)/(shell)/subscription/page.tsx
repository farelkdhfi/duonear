import { SubscriptionScreen } from '@/features/subscription/components/subscription-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function SubscriptionPage() {
  return (
    <SpaceProvider>
      <SubscriptionScreen />
    </SpaceProvider>
  )
}
