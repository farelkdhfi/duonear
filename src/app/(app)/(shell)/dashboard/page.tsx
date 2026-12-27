'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { FluffyProvider } from '@/components/fluffy/fluffy-stage'
import { Button } from '@/components/ui/button'
import { Notice } from '@/components/ui/notice'
import { CoupleSection } from '@/features/dashboard/components/couple-section'
import { DashboardFrame, DashboardSkeleton } from '@/features/dashboard/components/dashboard-frame'
import { GoalsCard } from '@/features/dashboard/components/goals-card'
import { LatestDebateCard } from '@/features/dashboard/components/latest-debate-card'
import LatestQnaCard from '@/features/dashboard/components/latest-qna-card'
import { PlannerCard } from '@/features/dashboard/components/planner-card'
import { WaitingForPartner } from '@/features/dashboard/components/waiting-for-partner'
import { useGetMyProfile } from '@/features/profiles/queries'
import { getRelationshipErrorKey } from '@/features/relationship/errors'
import { useMyRelationshipDetails } from '@/features/relationship/queries'

export default function DashboardPage() {
  const router = useRouter()
  const te = useTranslations('relationship.errors')
  const tc = useTranslations('common')
  const details = useMyRelationshipDetails()
  const profile = useGetMyProfile()

  // The proxy already handles this on the server. This covers a relationship
  // that is deleted while the dashboard is open.
  const hasNoRelationship = details.isSuccess && !details.data?.relationship?.id
  useEffect(() => {
    if (hasNoRelationship) router.replace('/onboarding')
  }, [hasNoRelationship, router])

  if (details.error || profile.error) {
    return (
      <DashboardFrame>
        <div className="mx-auto max-w-md space-y-4 pt-[20svh] text-center">
          <Notice tone="error">{details.error ? te(getRelationshipErrorKey(details.error)) : tc('error')}</Notice>
          <Button variant="quiet" onClick={() => { void details.refetch(); void profile.refetch() }}>{tc('tryAgain')}</Button>
        </div>
      </DashboardFrame>
    )
  }
  if (!details.data?.relationship?.id || !profile.data) return <DashboardSkeleton />

  const { relationship, members } = details.data
  const you = members.find((member) => member.user_id === profile.data.id)
  const partner = members.find((member) => member.user_id !== profile.data.id)

  return (
    <FluffyProvider>
      {you && partner ? (
        <DashboardFrame>
          <CoupleSection relationship={relationship} you={you} partner={partner} />
          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            <PlannerCard relationshipId={relationship.id} />
            <GoalsCard relationshipId={relationship.id} />
            <LatestDebateCard relationshipId={relationship.id} />
            <LatestQnaCard />
          </div>
        </DashboardFrame>
      ) : (
        <WaitingForPartner name={relationship.name} inviteCode={relationship.invite_code} />
      )}
    </FluffyProvider>
  )
}
