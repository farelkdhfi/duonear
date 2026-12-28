import { GoalsScreen } from '@/features/goals/components/goals-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function GoalsPage() {
  return (
    <SpaceProvider>
      <GoalsScreen />
    </SpaceProvider>
  )
}
