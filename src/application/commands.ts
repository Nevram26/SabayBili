import { z } from "zod"
import type { Batch } from "@/domain/order"
import type { PasabuyRepository } from "./ports"

const pct = (fallback: number) => z.coerce.number("Enter a whole number.").int("Enter a whole number.").min(0).max(100, "Must be 0 to 100.").default(fallback)

export const createBatchInput = z.object({
  name: z.string().trim().min(1, "Give the batch a name.").max(80, "Name is too long (80 max)."),
  dpPercent: pct(25),
  feePercent: pct(10),
  feeMinPesos: z.coerce.number("Enter a whole number.").int("Enter a whole number.").min(0, "Must be 0 or more.").max(100000, "Too large.").default(150),
})

/** ownerId always comes from the verified session, never from `raw`. */
export async function createBatch(repo: PasabuyRepository, ownerId: string, raw: unknown): Promise<{ ok: true; batch: Batch } | { ok: false; error: string }> {
  const parsed = createBatchInput.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." }
  const { feeMinPesos, ...rest } = parsed.data
  return { ok: true, batch: await repo.createBatch({ ...rest, ownerId, feeMinCentavos: feeMinPesos * 100 }) }
}
