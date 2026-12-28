import { DAILY_MESSAGES } from '@/features/ai-assistant/access'
import { TEMPLATE_PRESETS } from '@/features/share-template/presets'
import { canAccessTemplate } from '@/features/share-template/types'
import { canAccessWrappedTemplate, WRAPPED_TEMPLATES } from '@/features/wrapped/template-registry'
import type { SubscriptionPlanType } from './types'

export const planIds = ['free', 'plus', 'pro'] as const

/** What a payment is for. The server sets the amount, this is only for showing it. */
export const PRICES: Record<SubscriptionPlanType, { now: number; before?: number }> = {
  free: { now: 0 },
  plus: { now: 17_999, before: 35_000 },
  pro: { now: 25_999, before: 50_000 },
}

export const features = ['debateMessages', 'debateRooms', 'checkinEdits', 'countdowns', 'assistant', 'wrapped', 'shareCards'] as const
export type Feature = (typeof features)[number]

const cards = (plan: SubscriptionPlanType) => ({
  wrapped: WRAPPED_TEMPLATES.filter((template) => canAccessWrappedTemplate(template, plan)).length,
  shareCards: TEMPLATE_PRESETS.filter((preset) => canAccessTemplate(preset, plan)).length,
})

/** Null means without a limit. */
export const LIMITS: Record<SubscriptionPlanType, Record<Feature, number | null>> = {
  free: { debateMessages: 3, debateRooms: 3, checkinEdits: 3, countdowns: 1, assistant: DAILY_MESSAGES.free, ...cards('free') },
  plus: { debateMessages: 10, debateRooms: 10, checkinEdits: 10, countdowns: 3, assistant: DAILY_MESSAGES.plus, ...cards('plus') },
  pro: { debateMessages: null, debateRooms: null, checkinEdits: null, countdowns: null, assistant: DAILY_MESSAGES.pro, ...cards('pro') },
}
