import { describe, expect, it } from "vitest"
import { demoRepository as repo } from "../infrastructure/demo/demo-repository"
import { createBatch } from "./commands"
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
