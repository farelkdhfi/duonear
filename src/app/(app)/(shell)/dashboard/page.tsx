import { Dashboard } from '@/features/dashboard/components/dashboard'
import { DashboardSkeleton } from '@/features/dashboard/components/dashboard-skeleton'
import { SpaceProvider } from '@/features/relationship/space'

export default function DashboardPage() {
  return (
    <SpaceProvider loading={<DashboardSkeleton />}>
      <Dashboard />
    </SpaceProvider>
  )
}
