import { describe, it, expect } from "vitest"
import { transition, allowedActions, type OrderAction } from "./transition"
import type { Ledger } from "./order"

const o = (x: Partial<Ledger>): Ledger => ({ status: "requested", estimateCentavos: 100000, finalCentavos: null, feeCentavos: null, payments: [], ...x })
const dp = (n: number) => ({ kind: "dp" as const, amountCentavos: n })
const now = new Date("2026-01-10")
const bought = (over: Partial<Extract<OrderAction, { type: "mark_bought" }>> = {}): OrderAction => ({
  type: "mark_bought", receiptAmount: 1000, receiptAt: new Date("2026-01-09"), receiptPath: "r.jpg", now, ...over,
})
const status = (r: ReturnType<typeof transition>) => (r.ok ? r.status : r.error)

describe("transition", () => {
  it("record_dp", () => {
    expect(status(transition(o({}), { type: "record_dp", amountCentavos: 100 }))).toBe("dp_paid")
    expect(transition(o({}), { type: "record_dp", amountCentavos: 0 }).ok).toBe(false)
    expect(transition(o({ status: "dp_paid" }), { type: "record_dp", amountCentavos: 100 }).ok).toBe(false)
  })
  it("mark_bought rules", () => {
    expect(status(transition(o({}), bought()))).toBe("bought")
    expect(status(transition(o({ status: "dp_paid" }), bought()))).toBe("bought")
    expect(transition(o({ status: "bought" }), bought()).ok).toBe(false)
    expect(transition(o({}), bought({ receiptAt: new Date("2026-02-01") })).ok).toBe(false)
    expect(transition(o({}), bought({ receiptPath: "" })).ok).toBe(false)
    expect(transition(o({}), bought({ receiptAmount: 0 })).ok).toBe(false)
  })
  it("set_rate refuses a price past the cap", () => {
    expect(transition(o({ status: "bought" }), { type: "set_rate", finalCentavos: 1_000_000_000, feeCentavos: 1 }).ok).toBe(false)
  })
  it("a wrong-status action says to refresh", () => {
    expect(status(transition(o({ status: "paid" }), { type: "record_dp", amountCentavos: 100 }))).toBe("This order has moved on. Refresh the page to see what's next.")
  })
  it("mark_sold_out", () => {
    expect(status(transition(o({ status: "dp_paid" }), { type: "mark_sold_out" }))).toBe("sold_out")
    expect(transition(o({ status: "bought" }), { type: "mark_sold_out" }).ok).toBe(false)
  })
  it("set_rate -> priced, or paid when DP covers it", () => {
    const rate: OrderAction = { type: "set_rate", finalCentavos: 50000, feeCentavos: 15000 }
    expect(status(transition(o({ status: "bought" }), rate))).toBe("priced")
    expect(status(transition(o({ status: "bought", payments: [dp(80000)] }), rate))).toBe("paid")
    expect(transition(o({ status: "requested" }), rate).ok).toBe(false)
  })
  it("record_balance refused while rate pending, pays off when cleared", () => {
    expect(transition(o({ status: "bought" }), { type: "record_balance", amountCentavos: 100 }).ok).toBe(false)
    const priced = o({ status: "priced", finalCentavos: 50000, feeCentavos: 10000, payments: [dp(20000)] })
    expect(status(transition(priced, { type: "record_balance", amountCentavos: 10000 }))).toBe("priced")
    expect(status(transition(priced, { type: "record_balance", amountCentavos: 40000 }))).toBe("paid")
  })
  it("edit_receipt: bought stays bought, priced reprices, locked after a balance payment", () => {
    const edit = (over: Partial<Extract<OrderAction, { type: "edit_receipt" }>> = {}): OrderAction => ({ type: "edit_receipt", receiptAmount: 1000, receiptAt: new Date("2026-01-09"), now, finalCentavos: 50000, feeCentavos: 15000, ...over })
    expect(status(transition(o({ status: "bought" }), edit({ finalCentavos: null, feeCentavos: null })))).toBe("bought")
    const priced = o({ status: "priced", finalCentavos: 1, feeCentavos: 1, payments: [dp(20000)] })
    expect(status(transition(priced, edit()))).toBe("priced")
    expect(status(transition(priced, edit({ finalCentavos: 5000, feeCentavos: 1000 })))).toBe("paid")
    expect(transition(priced, edit({ finalCentavos: null, feeCentavos: null })).ok).toBe(false)
    expect(transition(priced, edit({ receiptAmount: 0 })).ok).toBe(false)
    expect(transition(priced, edit({ receiptAt: new Date("2026-02-01") })).ok).toBe(false)
    expect(transition({ ...priced, payments: [{ kind: "balance", amountCentavos: 1 }] }, edit()).ok).toBe(false)
  })
  it("record_refund", () => {
    const sold = o({ status: "sold_out", payments: [dp(75000)] })
    expect(status(transition(sold, { type: "record_refund", amountCentavos: 75000 }))).toBe("refunded")
    expect(status(transition(sold, { type: "record_refund", amountCentavos: 1000 }))).toBe("sold_out")
    expect(transition(sold, { type: "record_refund", amountCentavos: 75001 }).ok).toBe(false)
    const over = o({ status: "paid", finalCentavos: 50000, feeCentavos: 15000, payments: [dp(80000)] })
    expect(status(transition(over, { type: "record_refund", amountCentavos: 15000 }))).toBe("paid")
  })
  it("hand_over refused while balance > 0", () => {
    const paid = o({ status: "paid", finalCentavos: 100, feeCentavos: 0, payments: [dp(100)] })
    expect(status(transition(paid, { type: "hand_over" }))).toBe("handed_over")
    expect(transition({ ...paid, payments: [dp(50)] }, { type: "hand_over" }).ok).toBe(false)
  })
  it("overpaid: refund first, then hand over", () => {
    const over = o({ status: "paid", finalCentavos: 50000, feeCentavos: 15000, payments: [dp(80000)] })
    expect(allowedActions(over)).toEqual(["record_refund"])
    expect(transition(over, { type: "hand_over" }).ok).toBe(false)
    const refunded = { ...over, payments: [...over.payments, { kind: "refund" as const, amountCentavos: 15000 }] }
    expect(allowedActions(refunded)).toEqual(["hand_over"])
    expect(status(transition(refunded, { type: "hand_over" }))).toBe("handed_over")
  })
  it("allowedActions", () => {
    expect(allowedActions(o({}))).toEqual(["record_dp", "mark_bought", "mark_sold_out"])
    expect(allowedActions(o({ status: "bought" }))).toEqual(["set_rate", "edit_receipt"])
    expect(allowedActions(o({ status: "handed_over" }))).toEqual([])
    expect(allowedActions(o({ status: "paid", finalCentavos: 100, feeCentavos: 0, payments: [dp(100)] }))).toEqual(["hand_over"])
  })
})
