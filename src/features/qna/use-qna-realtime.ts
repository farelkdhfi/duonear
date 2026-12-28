'use client'

import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase/client'
import { qnaKeys } from './queries'

/** Refreshes the sessions whenever either of you starts, answers, or deletes one. */
export function useQnaRealtime(relationshipId: string) {
  const queryClient = useQueryClient()
  useEffect(() => {
    const supabase = createClient()
    const refresh = () => {
      for (const queryKey of [qnaKeys.activeSession(), qnaKeys.history(), qnaKeys.sessionsToday()]) {
        void queryClient.invalidateQueries({ queryKey })
      }
    }
    const channel = supabase
      .channel(`qna-sessions-${relationshipId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'qna_sessions', filter: `relationship_id=eq.${relationshipId}` }, refresh)
      .subscribe()
    return () => void supabase.removeChannel(channel)
  }, [relationshipId, queryClient])
}
