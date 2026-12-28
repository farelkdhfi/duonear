import { PlannerScreen } from '@/features/planner/components/planner-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function PlannerPage() {
  return (
    <SpaceProvider>
      <PlannerScreen />
    </SpaceProvider>
  )
}
