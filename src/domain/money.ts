import type { Ledger } from "./order"

export const DP_STEP_CENTAVOS = 100 // ₱1
/** ₱10,000,000: far below the Postgres Int32 limit on every centavo column. */
export const MAX_CENTAVOS = 1_000_000_000
export const MAX_RATE_MICROS = 100_000_000 // ₱100 per yen

/** "0.385" -> 385000 (rate in millionths). Never uses floats. */
export function parseRate(input: string): number {
  const match = /^(\d+)(?:\.(\d{1,6}))?$/.exec(input.trim())
  if (!match) throw new Error("Enter a rate with up to 6 decimal places.")
  const micros = Number(match[1]) * 1_000_000 + Number((match[2] ?? "").padEnd(6, "0"))
  if (!Number.isSafeInteger(micros) || micros <= 0) throw new Error("Rate must be greater than zero.")
  if (micros > MAX_RATE_MICROS) throw new Error("Rate can be at most ₱100 per yen.")
  return micros
}

/** "8,000.5" -> 800050 centavos. Integer math only; bad comma grouping ("1,00,0") is rejected. Zero is allowed. */
export function parsePeso(input: string): number {
  const match = /^₱?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/.exec(input.trim())
  if (!match) throw new Error("Enter an amount in pesos, like 8000 or 8,000.50.")
  const centavos = Number(match[1].replaceAll(",", "")) * 100 + Number((match[2] ?? "").padEnd(2, "0"))
  if (!Number.isSafeInteger(centavos)) throw new Error("Amount can be at most ₱10,000,000.")
  if (centavos > MAX_CENTAVOS) throw new Error("Amount can be at most ₱10,000,000.")
  return centavos
}

export function dpDue(estimateCentavos: number, dpPercent: number): number {
  if (!Number.isInteger(estimateCentavos) || estimateCentavos < 0 || !Number.isInteger(dpPercent) || dpPercent < 0 || dpPercent > 100) {
    throw new Error("Invalid down payment inputs")
  }
  const raw = Math.ceil((estimateCentavos * dpPercent) / 100)
  return Math.ceil(raw / DP_STEP_CENTAVOS) * DP_STEP_CENTAVOS
}

export function finalCentavos(yenAmount: number, rateMicros: number): number {
  if (!Number.isInteger(yenAmount) || yenAmount <= 0 || !Number.isInteger(rateMicros) || rateMicros <= 0) {
    throw new Error("Yen amount must be a positive whole number and rate must be positive")
  }
  return Math.round((yenAmount * rateMicros) / 10_000)
}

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
