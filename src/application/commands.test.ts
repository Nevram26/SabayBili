import { describe, expect, it } from "vitest"
import { demoRepository as repo } from "../infrastructure/demo/demo-repository"
import { balance } from "../domain/money"
import { demoReceiptStorage } from "../infrastructure/demo/demo-receipt-storage"
import { addOrder, createBatch, markBought, recordDp, setRate } from "./commands"
import { getBatchView, getOverview } from "./queries"

describe("createBatch", () => {
  it("is visible to its owner only", async () => {
    const r = await createBatch(repo, "A", { name: "  Seoul  ", feeMinPesos: "200" })
    if (!r.ok) throw new Error(r.error)
    expect(r.batch).toMatchObject({ ownerId: "A", name: "Seoul", dpPercent: 25, feePercent: 10, feeMinCentavos: 20000 })
    expect((await getOverview(repo, "A")).batches.map((b) => b.batch.id)).toContain(r.batch.id)
    expect((await getOverview(repo, "B")).batches.map((b) => b.batch.id)).not.toContain(r.batch.id)
    expect(await getBatchView(repo, "B", r.batch.id)).toBeNull()
    expect(await getBatchView(repo, "A", r.batch.id)).not.toBeNull()
  })

  it("rejects bad input and ignores a smuggled ownerId", async () => {
    for (const bad of [{ name: "  " }, { name: "x", dpPercent: 101 }, { name: "x", feeMinPesos: -1 }, { name: "x", feePercent: 1.5 }, { name: "x".repeat(81) }]) {
      expect((await createBatch(repo, "A", bad)).ok).toBe(false)
    }
    const r = await createBatch(repo, "A", { name: "Mine", ownerId: "B" })
    expect(r.ok && r.batch.ownerId).toBe("A")
  })
})

describe("addOrder", () => {
  const newBatch = async (owner: string) => {
    const r = await createBatch(repo, owner, { name: "Trip" })
    if (!r.ok) throw new Error(r.error)
    return r.batch.id
  }

  it("computes the DP, starts requested with one event, and tokens a new buyer", async () => {
    const batchId = await newBatch("A")
    const r = await addOrder(repo, "A", batchId, { item: " Shoes ", estimate: "8,000", buyerName: " Mika ", buyerContact: "", link: "" })
    if (!r.ok) throw new Error(r.error)
    expect(r.order).toMatchObject({ item: "Shoes", link: null, estimateCentavos: 800000, dpDueCentavos: 200000, status: "requested", batchId })
    expect(r.order.events).toHaveLength(1)
    const buyer = await repo.getBuyer(r.order.buyerId)
    expect(buyer).toMatchObject({ name: "Mika", contact: null, batchId })
    expect(buyer?.viewToken).toMatch(/^[A-Za-z0-9_-]{43}$/)
  })

  it("reuses a buyer from the same batch", async () => {
    const batchId = await newBatch("A")
    const first = await addOrder(repo, "A", batchId, { item: "a", estimate: "100", buyerName: "Ari" })
    if (!first.ok) throw new Error(first.error)
    const second = await addOrder(repo, "A", batchId, { item: "b", estimate: "100", buyerId: first.order.buyerId })
    expect(second.ok && second.order.buyerId).toBe(first.order.buyerId)
  })

  it("refuses another owner's batch and another batch's buyer", async () => {
    const a = await newBatch("A")
    const b = await newBatch("B")
    expect((await addOrder(repo, "B", a, { item: "x", estimate: "100", buyerName: "Z" })).ok).toBe(false)
    const mine = await addOrder(repo, "B", b, { item: "x", estimate: "100", buyerName: "Z" })
    if (!mine.ok) throw new Error(mine.error)
    expect((await addOrder(repo, "A", a, { item: "x", estimate: "100", buyerId: mine.order.buyerId })).ok).toBe(false)
    expect((await addOrder(repo, "A", "missing", { item: "x", estimate: "100", buyerName: "Z" })).ok).toBe(false)
  })

  it("rejects bad input", async () => {
    const batchId = await newBatch("A")
    const ok = { item: "x", estimate: "100", buyerName: "Z" }
    for (const bad of [{ item: " " }, { estimate: "0" }, { estimate: "abc" }, { estimate: "10,000,000.01" }, { link: "javascript:alert(1)" }, { link: "nope" }, { buyerName: "", buyerId: "" }, { buyerId: "b1" }]) {
      expect((await addOrder(repo, "A", batchId, { ...ok, ...bad })).ok).toBe(false)
    }
    expect((await addOrder(repo, "A", batchId, { ...ok, link: "https://example.com/x", estimate: "10,000,000" })).ok).toBe(true)
  })

  it("ignores smuggled ownerId, status and dpDue", async () => {
    const batchId = await newBatch("A")
    const r = await addOrder(repo, "A", batchId, { item: "x", estimate: "8000", buyerName: "Z", ownerId: "B", status: "paid", dpDueCentavos: 1, dpDue: 1, batchId: "other" })
    expect(r.ok && r.order).toMatchObject({ status: "requested", dpDueCentavos: 200000, batchId })
  })
})

