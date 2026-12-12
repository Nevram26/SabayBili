import { describe, it, expect } from "vitest"
import { parseAmount, parsePeso, parseRate, dpDue, finalCentavos, pasabuyFee, paidSoFar, balance, refundOwed } from "./money"
import type { Ledger } from "./order"

const ledger = (o: Partial<Ledger>): Ledger => ({ status: "priced", estimateCentavos: 100000, finalCentavos: null, feeCentavos: null, payments: [], ...o })

describe("money", () => {
  it("finalCentavos", () => expect(finalCentavos(19800, 385000, 0)).toBe(762300))
  it("parseRate", () => {
    expect(parseRate("0.385")).toBe(385000)
    expect(parseRate("0.3850")).toBe(385000)
    expect(parseRate("100")).toBe(100_000_000)
    expect(parseRate("1000")).toBe(1_000_000_000)
    for (const bad of ["0", "-1", "abc", "", "0.1234567", "1000.000001"]) expect(() => parseRate(bad)).toThrow()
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

describe("multi-currency money", () => {
  it("parseAmount: decimals follow the currency", () => {
    expect(parseAmount("19.99", 2, 1e9)).toBe(1999)
    expect(parseAmount("1,999.9", 2, 1e9)).toBe(199990)
    expect(parseAmount("19,800", 0, 1e7)).toBe(19800)
    for (const bad of ["19800.5", "19.", "", "1,00,0"]) expect(() => parseAmount(bad, 0, 1e7)).toThrow(SyntaxError)
    expect(() => parseAmount("19.999", 2, 1e9)).toThrow(SyntaxError)
    expect(() => parseAmount("10,000,001", 0, 10_000_000)).toThrow(RangeError)
  })
  it("USD $19.99 at 56.5 is 1,129.44 pesos (1129.435 rounds half up)", () => expect(finalCentavos(1999, 56_500_000, 2)).toBe(112944))
  it("KRW 50,000 at 0.0415 is 2,075.00 pesos", () => expect(finalCentavos(50000, 41_500, 0)).toBe(207500))
  it("JPY matches the old yen formula", () => {
    for (const [yen, rate] of [[19800, 385000], [2480, 385000], [1, 1], [16900, 407_300], [9_999_999, 123_457]]) expect(finalCentavos(yen, rate, 0)).toBe(Math.round((yen * rate) / 10_000))
  })
  it("stays exact when amount x rate passes 2^53", () => {
    expect(999_999_999 * 999_999_999).toBeGreaterThan(Number.MAX_SAFE_INTEGER)
    expect(finalCentavos(999_999_999, 999_999_999, 2)).toBe(999_999_998_000) // 999999998000000001 / 1e6, rounded
  })
})
