import { useSpace } from '@/features/relationship/space'
import { useRupiah } from '@/lib/use-rupiah'
import { sumSavings } from './totals'

/** The totals of some savings, and the parts that a `ContributionBar` shows. */
export function useSavingsParts() {
  const { you, partner } = useSpace()
  const { rupiah } = useRupiah()
  return (savings: Parameters<typeof sumSavings>[0]) => {
    const { yours, partners, total } = sumSavings(savings, you.id)
    const part = (person: typeof partner, amount: number) => ({ label: `${person.name} ${rupiah(amount)}`, amount, tone: person.tone })
    return { total, parts: [part(partner, partners), part(you, yours)] }
  }
}
