import { DrawGuessScreen } from '@/features/draw-guess/components/draw-guess-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function DrawGuessPage() {
  return (
    <SpaceProvider>
      <DrawGuessScreen />
    </SpaceProvider>
  )
}
