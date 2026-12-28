'use client'

import { useState } from 'react'
import { useFormatter, useTranslations } from 'next-intl'
import { Trash2 } from 'lucide-react'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ConfirmDialog } from '@/components/ui/dialog'
import { useSpace } from '@/features/relationship/space'
import { getSavingErrorKey } from '@/features/savings/errors'
import { useDeleteSaving, useGoalSavings } from '@/features/savings/queries'
import { useRupiah } from '@/lib/use-rupiah'

/** Everything that was put aside for one goal, and by whom. */
export function SavingsList({ goalId }: { goalId: string }) {
  const t = useTranslations('savings.history')
  const te = useTranslations('savings.errors')
  const format = useFormatter()
  const { rupiah } = useRupiah()
  const { relationship, personOf } = useSpace()
  const { data: savings = [], isLoading } = useGoalSavings(goalId)
  const remove = useDeleteSaving({ goalId, relationshipId: relationship.id })
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const deleting = savings.find((saving) => saving.id === deletingId)
  return (
    <Card className="p-6 sm:p-8">
      <h2 className="text-[20px] font-semibold tracking-[-0.02em]">{t('title')}</h2>
      {!isLoading && savings.length === 0 && <p className="mt-3 text-[15px] leading-[1.5] text-soft">{t('empty')}</p>}
      <ul className="mt-4 space-y-4">
        {savings.map((saving) => {
          const person = personOf(saving.user_id)
          return (
            <li key={saving.id} className="flex items-start gap-3">
              <Avatar name={person.name} url={person.avatarUrl} tone={person.tone} className="mt-0.5 size-10" />
              <div className="min-w-0 flex-1">
                <p className="text-[17px] font-medium tabular-nums">{rupiah(Number(saving.amount))}</p>
                <p className="text-[14px] text-soft">
                  {person.name}, <time dateTime={saving.created_at}>{format.dateTime(new Date(saving.created_at), { day: 'numeric', month: 'short', year: 'numeric' })}</time>
                </p>
                {saving.note && <p className="mt-1 break-words text-[15px] leading-[1.5]">{saving.note}</p>}
              </div>
              <Button variant="quiet" size="icon" aria-label={t('delete', { amount: rupiah(Number(saving.amount)), name: person.name })} onClick={() => setDeletingId(saving.id)}>
                <Trash2 size={16} aria-hidden />
              </Button>
            </li>
          )
        })}
      </ul>
      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeletingId(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeletingId(null) })}
        title={t('deleteTitle')}
        description={deleting && t('deleteDetail', { amount: rupiah(Number(deleting.amount)), name: personOf(deleting.user_id).name })}
        confirmLabel={t(remove.isPending ? 'deleting' : 'deleteConfirm')}
        isPending={remove.isPending}
        error={remove.error ? te(getSavingErrorKey(remove.error)) : undefined}
      />
    </Card>
  )
}
