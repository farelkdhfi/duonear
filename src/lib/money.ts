/** Reads an amount of rupiah from what somebody typed, like "1.250.000". Undefined when there are no digits. */
export function parseMoney(value: unknown): number | undefined {
  // An amount from the database can end in cents, such as 1500.50.
  const digits = String(value ?? '').replace(/[.,]\d{1,2}$/, '').replace(/\D/g, '')
  return digits ? Number(digits) : undefined
}
