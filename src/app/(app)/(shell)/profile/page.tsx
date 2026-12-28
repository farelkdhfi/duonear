import { ProfileScreen } from '@/features/profiles/components/profile-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function ProfilePage() {
  return (
    <SpaceProvider>
      <ProfileScreen />
    </SpaceProvider>
  )
}