describe("recordDp", () => {
  const newOrder = async (owner: string) => {
    const b = await createBatch(repo, owner, { name: "Trip" })
    if (!b.ok) throw new Error(b.error)
    const o = await addOrder(repo, owner, b.batch.id, { item: "x", estimate: "8000", buyerName: "Z" })
    if (!o.ok) throw new Error(o.error)
    return o.order.id
  }

  it("moves requested to dp_paid with a payment and an event, once", async () => {
    const id = await newOrder("A")
    expect(await recordDp(repo, "A", id, { amount: "2,000", method: "Venmo", note: "1234" })).toEqual({ ok: false, error: "Pick a bank or e-wallet from the list." })
    expect(await recordDp(repo, "A", id, { amount: "2,000", method: "GCash", note: "1009 482 715 360", status: "paid" })).toEqual({ ok: true })
    const order = (await repo.getOrder(id))!
    expect(order.status).toBe("dp_paid")
    expect(order.payments).toMatchObject([{ kind: "dp", amountCentavos: 200000, method: "GCash", note: "1009 482 715 360" }])
    expect(order.events.map((e) => e.toStatus)).toEqual(["requested", "dp_paid"])
    expect((await recordDp(repo, "A", id, { amount: "2000" })).ok).toBe(false)
    expect((await repo.getOrder(id))!.payments).toHaveLength(1)
  })

  it("refuses zero, negative, garbage and a non-owner", async () => {
    const id = await newOrder("A")
    for (const amount of ["0", "-5", "abc", "", "1.234"]) expect((await recordDp(repo, "A", id, { amount })).ok).toBe(false)
    expect((await recordDp(repo, "B", id, { amount: "100" })).ok).toBe(false)
    expect((await recordDp(repo, "A", "missing", { amount: "100" })).ok).toBe(false)
    expect((await repo.getOrder(id))!.status).toBe("requested")
  })

  it("a stale write fails instead of double-recording", async () => {
    const id = await newOrder("A")
    await recordDp(repo, "A", id, { amount: "100" })
    await expect(repo.saveTransition({ orderId: id, from: "requested", version: 0, to: "dp_paid", note: null, payment: { kind: "dp", amountCentavos: 100, method: null, note: null } })).rejects.toThrow()
    expect((await repo.getOrder(id))!.payments).toHaveLength(1)
  })

  it("a self-loop write with a stale version fails (double submit)", async () => {
    const id = await newOrder("A")
    const stale = (await repo.getOrder(id))!.version
    const loop = { orderId: id, from: "requested" as const, to: "requested" as const, version: stale, note: null }
    await repo.saveTransition(loop)
    await expect(repo.saveTransition(loop)).rejects.toThrow()
  })

  it("recordDp reports a lost race instead of crashing", async () => {
    const id = await newOrder("A")
    const racing = { ...repo, saveTransition: () => Promise.reject(new Error("Order changed")) }
    expect(await recordDp(racing, "A", id, { amount: "100" })).toEqual({ ok: false, error: expect.stringContaining("Refresh") })
  })
})

