import { describe, expect, it } from "vitest"
import { demoRepository as repo } from "../infrastructure/demo/demo-repository"
import { demoReceiptStorage } from "../infrastructure/demo/demo-receipt-storage"
import { balance, refundOwed } from "../domain/money"
import { allowedActions } from "../domain/transition"
import { addOrder, createBatch, editReceipt, handOver, markBought, markSoldOut, recordBalance, recordDp, recordRefund, setRate } from "./commands"

const now = new Date("2026-12-19T00:00:00Z")

/** Drives a fresh order as far as the options say: DP, bought, rate. */
async function setup(o: { estimate: string; dp?: string; yen?: string; rate?: string; source?: "google" | "card" }, owner = "A") {
  const b = await createBatch(repo, owner, { name: "Trip" })
  if (!b.ok) throw new Error(b.error)
  const added = await addOrder(repo, owner, b.batch.id, { item: "x", estimate: o.estimate, buyerName: "Z" })
  if (!added.ok) throw new Error(added.error)
  const id = added.order.id
  const steps = [
    o.dp && (() => recordDp(repo, owner, id, { amount: o.dp })),
    o.yen && (() => markBought(repo, demoReceiptStorage(), owner, id, { yen: o.yen, receiptAt: "2026-12-18T14:32", receipt: new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "r.jpg", { type: "image/jpeg" }) }, now)),
    o.rate && (() => setRate(repo, owner, id, { rate: o.rate, source: o.source ?? "google" })),
  ]
  for (const step of steps) if (step) { const r = await step(); if (!r.ok) throw new Error(r.error) }
  return id
}
const get = async (id: string) => (await repo.getOrder(id))!

describe("recordBalance", () => {
  const onitsuka = () => setup({ estimate: "8,000", dp: "2000", yen: "19,800", rate: "0.3850" })

  it("Onitsuka: a partial payment stays priced, the rest marks it paid", async () => {
    const id = await onitsuka()
    expect(await recordBalance(repo, "A", id, { amount: "3000", note: "GCash" })).toEqual({ ok: true })
    let order = await get(id)
    expect(order).toMatchObject({ status: "priced" })
    expect(order.payments.at(-1)).toMatchObject({ kind: "balance", amountCentavos: 300000, note: "GCash" })
    expect(balance(order)).toBe(338530)
    expect(order.events.at(-1)?.note).toBe("Balance received")
    expect(await recordBalance(repo, "A", id, { amount: "3,385.30" })).toEqual({ ok: true })
    order = await get(id)
    expect(order.status).toBe("paid")
    expect(balance(order)).toBe(0)
    expect(order.events.at(-1)?.note).toBe("Balance received · fully paid")
  })

  it("an overpayment is allowed and shows as a refund owed", async () => {
    const id = await onitsuka()
    expect(await recordBalance(repo, "A", id, { amount: "6,400" })).toEqual({ ok: true })
    const order = await get(id)
    expect(order.status).toBe("paid")
    expect(refundOwed(order)).toBe(1470)
  })

  it("refuses before priced, bad amounts and another owner", async () => {
    const early = await setup({ estimate: "8,000", dp: "2000", yen: "19,800" })
    expect((await recordBalance(repo, "A", early, { amount: "100" })).ok).toBe(false)
    const id = await onitsuka()
    for (const amount of ["0", "-5", "abc", "", "1.234"]) expect((await recordBalance(repo, "A", id, { amount })).ok).toBe(false)
    expect((await recordBalance(repo, "B", id, { amount: "100" })).ok).toBe(false)
    expect((await get(id)).payments).toHaveLength(1)
  })
})

describe("recordRefund", () => {

  it("skincare: sold out with a ₱750 DP, refund it in full", async () => {
    const id = await setup({ estimate: "3,000", dp: "750" })
    expect(await markSoldOut(repo, "A", id)).toEqual({ ok: true })
    expect(await recordRefund(repo, "A", id, { amount: "750", note: "GCash" })).toEqual({ ok: true })
    const order = await get(id)
    expect(order.status).toBe("refunded")
    expect(order.payments.at(-1)).toMatchObject({ kind: "refund", amountCentavos: 75000 })
    expect(order.events.at(-1)?.note).toBe("Refund sent · fully refunded")
    expect(allowedActions(order)).toEqual([])
  })

  it("a partial refund stays sold out; over-refunding is refused", async () => {
    const id = await setup({ estimate: "3,000", dp: "750" })
    expect(await markSoldOut(repo, "A", id)).toEqual({ ok: true })
    expect((await recordRefund(repo, "A", id, { amount: "750.01" })).ok).toBe(false)
    expect(await recordRefund(repo, "A", id, { amount: "300" })).toEqual({ ok: true })
    const order = await get(id)
    expect(order.status).toBe("sold_out")
    expect(refundOwed(order)).toBe(45000)
    expect(order.events.at(-1)?.note).toBe("Refund sent")
    expect((await recordRefund(repo, "A", id, { amount: "450.01" })).ok).toBe(false)
    expect((await recordRefund(repo, "B", id, { amount: "450" })).ok).toBe(false)
  })

  it("a paid order whose DP exceeded the total: refund keeps it paid and hand over opens up", async () => {
    const id = await setup({ estimate: "8,000", dp: "2000", yen: "1,000", rate: "0.385" }) // total 385 + 150 fee = 535, DP 2000
    const before = await get(id)
    expect(before.status).toBe("paid")
    expect(refundOwed(before)).toBe(146500)
    expect(allowedActions(before)).toEqual(["record_refund"])
    expect(await recordRefund(repo, "A", id, { amount: "1,465" })).toEqual({ ok: true })
    const order = await get(id)
    expect(order.status).toBe("paid")
    expect(allowedActions(order)).toEqual(["hand_over"])
  })

  it("refuses a refund when nothing is owed", async () => {
    const id = await setup({ estimate: "8,000", dp: "2000", yen: "19,800", rate: "0.3850" })
    expect((await recordRefund(repo, "A", id, { amount: "1" })).ok).toBe(false)
  })
})

