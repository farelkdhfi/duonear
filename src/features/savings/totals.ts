interface Contribution { user_id: string; amount: number | string }

/** How much both people saved, together and each. */
export function sumSavings(savings: Contribution[] | null | undefined, yourId: string) {
  let yours = 0
  let partners = 0
  for (const { user_id, amount } of savings ?? []) {
    if (user_id === yourId) yours += Number(amount)
    else partners += Number(amount)
  }
  return { yours, partners, total: yours + partners }
}

/** Whole percent of the target, never above 100. Zero without a target. */
export const percentOf = (total: number, target: number | null) =>
  target ? Math.min(100, Math.floor((total / target) * 100)) : 0
