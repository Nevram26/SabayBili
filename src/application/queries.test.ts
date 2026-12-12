import { describe, expect, it } from "vitest"
import { demoRepository as repo } from "../infrastructure/demo/demo-repository"
import { DEMO_OWNER_ID, demoBuyers } from "../infrastructure/demo/demo-data"
import { recordBalance } from "./commands"
import { getBatchView, getBuyerView, getOverview } from "./queries"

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

// Guide's worked examples: Spent with no DP P954.80, To collect P7,490.10 (6,385.30 + 1,104.80), Refunds owed P750.00.
describe("dashboard numbers", () => {
  const workedExamples = { spentNoDpCentavos: 95480, toCollectCentavos: 749010, refundsOwedCentavos: 75000 }

  it("the overview of the seeded demo data shows the worked examples", async () => {
    expect((await getOverview(repo, DEMO_OWNER_ID)).numbers).toEqual(workedExamples)
  })

  it("the Tokyo batch shows the worked examples and the settled Osaka batch shows zeros", async () => {
    expect((await getBatchView(repo, DEMO_OWNER_ID, "tokyo-dec"))!.numbers).toEqual(workedExamples)
    expect((await getBatchView(repo, DEMO_OWNER_ID, "osaka-nov"))!.numbers).toEqual({ spentNoDpCentavos: 0, toCollectCentavos: 0, refundsOwedCentavos: 0 })
  })

  // Keep this last: demoRepository is a shared in-memory singleton, so this mutates it for the rest of the file.
  it("react to a settlement: paying the body wash balance removes it from at risk and from to collect", async () => {
    expect(await recordBalance(repo, DEMO_OWNER_ID, "ord-bodywash", { amount: "1104.80" })).toEqual({ ok: true })
    expect((await getOverview(repo, DEMO_OWNER_ID)).numbers).toMatchObject({ spentNoDpCentavos: 0, toCollectCentavos: 638530 })
  })
})
