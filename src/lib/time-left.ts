export interface TimeLeft { days: number; hours: number; minutes: number; seconds: number }

export function splitSeconds(total: number): TimeLeft {
  const left = Math.max(0, Math.floor(total))
  return {
    days: Math.floor(left / 86_400),
    hours: Math.floor((left % 86_400) / 3600),
    minutes: Math.floor((left % 3600) / 60),
    seconds: left % 60,
  }
}
