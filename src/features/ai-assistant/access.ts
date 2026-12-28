import type { SubscriptionPlanType } from '@/features/subscription/types'

/** Messages a day. The server has the last word on this. */
export const DAILY_MESSAGES: Record<SubscriptionPlanType, number> = { free: 0, plus: 5, pro: 20 }
