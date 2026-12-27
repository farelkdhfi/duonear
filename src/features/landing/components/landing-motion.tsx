'use client'

import type { ReactNode } from 'react'
import { MotionConfig } from 'framer-motion'

/** Turns movement off for people who ask their system for less motion. */
export function LandingMotion({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