describe("markBought", () => {
  const now = new Date("2026-12-19T00:00:00Z")
  const jpg = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "r.jpg", { type: "image/jpeg" })
  const setup = async (estimate: string, dp?: string) => {
    const b = await createBatch(repo, "A", { name: "Trip" })
    if (!b.ok) throw new Error(b.error)
    const o = await addOrder(repo, "A", b.batch.id, { item: "x", estimate, buyerName: "Z" })
    if (!o.ok) throw new Error(o.error)
    if (dp) await recordDp(repo, "A", o.order.id, { amount: dp })
    return o.order.id
  }
  const bought = (id: string, over: Record<string, unknown> = {}, owner = "A", storage = demoReceiptStorage()) =>
    markBought(repo, storage, owner, id, { yen: "19,800", receiptAt: "2026-12-18T14:32", receipt: jpg(), ...over }, now).then((r) => ({ r, storage }))

  it("locks yen, receipt time (JST to UTC) and the stored photo", async () => {
    const id = await setup("8,000", "2000")
    const { r, storage } = await bought(id)
    expect(r).toEqual({ ok: true })
    const order = (await repo.getOrder(id))!
    expect(order).toMatchObject({ status: "bought", receiptAmount: 19800 })
    expect(order.receiptAt?.toISOString()).toBe("2026-12-18T05:32:00.000Z")
    expect(storage.files.has(order.receiptPath!)).toBe(true)
    expect(order.events.at(-1)?.note).toBe("Bought in Japan")
  })

  it("flags a purchase with no DP as at risk", async () => {
    const id = await setup("1,000")
    expect((await bought(id, { yen: "2480" })).r).toEqual({ ok: true })
    expect((await repo.getOrder(id))!.events.at(-1)).toMatchObject({ fromStatus: "requested", toStatus: "bought", note: "Bought with no DP (at risk)" })
  })

  it("refuses bad input and uploads nothing", async () => {
    const id = await setup("8,000", "2000")
    const big = new File([new Uint8Array(4 * 1024 * 1024 + 1)], "b.jpg", { type: "image/jpeg" })
    const bad = [{ receiptAt: "2026-12-19T09:01" }, { receiptAt: "nope" }, { receipt: undefined }, { receipt: big }, { receipt: new File(["x"], "r.pdf", { type: "application/pdf" }) }, { yen: "0" }, { yen: "abc" }, { yen: "10,000,001" }]
    for (const over of bad) {
      const { r, storage } = await bought(id, over)
      expect(r.ok).toBe(false)
      expect(storage.files.size).toBe(0)
    }
    expect((await repo.getOrder(id))!.status).toBe("dp_paid")
  })

  it("refuses another owner and a second purchase without a second upload", async () => {
    const id = await setup("8,000", "2000")
    expect((await bought(id, {}, "B")).r.ok).toBe(false)
    expect((await bought(id)).r.ok).toBe(true)
    const again = await bought(id)
    expect(again.r.ok).toBe(false)
    expect(again.storage.files.size).toBe(0)
  })

  it("reports an upload failure and leaves the order alone", async () => {
    const id = await setup("8,000", "2000")
    const down = { ...demoReceiptStorage(), upload: () => Promise.reject(new Error("down")) }
    expect((await bought(id, {}, "A", down)).r).toEqual({ ok: false, error: "Couldn't upload the receipt. Try again." })
    expect((await repo.getOrder(id))!.status).toBe("dp_paid")
  })
})

