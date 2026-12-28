import { NotesScreen } from '@/features/notes/components/notes-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function NotesPage() {
  return (
    <SpaceProvider>
      <NotesScreen />
    </SpaceProvider>
  )
}
