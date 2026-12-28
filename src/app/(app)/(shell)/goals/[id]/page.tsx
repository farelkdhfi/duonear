import { GoalScreen } from '@/features/goals/components/goal-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default async function GoalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return (
    <SpaceProvider>
      <GoalScreen goalId={id} />
    </SpaceProvider>
  )
}
