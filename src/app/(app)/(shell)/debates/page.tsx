import { DebatesScreen } from '@/features/debates/components/debates-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function DebatesPage() {
  return (
    <SpaceProvider>
      <DebatesScreen />
    </SpaceProvider>
  )
}
