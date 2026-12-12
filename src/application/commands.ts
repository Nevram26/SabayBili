import { randomBytes } from "node:crypto"
import { z } from "zod"
import { DESTINATIONS, destinationOf, minorDigits } from "@/domain/destination"
import { MAX_CENTAVOS, dpDue, finalCentavos, maxReceiptMinor, parseAmount, parsePeso, parseRate, pasabuyFee } from "@/domain/money"
import { ALL_PAYMENT_METHODS, type Batch, type Order } from "@/domain/order"
import { transition, type OrderAction } from "@/domain/transition"
import type { PasabuyRepository } from "./ports"
import { checkReceiptFile, parseLocalTime, receiptPath, type ReceiptStorage } from "./receipts"

const pct = (label: string, fallback: number) =>
  z.coerce.number(`${label} must be a whole number.`).int(`${label} must be a whole number.`).min(0, `${label} must be 0 to 100%.`).max(100, `${label} must be 0 to 100%.`).default(fallback)

export const createBatchInput = z.object({
  name: z.string().trim().min(1, "Give the batch a name.").max(80, "Name is too long (80 max)."),
  destination: z.string().refine((c) => Object.hasOwn(DESTINATIONS, c), "Pick a destination from the list.").default("JP"),
  dpPercent: pct("Down payment", 25),
  feePercent: pct("Service fee", 10),
  feeMinPesos: z.coerce.number("Minimum fee must be a whole number of pesos.").int("Minimum fee must be a whole number of pesos.").min(0, "Minimum fee can't be negative.").max(100000, "Minimum fee can be at most ₱100,000.").default(150),
})

/** ownerId always comes from the verified session, never from `raw`. */
export async function createBatch(repo: PasabuyRepository, ownerId: string, raw: unknown): Promise<{ ok: true; batch: Batch } | { ok: false; error: string }> {
  const parsed = createBatchInput.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." }
  const { feeMinPesos, ...rest } = parsed.data
  return { ok: true, batch: await repo.createBatch({ ...rest, ownerId, feeMinCentavos: feeMinPesos * 100 }) }
}

// FormData sends "" for blank fields: treat them as absent.
const optional = <T extends z.ZodType>(schema: T) => z.preprocess((v) => (v === "" ? undefined : v), schema.optional())

const pesos = z.string("Enter an amount.").transform((s, ctx) => {
  try {
    return parsePeso(s)
  } catch (e) {
    ctx.addIssue({ code: "custom", message: (e as Error).message })
    return z.NEVER
  }
})

