import { AssistantScreen } from '@/features/ai-assistant/components/assistant-screen'
import { SpaceProvider } from '@/features/relationship/space'

export default function ConversationPage() {
  return (
    <SpaceProvider>
      <AssistantScreen />
    </SpaceProvider>
  )
}
