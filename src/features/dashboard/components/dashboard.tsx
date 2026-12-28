'use client'

import { FluffyProvider } from '@/components/fluffy/fluffy-stage'
import { PageFrame } from '@/components/layout/page'
import { useSpace } from '@/features/relationship/space'
import { CoupleSection } from './couple-section'
import { GoalsCard } from './goals-card'
import { LatestDebateCard } from './latest-debate-card'
import LatestQnaCard from './latest-qna-card'
import { PlannerCard } from './planner-card'
import { WaitingForPartner } from './waiting-for-partner'

export function Dashboard() {
  const { relationship, hasPartner } = useSpace()
  return (
    <FluffyProvider>
      {hasPartner ? (
        <PageFrame>
          <CoupleSection />
          <div className="mt-12 grid gap-4 lg:grid-cols-2">
            <PlannerCard relationshipId={relationship.id} />
            <GoalsCard relationshipId={relationship.id} />
            <LatestDebateCard relationshipId={relationship.id} />
            <LatestQnaCard />
          </div>
        </PageFrame>
      ) : (
        <WaitingForPartner name={relationship.name} inviteCode={relationship.invite_code} />
      )}
    </FluffyProvider>
  )
}
