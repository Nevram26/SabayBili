import { describe, it, expect } from "vitest"
import { parsePeso, parseRate, dpDue, finalCentavos, pasabuyFee, paidSoFar, balance, refundOwed } from "./money"
import type { Ledger } from "./order"

const ledger = (o: Partial<Ledger>): Ledger => ({ status: "priced", estimateCentavos: 100000, finalCentavos: null, feeCentavos: null, payments: [], ...o })

describe("money", () => {
  it("finalCentavos", () => expect(finalCentavos(19800, 385000)).toBe(762300))
  it("parseRate", () => {
    expect(parseRate("0.385")).toBe(385000)
    expect(parseRate("0.3850")).toBe(385000)
    expect(parseRate("100")).toBe(100_000_000)
    for (const bad of ["0", "-1", "abc", "", "0.1234567", "100.000001"]) expect(() => parseRate(bad)).toThrow()
  })
  it("parsePeso", () => {
    expect(parsePeso("8000")).toBe(800000)
    expect(parsePeso(" ₱8,000 ")).toBe(800000)
    expect(parsePeso("8,000.5")).toBe(800050)
    expect(parsePeso("8000.50")).toBe(800050)
    expect(parsePeso("0")).toBe(0)
    expect(parsePeso("0.07")).toBe(7)
    expect(parsePeso("10,000,000")).toBe(1_000_000_000)
    for (const bad of ["10,000,000.01", "", "abc", "-5", "1.234", "1,00,0", "1.", ".5"]) expect(() => parsePeso(bad)).toThrow()
  })
  it("pasabuyFee", () => {
    expect(pasabuyFee(762300, 10, 15000)).toBe(76230)
    expect(pasabuyFee(95480, 10, 15000)).toBe(15000)
  })
  it("dpDue", () => {
    expect(dpDue(123400, 25)).toBe(30900)
    expect(dpDue(800000, 25)).toBe(200000)
  })
  it("paidSoFar nets refunds", () => {
    expect(paidSoFar([{ kind: "dp", amountCentavos: 500 }, { kind: "balance", amountCentavos: 300 }, { kind: "refund", amountCentavos: 100 }])).toBe(700)
  })
  it("balance is null while price pending", () => expect(balance(ledger({ status: "bought" }))).toBeNull())
  it("DP above price+fee gives negative balance and a refund owed", () => {
    const o = ledger({ finalCentavos: 50000, feeCentavos: 15000, payments: [{ kind: "dp", amountCentavos: 80000 }] })
    expect(balance(o)).toBe(-15000)
    expect(refundOwed(o)).toBe(15000)
  })
  it("sold-out order has no fee", () => {
    const o = ledger({ status: "sold_out", feeCentavos: 15000, finalCentavos: 50000, payments: [{ kind: "dp", amountCentavos: 75000 }] })
    expect(balance(o)).toBe(-75000)
  })
})
