import { WrappedScreen } from '@/features/wrapped/components/wrapped-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function WrappedPage() {
  return (
    <SpaceProvider>
      <WrappedScreen />
    </SpaceProvider>
  )
}
