import { useFormatter, useTranslations } from 'next-intl'
import giggle from '@/assets/fluffy/pink-giggle.webp'
import laugh from '@/assets/fluffy/blue-laugh.webp'
import { useSpace } from '@/features/relationship/space'
import { ShareDialog } from '@/features/share-template/components/share-dialog'
import type { DrawChemistry } from '../types'

const CARD = { width: 360, height: 640 }

export function ChemistryShare({ open, onClose, chemistry }: { open: boolean; onClose: () => void; chemistry: DrawChemistry }) {
  const t = useTranslations('drawGuess.chemistry')
  return (
    <ShareDialog open={open} onClose={onClose} title={t('share')} fileName="duonear-chemistry" text={t('shareText')} {...CARD} card={<ChemistryCard chemistry={chemistry} />} />
  )
}

/** A 360 by 640 card that becomes a 1080 by 1920 picture, so all sizes are fixed. */
function ChemistryCard({ chemistry }: { chemistry: DrawChemistry }) {
  const t = useTranslations('drawGuess')
  const format = useFormatter()
  const { you, partner } = useSpace()
  return (
    <div className="flex size-full flex-col items-center overflow-hidden bg-linear-to-br from-[#4a2539] via-[#241c2b] to-[#173350] px-7 pt-10 text-center text-white">
      <p className="text-[15px] font-medium">{partner.name} & {you.name}</p>
      <h3 className="mt-3 text-[27px] font-semibold leading-[1.1] tracking-[-0.035em]">{t('chemistry.title')}</h3>
      <p className="mt-12 text-[104px] font-semibold leading-[0.85] tracking-[-0.06em] tabular-nums">{format.number(chemistry.total_points)}</p>
      <p className="mt-6 text-[16px] leading-[1.45]">{t('chemistry.guesses', { count: chemistry.correct_count })}</p>
      {/* Plain images, because the picture is drawn from this markup. */}
      <div className="mt-auto flex">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={giggle.src} alt="" className="-mr-5 w-[140px]" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={laugh.src} alt="" className="w-[140px]" />
      </div>
      <p className="pb-6 pt-4 text-[13px] font-semibold tracking-wide">duonear.com</p>
    </div>
  )
}
