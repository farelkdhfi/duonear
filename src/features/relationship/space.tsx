'use client'

import { createContext, use, useEffect, useMemo, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { PageFrame } from '@/components/layout/page'
import { PageLoader } from '@/components/layout/page-loader'
import { ErrorState } from '@/components/ui/error-state'
import { useGetMyProfile } from '@/features/profiles/queries'
import { useHydrated } from '@/lib/use-hydrated'
import { getRelationshipErrorKey } from './errors'
import { useMyRelationshipDetails } from './queries'
import type { RelationshipDetails } from './types'

export interface Person {
  id: string | null
  name: string
  avatarUrl: string | null
  /** You are always blue, your partner is always pink. */
  tone: 'blue' | 'pink'
}

interface Space {
  relationship: RelationshipDetails['relationship']
  you: Person & { id: string }
  /** False until you fill in a name. */
  hasName: boolean
  partner: Person
  hasPartner: boolean
  personOf: (userId: string | null | undefined) => Person
}

const SpaceContext = createContext<Space | null>(null)

/** The relationship and the two people in it. Only inside `SpaceProvider`. */
export function useSpace() {
  const space = use(SpaceContext)
  if (!space) throw new Error('useSpace needs a SpaceProvider above it')
  return space
}

/** Loads the shared space once for a page, and shows its children when it is there. */
export function SpaceProvider({ loading = <PageLoader />, children }: { loading?: ReactNode; children: ReactNode }) {
  const router = useRouter()
  const t = useTranslations('common.people')
  const te = useTranslations('relationship.errors')
  const tc = useTranslations('common')
  const details = useMyRelationshipDetails()
  const profile = useGetMyProfile()
  const isHydrated = useHydrated()

  // The proxy already handles this on the server. This covers a relationship
  // that is deleted while the page is open.
  const hasNoRelationship = details.isSuccess && !details.data?.relationship?.id
  useEffect(() => {
    if (hasNoRelationship) router.replace('/onboarding')
  }, [hasNoRelationship, router])

  const userId = profile.data?.id
  const space = useMemo<Space | null>(() => {
    if (!details.data?.relationship?.id || !userId) return null
    const { relationship, members } = details.data
    const mine = members.find((member) => member.user_id === userId)
    const other = members.find((member) => member.user_id !== userId)
    const you = { id: userId, name: mine?.display_name || t('you'), avatarUrl: mine?.avatar_url ?? null, tone: 'blue' as const }
    const partner = { id: other?.user_id ?? null, name: other?.display_name || t('partner'), avatarUrl: other?.avatar_url ?? null, tone: 'pink' as const }
    return { relationship, you, hasName: !!mine?.display_name, partner, hasPartner: !!other, personOf: (id) => (id === userId ? you : partner) }
  }, [details.data, userId, t])

  // The menu may have loaded the same data before this part of the page wakes up.
  // The first render has to match the server, which has no data yet.
  if (!isHydrated) return loading
  if (details.error || profile.error) {
    return (
      <PageFrame>
        <ErrorState
          title={details.error ? te(getRelationshipErrorKey(details.error)) : tc('error')}
          onRetry={() => Promise.all([details.refetch(), profile.refetch()])}
          className="grid min-h-[50svh] place-content-center justify-items-center text-center"
        />
      </PageFrame>
    )
  }
  if (!space) return loading
  return <SpaceContext value={space}>{children}</SpaceContext>
}