describe("markSoldOut and handOver", () => {
  it("body wash: no DP, 2,480 yen on the card, pay 1,104.80, hand over", async () => {
    const id = await setup({ estimate: "1,000", yen: "2,480", rate: "0.385", source: "card" })
    expect(await get(id)).toMatchObject({ status: "priced", finalCentavos: 95480, feeCentavos: 15000 })
    expect((await handOver(repo, "A", id)).ok).toBe(false) // balance still due
    expect(await recordBalance(repo, "A", id, { amount: "1,104.80" })).toEqual({ ok: true })
    expect(await handOver(repo, "A", id)).toEqual({ ok: true })
    const order = await get(id)
    expect(order.status).toBe("handed_over")
    expect(order.events.at(-1)?.note).toBe("Handed over")
    expect(allowedActions(order)).toEqual([])
    expect((await handOver(repo, "A", id)).ok).toBe(false)
  })

  it("sold out is refused after bought, and by another owner", async () => {
    const id = await setup({ estimate: "8,000", dp: "2000", yen: "19,800" })
    expect((await markSoldOut(repo, "A", id)).ok).toBe(false)
    const fresh = await setup({ estimate: "8,000", dp: "2000" })
    expect((await markSoldOut(repo, "B", fresh)).ok).toBe(false)
    expect((await get(fresh)).status).toBe("dp_paid")
  })

  it("sold out with a DP logs it and owes the refund", async () => {
    const id = await setup({ estimate: "3,000", dp: "750" })
    expect(await markSoldOut(repo, "A", id)).toEqual({ ok: true })
    const order = await get(id)
    expect(order.events.at(-1)?.note).toBe("Sold out in Japan")
    expect(refundOwed(order)).toBe(75000)
  })

  it("sold out with nothing paid closes the order", async () => {
    const id = await setup({ estimate: "3,000" })
    expect(await markSoldOut(repo, "A", id)).toEqual({ ok: true })
    const order = await get(id)
    expect(order.events.at(-1)?.note).toBe("Sold out · nothing was paid, order closed")
    expect(refundOwed(order)).toBe(0)
    expect(allowedActions(order)).toEqual([])
  })
})

describe("editReceipt", () => {
  const jpg = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "new.jpg", { type: "image/jpeg" })
  const form = (over: Record<string, unknown> = {}) => ({ yen: "19,800", receiptAt: "2026-12-18T14:32", receipt: new File([], ""), ...over })
  const edit = (id: string, over: Record<string, unknown> = {}, storage = demoReceiptStorage()) => editReceipt(repo, storage, "A", id, form(over), now).then((r) => ({ r, storage }))

  it("priced Onitsuka: rate 0.3900 reprices to 7,722 + 772.20 and logs it", async () => {
    const id = await setup({ estimate: "8,000", dp: "2000", yen: "19,800", rate: "0.3850" })
    const oldPath = (await get(id)).receiptPath
    const { r, storage } = await edit(id, { rate: "0.3900", source: "card" })
    expect(r).toEqual({ ok: true })
    const order = await get(id)
    expect(order).toMatchObject({ status: "priced", rateMicros: 390000, rateSource: "card", finalCentavos: 772200, feeCentavos: 77220, receiptPath: oldPath })
    expect(storage.files.size).toBe(0)
    expect(balance(order)).toBe(649420)
    expect(order.events.at(-1)?.note).toBe("Receipt and rate corrected")
  })

  it("is refused after a balance payment", async () => {
    const id = await setup({ estimate: "8,000", dp: "2000", yen: "19,800", rate: "0.3850" })
    await recordBalance(repo, "A", id, { amount: "100" })
    const { r, storage } = await edit(id, { yen: "20,000", receipt: jpg() })
    expect(r.ok).toBe(false)
    expect(storage.files.size).toBe(0)
    expect((await get(id)).receiptAmount).toBe(19800)
  })

  it("a bought order keeps its old photo without a new file, and takes a new one with it", async () => {
    const id = await setup({ estimate: "8,000", dp: "2000", yen: "19,800" })
    const oldPath = (await get(id)).receiptPath
    expect((await edit(id, { yen: "20,000" })).r).toEqual({ ok: true })
    expect(await get(id)).toMatchObject({ status: "bought", receiptAmount: 20000, receiptPath: oldPath })
    const { r, storage } = await edit(id, { receipt: jpg() })
    expect(r).toEqual({ ok: true })
    const order = await get(id)
    expect(order.receiptPath).not.toBe(oldPath)
    expect(storage.files.has(order.receiptPath!)).toBe(true)
    expect(order.events.at(-1)?.note).toBe("Receipt corrected")
  })

  it("refuses bad input, a future time and another owner", async () => {
    const id = await setup({ estimate: "8,000", dp: "2000", yen: "19,800" })
    for (const over of [{ yen: "0" }, { yen: "abc" }, { receiptAt: "nope" }, { receiptAt: "2026-12-19T09:01" }, { receipt: new File(["x"], "r.pdf", { type: "application/pdf" }) }]) expect((await edit(id, over)).r.ok).toBe(false)
    expect((await editReceipt(repo, demoReceiptStorage(), "B", id, form(), now)).ok).toBe(false)
  })
})
