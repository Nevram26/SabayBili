import { describe, expect, it } from "vitest"
import { demoRepository as repo } from "../infrastructure/demo/demo-repository"
import { demoReceiptStorage } from "../infrastructure/demo/demo-receipt-storage"
import { balance, refundOwed } from "../domain/money"
import { allowedActions } from "../domain/transition"
import { addOrder, createBatch, markBought, recordBalance, recordDp, setRate } from "./commands"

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
    o.yen && (() => markBought(repo, demoReceiptStorage(), owner, id, { yen: o.yen, receiptAt: "2026-12-18T14:32", receipt: new File(["x"], "r.jpg", { type: "image/jpeg" }) }, now)),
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
