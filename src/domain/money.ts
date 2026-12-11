import type { Ledger } from "./order"

export const DP_STEP_CENTAVOS = 100 // ₱1

/** "0.385" -> 385000 (rate in millionths). Never uses floats. */
export function parseRate(input: string): number {
  const match = /^(\d+)(?:\.(\d{1,6}))?$/.exec(input.trim())
  if (!match) throw new Error("Enter a rate with up to 6 decimal places")
  const micros = Number(match[1]) * 1_000_000 + Number((match[2] ?? "").padEnd(6, "0"))
  if (!Number.isSafeInteger(micros) || micros <= 0) throw new Error("Rate must be greater than zero")
  return micros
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
    throw new Error("Yen amount and rate must be positive whole numbers")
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
