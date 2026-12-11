import { describe, expect, it } from "vitest"
import { demoRepository as repo } from "../infrastructure/demo/demo-repository"
import { addOrder, createBatch } from "./commands"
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
