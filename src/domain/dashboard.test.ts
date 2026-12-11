import { describe, it, expect } from "vitest"
import { dashboardNumbers, isAtRisk } from "./dashboard"
import { balance, refundOwed } from "./money"
import type { Ledger } from "./order"

const onitsuka: Ledger = { status: "priced", estimateCentavos: 800000, finalCentavos: 762300, feeCentavos: 76230, payments: [{ kind: "dp", amountCentavos: 200000 }] }
const bodyWash: Ledger = { status: "priced", estimateCentavos: 100000, finalCentavos: 95480, feeCentavos: 15000, payments: [] }
const skincare: Ledger = { status: "sold_out", estimateCentavos: 300000, finalCentavos: null, feeCentavos: null, payments: [{ kind: "dp", amountCentavos: 75000 }] }

describe("worked examples", () => {
  it("balances", () => {
    expect(balance(onitsuka)).toBe(638530)
    expect(balance(bodyWash)).toBe(110480)
    expect(balance(skincare)).toBe(-75000)
    expect(refundOwed(skincare)).toBe(75000)
  })
  it("isAtRisk", () => {
    expect(isAtRisk(onitsuka)).toBe(false)
    expect(isAtRisk(bodyWash)).toBe(true)
    expect(isAtRisk({ ...bodyWash, status: "bought", finalCentavos: null, feeCentavos: null })).toBe(true)
    expect(isAtRisk(skincare)).toBe(false)
  })
  it("dashboardNumbers", () => {
    expect(dashboardNumbers([onitsuka, bodyWash, skincare])).toEqual({ spentNoDpCentavos: 95480, toCollectCentavos: 749010, refundsOwedCentavos: 75000 })
  })
  it("at-risk with rate pending counts the estimate", () => {
    const pending: Ledger = { status: "bought", estimateCentavos: 100000, finalCentavos: null, feeCentavos: null, payments: [] }
    expect(dashboardNumbers([pending]).spentNoDpCentavos).toBe(100000)
  })
})
