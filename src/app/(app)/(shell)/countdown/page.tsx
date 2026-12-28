import { CountdownScreen } from '@/features/countdown/components/countdown-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function CountdownPage() {
  return (
    <SpaceProvider>
      <CountdownScreen />
    </SpaceProvider>
  )
}