export const addOrderInput = z
  .object({
    item: z.string("Enter the item.").trim().min(1, "Enter the item.").max(120, "Item is too long (120 max)."),
    link: optional(z.string().trim().max(2000, "Link is too long.").refine((u) => /^https?:\/\//i.test(u) && URL.canParse(u), "Link must be a web address starting with http or https.")),
    estimate: pesos.refine((c) => c > 0, "Estimate must be more than zero.").refine((c) => c <= MAX_CENTAVOS, "Estimate can be at most ₱10,000,000."),
    buyerId: optional(z.string().min(1)),
    buyerName: optional(z.string().trim().min(1, "Enter the buyer's name.").max(80, "Buyer name is too long (80 max).")),
    buyerContact: optional(z.string().trim().max(120, "Contact is too long (120 max).")),
  })
  .refine((v) => (v.buyerId === undefined) !== (v.buyerName === undefined), { message: "Pick an existing buyer or enter a new one.", path: ["buyerId"] })

/** ownerId comes from the verified session; status and DP are computed here, never read from `raw`. */
export async function addOrder(repo: PasabuyRepository, ownerId: string, batchId: string, raw: unknown): Promise<{ ok: true; order: Order } | { ok: false; error: string }> {
  const parsed = addOrderInput.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." }
  const batch = await repo.getBatch(batchId)
  if (!batch || batch.ownerId !== ownerId) return { ok: false, error: "We couldn't find that batch. Refresh the page." }
  const { item, link, estimate, buyerId, buyerName, buyerContact } = parsed.data
  if (buyerId !== undefined && (await repo.getBuyer(buyerId))?.batchId !== batchId) return { ok: false, error: "We couldn't find that buyer. Refresh the page." }
  const buyer = buyerId !== undefined ? { id: buyerId } : { name: buyerName!, contact: buyerContact ?? null, viewToken: randomBytes(32).toString("base64url") }
  const order = await repo.createOrder({ batchId, item, link: link ?? null, estimateCentavos: estimate, dpDueCentavos: dpDue(estimate, batch.dpPercent), buyer })
  return { ok: true, order }
}

export const recordDpInput = z.object({
  amount: pesos,
  method: optional(z.string().refine((m) => ALL_PAYMENT_METHODS.includes(m), "Pick a bank or e-wallet from the list.")),
  note: optional(z.string().trim().max(200, "Note is too long (200 max).")),
})

/** The new status comes only from transition(); nothing status-like is read from `raw`. */
export async function recordDp(repo: PasabuyRepository, ownerId: string, orderId: string, raw: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = recordDpInput.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." }
  const order = await repo.getOrder(orderId)
  const batch = order && (await repo.getBatch(order.batchId))
  if (!order || !batch || batch.ownerId !== ownerId) return { ok: false, error: "We couldn't find that order. Refresh the page." }
  const { amount, method, note } = parsed.data
  const result = transition(order, { type: "record_dp", amountCentavos: amount })
  if (!result.ok) return result
  try {
    await repo.saveTransition({ orderId, from: order.status, version: order.version, to: result.status, note: "DP received", payment: { kind: "dp", amountCentavos: amount, method: method ?? null, note: note ?? null } })
  } catch {
    return { ok: false, error: "This order just changed. Refresh and try again." } // stale write (e.g. double submit)
  }
  return { ok: true }
}

/** The receipt total in the destination's currency, as minor units. The form field is still called `yen` (it predates other currencies). */
const receiptTotal = (currency: string, digits: number) =>
  z.string(`Enter the receipt total in ${currency}.`).transform((s, ctx) => {
    try {
      const n = parseAmount(s, digits, maxReceiptMinor(digits))
      if (n > 0) return n
      ctx.addIssue({ code: "custom", message: "Receipt total must be more than zero." })
    } catch (e) {
      ctx.addIssue({ code: "custom", message: e instanceof RangeError ? `Receipt total can be at most 10,000,000 ${currency}.` : digits ? `Enter the receipt total in ${currency}, like 19.99.` : `Enter the receipt total in ${currency} as a whole number.` })
    }
    return z.NEVER
  })

export const markBoughtInput = (dest: ReturnType<typeof destinationOf>) => z.object({
  yen: receiptTotal(dest.currency, minorDigits(dest.currency)),
  receiptAt: z.string("Enter the receipt date and time.").transform((s, ctx) => {
    const at = parseLocalTime(s.trim(), dest.timeZone)
    if (!at) ctx.addIssue({ code: "custom", message: "Enter the receipt date and time." })
    return at ?? z.NEVER
  }),
  receipt: z.instanceof(File, { error: "Choose a receipt photo." }).superRefine(async (f, ctx) => {
    const error = await checkReceiptFile(f)
    if (error) ctx.addIssue({ code: "custom", message: error })
  }),
})

/** Status comes only from transition(), which runs before the upload so an illegal action never leaves an orphan file. */
export async function markBought(repo: PasabuyRepository, storage: ReceiptStorage, ownerId: string, orderId: string, raw: unknown, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const order = await repo.getOrder(orderId)
  const batch = order && (await repo.getBatch(order.batchId))
  if (!order || !batch || batch.ownerId !== ownerId) return { ok: false, error: "We couldn't find that order. Refresh the page." }
  const parsed = await markBoughtInput(destinationOf(batch.destination)).safeParseAsync(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." }
  const { yen: receiptAmount, receiptAt, receipt } = parsed.data
  const path = receiptPath(ownerId, orderId, receipt)
  const result = transition(order, { type: "mark_bought", receiptAmount, receiptAt, receiptPath: path, now })
  if (!result.ok) return result
  try {
    await storage.upload(path, receipt)
  } catch {
    return { ok: false, error: "Couldn't upload the receipt. Try again." }
  }
  // ponytail: a failed DB write after a successful upload leaves an orphan object; add a cleanup job if it ever matters.
  try {
    await repo.saveTransition({ orderId, from: order.status, version: order.version, to: result.status, note: order.status === "requested" ? "Bought with no DP (at risk)" : `Bought in ${destinationOf(batch.destination).label}`, fields: { receiptAmount, receiptAt, receiptPath: path } })
  } catch {
    return { ok: false, error: "This order just changed. Refresh and try again." }
  }
  return { ok: true }
}

export const setRateInput = z.object({
  rate: z.string("Enter the exchange rate.").transform((s, ctx) => {
    try {
      return parseRate(s)
    } catch (e) {
      ctx.addIssue({ code: "custom", message: (e as Error).message })
      return z.NEVER
    }
  }),
  source: z.enum(["google", "card"], "Pick where the rate came from."),
})

/** Price and fee are computed here from the stored receipt amount; nothing money-like is read from `raw` except the rate. */
export async function setRate(repo: PasabuyRepository, ownerId: string, orderId: string, raw: unknown): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = setRateInput.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." }
  const order = await repo.getOrder(orderId)
  const batch = order && (await repo.getBatch(order.batchId))
  if (!order || !batch || batch.ownerId !== ownerId) return { ok: false, error: "We couldn't find that order. Refresh the page." }
  if (order.receiptAmount == null) return { ok: false, error: "Mark the order bought before setting the rate." }
  const { rate: rateMicros, source } = parsed.data
  const final = finalCentavos(order.receiptAmount, rateMicros, minorDigits(destinationOf(batch.destination).currency))
  const fee = pasabuyFee(final, batch.feePercent, batch.feeMinCentavos)
  const result = transition(order, { type: "set_rate", finalCentavos: final, feeCentavos: fee })
  if (!result.ok) return result
  try {
    await repo.saveTransition({ orderId, from: order.status, version: order.version, to: result.status, note: `Rate set (${source === "google" ? "Google" : "card"}) · price locked`, fields: { rateMicros, rateSource: source, finalCentavos: final, feeCentavos: fee } })
  } catch {
    return { ok: false, error: "This order just changed. Refresh and try again." }
  }
  return { ok: true }
}

const PAYMENT = {
  balance: { action: "record_balance", note: "Balance received", doneStatus: "paid", doneNote: "Balance received · fully paid" },
  refund: { action: "record_refund", note: "Refund sent", doneStatus: "refunded", doneNote: "Refund sent · fully refunded" },
} as const

/** Shared by the payments recorded after DP; the amount is checked by transition() against the ledger. */
async function recordPayment(repo: PasabuyRepository, ownerId: string, orderId: string, raw: unknown, kind: keyof typeof PAYMENT): Promise<{ ok: true } | { ok: false; error: string }> {
  const parsed = recordDpInput.safeParse(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." }
  const order = await repo.getOrder(orderId)
  const batch = order && (await repo.getBatch(order.batchId))
  if (!order || !batch || batch.ownerId !== ownerId) return { ok: false, error: "We couldn't find that order. Refresh the page." }
  const { amount, method, note } = parsed.data
  const p = PAYMENT[kind]
  const result = transition(order, { type: p.action, amountCentavos: amount })
  if (!result.ok) return result
  try {
    await repo.saveTransition({ orderId, from: order.status, version: order.version, to: result.status, note: result.status === p.doneStatus ? p.doneNote : p.note, payment: { kind, amountCentavos: amount, method: method ?? null, note: note ?? null } })
  } catch {
    return { ok: false, error: "This order just changed. Refresh and try again." }
  }
  return { ok: true }
}

export const recordBalance = (repo: PasabuyRepository, ownerId: string, orderId: string, raw: unknown) => recordPayment(repo, ownerId, orderId, raw, "balance")
export const recordRefund = (repo: PasabuyRepository, ownerId: string, orderId: string, raw: unknown) => recordPayment(repo, ownerId, orderId, raw, "refund")

/** For actions that take no form input: sold out and hand over. */
async function simpleAction(repo: PasabuyRepository, ownerId: string, orderId: string, action: OrderAction, note: (o: Order, b: Batch) => string): Promise<{ ok: true } | { ok: false; error: string }> {
  const order = await repo.getOrder(orderId)
  const batch = order && (await repo.getBatch(order.batchId))
  if (!order || !batch || batch.ownerId !== ownerId) return { ok: false, error: "We couldn't find that order. Refresh the page." }
  const result = transition(order, action)
  if (!result.ok) return result
  try {
    await repo.saveTransition({ orderId, from: order.status, version: order.version, to: result.status, note: note(order, batch) })
  } catch {
    return { ok: false, error: "This order just changed. Refresh and try again." }
  }
  return { ok: true }
}

export const markSoldOut = (repo: PasabuyRepository, ownerId: string, orderId: string) =>
  simpleAction(repo, ownerId, orderId, { type: "mark_sold_out" }, (o, b) => (o.payments.length ? `Sold out in ${destinationOf(b.destination).label}` : "Sold out · nothing was paid, order closed"))

export const handOver = (repo: PasabuyRepository, ownerId: string, orderId: string) => simpleAction(repo, ownerId, orderId, { type: "hand_over" }, () => "Handed over")

export const editReceiptInput = (dest: ReturnType<typeof destinationOf>) => markBoughtInput(dest).omit({ receipt: true }).extend({
  // An untouched file input arrives as an empty File: keep the old photo.
  receipt: z.preprocess((v) => (v instanceof File && v.size === 0 ? undefined : v), markBoughtInput(dest).shape.receipt.optional()),
  rate: optional(setRateInput.shape.rate),
  source: optional(setRateInput.shape.source),
})

/** Corrects the receipt (and, once priced, the rate); price and fee are recomputed here. Like markBought, transition() runs before any upload. */
export async function editReceipt(repo: PasabuyRepository, storage: ReceiptStorage, ownerId: string, orderId: string, raw: unknown, now = new Date()): Promise<{ ok: true } | { ok: false; error: string }> {
  const order = await repo.getOrder(orderId)
  const batch = order && (await repo.getBatch(order.batchId))
  if (!order || !batch || batch.ownerId !== ownerId) return { ok: false, error: "We couldn't find that order. Refresh the page." }
  const dest = destinationOf(batch.destination)
  const parsed = await editReceiptInput(dest).safeParseAsync(raw)
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." }
  const { yen: receiptAmount, receiptAt, receipt, rate, source } = parsed.data
  const priced = order.status === "priced"
  const rateMicros = rate ?? order.rateMicros
  const rateSource = source ?? order.rateSource
  const final = priced && rateMicros != null ? finalCentavos(receiptAmount, rateMicros, minorDigits(dest.currency)) : null
  const fee = final === null ? null : pasabuyFee(final, batch.feePercent, batch.feeMinCentavos)
  const result = transition(order, { type: "edit_receipt", receiptAmount, receiptAt, now, finalCentavos: final, feeCentavos: fee })
  if (!result.ok) return result
  const path = receipt ? receiptPath(ownerId, orderId, receipt) : order.receiptPath
  if (receipt) {
    try {
      await storage.upload(path!, receipt)
    } catch {
      return { ok: false, error: "Couldn't upload the receipt. Try again." }
    }
  }
  const rateChanged = priced && (rateMicros !== order.rateMicros || rateSource !== order.rateSource)
  try {
    await repo.saveTransition({
      orderId, from: order.status, version: order.version, to: result.status, note: rateChanged ? "Receipt and rate corrected" : "Receipt corrected",
      fields: { receiptAmount, receiptAt, receiptPath: path, ...(priced && { rateMicros, rateSource, finalCentavos: final, feeCentavos: fee }) },
    })
  } catch {
    return { ok: false, error: "This order just changed. Refresh and try again." }
  }
  return { ok: true }
}
