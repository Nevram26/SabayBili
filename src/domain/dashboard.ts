import type { Ledger } from "./order"
import { balance, refundOwed } from "./money"

export type DashboardNumbers = { spentNoDpCentavos: number; toCollectCentavos: number; refundsOwedCentavos: number }

export function isAtRisk(order: Ledger): boolean {
  if (order.status !== "bought" && order.status !== "priced") return false
  if (order.payments.some((p) => p.kind === "dp")) return false
  const due = balance(order)
  return due === null || due > 0
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

export function dashboardNumbers(orders: Ledger[]): DashboardNumbers {
  return {
    spentNoDpCentavos: sum(orders.filter(isAtRisk).map((o) => o.finalCentavos ?? o.estimateCentavos)),
    toCollectCentavos: sum(orders.filter((o) => o.status === "priced").map((o) => Math.max(balance(o) ?? 0, 0))),
    refundsOwedCentavos: sum(orders.map(refundOwed)),
  }
}
