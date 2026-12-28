import type { Metadata } from 'next'
import { getTranslations } from 'next-intl/server'
import { Onboarding } from '@/features/relationship/components/onboarding'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('relationship.onboarding')
  return { title: t('metaTitle') }
}

export default function OnboardingPage() {
  return <Onboarding />
}
