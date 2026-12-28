import { PageFrame } from '@/components/layout/page'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'

export function DashboardSkeleton() {
  return (
    <PageFrame>
      <div aria-busy className="flex flex-col items-center">
        <Skeleton className="h-9 w-44" />
        <Skeleton className="mt-5 h-14 w-[min(420px,80%)]" />
        <Skeleton className="mt-4 h-5 w-40" />
        <div className="mt-8 flex h-[clamp(170px,28svh,280px)] items-end justify-center">
          <Skeleton className="size-[clamp(130px,22svh,220px)]" />
          <Skeleton className="size-[clamp(130px,22svh,220px)]" />
        </div>
        <Skeleton className="mt-9 h-20 w-full max-w-[520px] !rounded-[24px]" />
      </div>
      <div className="mt-12 grid gap-4 lg:grid-cols-2">
        {[0, 1, 2, 3].map((card) => (
          <Card key={card} className="h-[248px] p-7">
            <Skeleton className="h-6 w-36" />
            <Skeleton className="mt-8 h-5 w-2/3" />
            <Skeleton className="mt-3 h-5 w-1/2" />
          </Card>
        ))}
      </div>
    </PageFrame>
  )
}
