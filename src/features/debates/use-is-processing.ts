import { useEffect, useState } from 'react'
import type { Debate } from './types'

const GIVE_UP_MS = 60_000

/** Whether the AI is working. A request that never reported back stops counting after a minute. */
export function useIsProcessing({ ai_processing_requested_by: requester, ai_processing_started_at: startedAt }: Debate) {
  const [expired, setExpired] = useState<string | null>(null)
  useEffect(() => {
    if (!startedAt) return
    const left = new Date(startedAt).getTime() + GIVE_UP_MS - Date.now()
    const timer = setTimeout(() => setExpired(startedAt), Math.max(0, left))
    return () => clearTimeout(timer)
  }, [startedAt])
  return Boolean(requester) && expired !== startedAt
}