describe("setRate", () => {
  const now = new Date("2026-12-19T00:00:00Z")
  const setup = async (estimate: string, yen: string, dp?: string) => {
    const b = await createBatch(repo, "A", { name: "Trip" })
    if (!b.ok) throw new Error(b.error)
    const o = await addOrder(repo, "A", b.batch.id, { item: "x", estimate, buyerName: "Z" })
    if (!o.ok) throw new Error(o.error)
    if (dp) await recordDp(repo, "A", o.order.id, { amount: dp })
    const storage = demoReceiptStorage()
    const r = await markBought(repo, storage, "A", o.order.id, { yen, receiptAt: "2026-12-18T14:32", receipt: new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "r.jpg", { type: "image/jpeg" }) }, now)
    if (!r.ok) throw new Error(r.error)
    return { id: o.order.id, storage }
  }

  it("Onitsuka: 19,800 yen at 0.3850 locks 7,623 + 762.30 fee, 6,385.30 due", async () => {
    const { id, storage } = await setup("8,000", "19,800", "2000")
    expect(await setRate(repo, "A", id, { rate: "0.3850", source: "google" })).toEqual({ ok: true })
    const order = (await repo.getOrder(id))!
    expect(order).toMatchObject({ status: "priced", rateMicros: 385000, rateSource: "google", finalCentavos: 762300, feeCentavos: 76230 })
    expect(balance(order)).toBe(638530)
    expect(storage.files.has(order.receiptPath!)).toBe(true)
    expect(order.events.at(-1)?.note).toBe("Rate set (Google) · price locked")
  })

  it("body wash with no DP: fee falls back to the minimum", async () => {
    const { id } = await setup("1,000", "2,480")
    expect(await setRate(repo, "A", id, { rate: "0.385", source: "card" })).toEqual({ ok: true })
    const order = (await repo.getOrder(id))!
    expect(order).toMatchObject({ status: "priced", finalCentavos: 95480, feeCentavos: 15000 })
    expect(order.events.at(-1)?.note).toBe("Rate set (card) · price locked")
  })

  it("goes straight to paid when the DP already covers the total", async () => {
    const { id } = await setup("8,000", "1,000", "2000")
    expect(await setRate(repo, "A", id, { rate: "0.385", source: "google" })).toEqual({ ok: true })
    expect((await repo.getOrder(id))!.status).toBe("paid")
  })

  it("refuses before bought, bad rates, a non-owner and a second set", async () => {
    const b = await createBatch(repo, "A", { name: "Trip" })
    if (!b.ok) throw new Error(b.error)
    const o = await addOrder(repo, "A", b.batch.id, { item: "x", estimate: "100", buyerName: "Z" })
    if (!o.ok) throw new Error(o.error)
    expect((await setRate(repo, "A", o.order.id, { rate: "0.385", source: "google" })).ok).toBe(false)
    const { id } = await setup("8,000", "19,800", "2000")
    for (const rate of ["0", "abc", "0.1234567", ""]) expect((await setRate(repo, "A", id, { rate, source: "google" })).ok).toBe(false)
    expect((await setRate(repo, "A", id, { rate: "0.385", source: "bank" })).ok).toBe(false)
    expect((await setRate(repo, "B", id, { rate: "0.385", source: "google" })).ok).toBe(false)
    expect((await repo.getOrder(id))!.status).toBe("bought")
    expect((await setRate(repo, "A", id, { rate: "0.385", source: "google" })).ok).toBe(true)
    expect((await setRate(repo, "A", id, { rate: "0.4", source: "google" })).ok).toBe(false)
  })
})

describe("destinations", () => {
  const jpg = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "r.jpg", { type: "image/jpeg" })
  it("rejects an unknown destination and defaults to Japan", async () => {
    expect((await createBatch(repo, "A", { name: "x", destination: "XX" })).ok).toBe(false)
    const r = await createBatch(repo, "A", { name: "x" })
    expect(r.ok && r.batch.destination).toBe("JP")
  })
  it("USD batch: dollars and cents in, pesos out", async () => {
    const b = await createBatch(repo, "A", { name: "LA", destination: "US-W" })
    if (!b.ok) throw new Error(b.error)
    const o = await addOrder(repo, "A", b.batch.id, { item: "x", estimate: "1,500", buyerName: "Z" })
    if (!o.ok) throw new Error(o.error)
    const id = o.order.id
    const now = new Date("2026-07-20T00:00:00Z")
    const form = { receiptAt: "2026-07-15T10:00", receipt: jpg() }
    expect((await markBought(repo, demoReceiptStorage(), "A", id, { ...form, yen: "19.999" }, now)).ok).toBe(false)
    expect(await markBought(repo, demoReceiptStorage(), "A", id, { ...form, yen: "19.99" }, now)).toEqual({ ok: true })
    expect(await repo.getOrder(id)).toMatchObject({ receiptAmount: 1999, receiptAt: new Date("2026-07-15T17:00:00Z") })
    expect(await setRate(repo, "A", id, { rate: "56.5", source: "google" })).toEqual({ ok: true })
    expect(await repo.getOrder(id)).toMatchObject({ status: "priced", finalCentavos: 112944, feeCentavos: 15000 })
  })
})
