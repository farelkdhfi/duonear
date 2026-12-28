import { createHmac, timingSafeEqual } from 'node:crypto'

const MAX_AGE_SECONDS = 300

interface SignedRequest {
  secret: string
  timestamp: string
  body: string
  signature: string
}

/** Checks that PayRecon sent this body, and that it did so within the last five minutes. */
export function isValidSignature({ secret, timestamp, body, signature }: SignedRequest, now = Date.now()) {
  if (!secret || !/^\d+$/.test(timestamp)) return false
  if (Math.abs(now / 1000 - Number(timestamp)) > MAX_AGE_SECONDS) return false

  const expected = Buffer.from(`v1=${createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')}`)
  const received = Buffer.from(signature)
  return expected.length === received.length && timingSafeEqual(expected, received)
}
