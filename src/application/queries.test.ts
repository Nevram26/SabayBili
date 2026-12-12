import { describe, expect, it } from "vitest"
import { demoRepository as repo } from "../infrastructure/demo/demo-repository"
import { demoBuyers } from "../infrastructure/demo/demo-data"
import { getBuyerView } from "./queries"

describe("getBuyerView", () => {
  it("shows only that buyer's orders, even when the batch has others", async () => {
    const [a, b] = demoBuyers.filter((x) => x.batchId === demoBuyers[0].batchId)
    expect((await repo.listOrdersByBatch(a.batchId)).some((o) => o.buyerId === b.id)).toBe(true)
    const view = await getBuyerView(repo, a.viewToken)
    expect(view?.buyer.id).toBe(a.id)
    expect(view?.rows.length).toBeGreaterThan(0)
    expect(view?.rows.every((r) => r.order.buyerId === a.id)).toBe(true)
  })

  it("returns null for an unknown or empty token", async () => {
    expect(await getBuyerView(repo, "nope")).toBeNull()
    expect(await getBuyerView(repo, "")).toBeNull()
  })
})
