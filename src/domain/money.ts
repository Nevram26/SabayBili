import type { Ledger } from "./order"

export const DP_STEP_CENTAVOS = 100 // ₱1
/** ₱10,000,000: far below the Postgres Int32 limit on every centavo column. */
export const MAX_CENTAVOS = 1_000_000_000
export const MAX_RATE_MICROS = 1_000_000_000 // ₱1,000 per unit of the foreign currency

/** "0.385" -> 385000 (rate in millionths). Never uses floats. */
export function parseRate(input: string): number {
  const match = /^(\d+)(?:\.(\d{1,6}))?$/.exec(input.trim())
  if (!match) throw new Error("Enter a rate with up to 6 decimal places.")
  const micros = Number(match[1]) * 1_000_000 + Number((match[2] ?? "").padEnd(6, "0"))
  if (!Number.isSafeInteger(micros) || micros <= 0) throw new Error("Rate must be greater than zero.")
  if (micros > MAX_RATE_MICROS) throw new Error("Rate can be at most ₱1,000 per unit.")
  return micros
}

/**
 * "19.99" -> 1999 minor units for digits 2; digits 0 takes whole numbers only. Integer math only; bad comma grouping ("1,00,0") is rejected.
 * Throws SyntaxError for a malformed amount and RangeError above `max`. Zero is allowed.
 */
export function parseAmount(input: string, digits: number, max: number): number {
  const match = new RegExp(`^(\\d{1,3}(?:,\\d{3})+|\\d+)${digits > 0 ? `(?:\\.(\\d{1,${digits}}))?` : ""}$`).exec(input.trim())
  if (!match) throw new SyntaxError("Malformed amount")
  const minor = Number(match[1].replaceAll(",", "")) * 10 ** digits + Number((match[2] ?? "").padEnd(digits, "0"))
  if (!Number.isSafeInteger(minor) || minor > max) throw new RangeError("Amount too large")
  return minor
}

/** "8,000.5" -> 800050 centavos. */
export function parsePeso(input: string): number {
  try {
    return parseAmount(input.trim().replace(/^₱\s*/, ""), 2, MAX_CENTAVOS)
  } catch (e) {
    throw new Error(e instanceof RangeError ? "Amount can be at most ₱10,000,000." : "Enter an amount in pesos, like 8000 or 8,000.50.")
  }
}

export function dpDue(estimateCentavos: number, dpPercent: number): number {
  if (!Number.isInteger(estimateCentavos) || estimateCentavos < 0 || !Number.isInteger(dpPercent) || dpPercent < 0 || dpPercent > 100) {
    throw new Error("Invalid down payment inputs")
  }
  const raw = Math.ceil((estimateCentavos * dpPercent) / 100)
  return Math.ceil(raw / DP_STEP_CENTAVOS) * DP_STEP_CENTAVOS
}

/**
 * Receipt amount (minor units, `digits` decimals) at `rateMicros` pesos per major unit -> centavos, rounded half up
 * (USD 19.99 at 56.5 = 1129.435 -> 112944). BigInt keeps the product exact: a big USD amount times a big rate passes 2^53.
 */
export function finalCentavos(amountMinor: number, rateMicros: number, digits: number): number {
  if (!Number.isInteger(amountMinor) || amountMinor <= 0 || !Number.isInteger(rateMicros) || rateMicros <= 0) {
    throw new Error("Receipt amount must be a positive whole number of minor units and rate must be positive")
  }
  const divisor = 10n ** BigInt(digits) * 10_000n
  return Number((2n * BigInt(amountMinor) * BigInt(rateMicros) + divisor) / (2n * divisor))
}

/** Largest receipt total: 10,000,000 whole units, which stays under the Postgres Int32 limit even for 2-decimal currencies. */
export const maxReceiptMinor = (digits: number) => 10_000_000 * 10 ** digits

export function pasabuyFee(finalCentavos: number, feePercent: number, feeMinCentavos: number): number {
  return Math.max(feeMinCentavos, Math.round((finalCentavos * feePercent) / 100))
}

export function paidSoFar(payments: Ledger["payments"]): number {
  return payments.reduce((t, p) => t + (p.kind === "refund" ? -p.amountCentavos : p.amountCentavos), 0)
}

export function balance(order: Ledger): number | null {
  if (order.status === "sold_out" || order.status === "refunded") return -paidSoFar(order.payments)
  if (order.finalCentavos == null || order.feeCentavos == null) return null
  return order.finalCentavos + order.feeCentavos - paidSoFar(order.payments)
}

export function refundOwed(order: Ledger): number {
  return Math.max(-(balance(order) ?? 0), 0)
}
