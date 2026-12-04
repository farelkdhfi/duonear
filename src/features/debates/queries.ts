import { useEffect, useRef } from 'react'
import {
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { createClient } from '@/lib/supabase/client'
import {
  createDebate,
  deleteDebate,
  getDebate,
  getDebateMessages,
  getDebates,
  requestAiAnalysis,
  resolveDebate,
  sendDebateMessage,
  updateDebatePersona,
} from './api'
import type { Debate, DebateMessage } from './types'

export const debatesKeys = {
  all: ['debates'] as const,

  list: (relationshipId: string) =>
    [...debatesKeys.all, 'list', relationshipId] as const,

  detail: (debateId: string) =>
    [...debatesKeys.all, 'detail', debateId] as const,

  messages: (debateId: string) =>
    [...debatesKeys.all, 'messages', debateId] as const,
}

export function useDebates(
  relationshipId: string,
) {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: debatesKeys.list(relationshipId),
    queryFn: () => getDebates(relationshipId),
    enabled: Boolean(relationshipId),
  })

  useEffect(() => {
    if (!relationshipId) return

    const supabase = createClient()

    const channel = supabase
      .channel(`debates-list-${relationshipId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'debates',
          filter: `relationship_id=eq.${relationshipId}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey: debatesKeys.list(
              relationshipId,
            ),
          })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [relationshipId, queryClient])

  return query
}

export function useCreateDebate(
  relationshipId: string,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createDebate,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: debatesKeys.list(
          relationshipId,
        ),
      })
    },
  })
}

export function useUpdateDebatePersona(
  relationshipId: string,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: updateDebatePersona,

    onSuccess: (debateId) => {
      queryClient.invalidateQueries({
        queryKey: debatesKeys.detail(debateId),
      })

      queryClient.invalidateQueries({
        queryKey: debatesKeys.list(
          relationshipId,
        ),
      })
    },
  })
}

export function useDebate(debateId: string) {
  return useQuery({
    queryKey: debatesKeys.detail(debateId),
    queryFn: () => getDebate(debateId),
    enabled: Boolean(debateId),
  })
}

export function useDeleteDebate(relationshipId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: deleteDebate,
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: debatesKeys.list(relationshipId),
      })
      queryClient.invalidateQueries({
        queryKey: debatesKeys.all,
      })
    },
    onError: (error) => {
      console.error('Delete debate failed:', error)
    },
  })
}

export function useDebateMessages(
  debateId: string,
) {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: debatesKeys.messages(debateId),
    queryFn: () => getDebateMessages(debateId),
    enabled: Boolean(debateId),
  })

  useEffect(() => {
    if (!debateId) return

    const supabase = createClient()

    const channel = supabase
      .channel(`debate-messages-${debateId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'debate_messages',
          filter: `debate_id=eq.${debateId}`,
        },
        () => {
          queryClient.invalidateQueries({
            queryKey:
              debatesKeys.messages(debateId),
          })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [debateId, queryClient])

  return query
}

export function useSendDebateMessage(
  debateId: string,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: sendDebateMessage,

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey:
          debatesKeys.messages(debateId),
      })
    },
  })
}

export function useRequestAiAnalysis(
  debateId: string,
  locale?: 'id' | 'en',
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (input: Parameters<typeof requestAiAnalysis>[0]) => requestAiAnalysis({ ...input, ...(locale ? { locale } : {}) }),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey:
          debatesKeys.messages(debateId),
      })

      queryClient.invalidateQueries({
        queryKey:
          debatesKeys.detail(debateId),
      })
    },
  })
}

export function useAutoFinalVerdict(
  debateId: string,
  locale?: 'id' | 'en',
) {
  const queryClient = useQueryClient()
  const hasTriggeredRef = useRef(false)

  const analysisMutation =
    useRequestAiAnalysis(debateId, locale)

  useEffect(() => {
    if (!debateId) return

    const supabase = createClient()

    const channel = supabase
      .channel(`debate-status-${debateId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'debates',
          filter: `id=eq.${debateId}`,
        },
        (payload) => {
          const updatedDebate = payload.new as Debate
          const newStatus = updatedDebate.status

          queryClient.invalidateQueries({
            queryKey: debatesKeys.detail(debateId),
          })

          if (updatedDebate.relationship_id) {
            queryClient.invalidateQueries({
              queryKey: debatesKeys.list(
                updatedDebate.relationship_id,
              ),
            })
          }

          if (
            newStatus === 'pending_verdict' &&
            !hasTriggeredRef.current
          ) {
            hasTriggeredRef.current = true

            analysisMutation.mutate({
              debateId,
              mode: 'final_verdict',
            })
          }
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debateId, queryClient, locale])

  return analysisMutation
}

export function useResolveDebate(
  relationshipId: string,
) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: resolveDebate,

    onSuccess: (debateId) => {
      queryClient.invalidateQueries({
        queryKey: debatesKeys.detail(debateId),
      })

      queryClient.invalidateQueries({
        queryKey: debatesKeys.list(
          relationshipId,
        ),
      })
    },
  })
}