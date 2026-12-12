import type { Ledger, OrderStatus } from "./order"
import { MAX_CENTAVOS, balance, refundOwed } from "./money"

export type OrderAction =
  | { type: "record_dp"; amountCentavos: number }
  | { type: "mark_bought"; receiptAmount: number; receiptAt: Date; receiptPath: string; now: Date }
  | { type: "set_rate"; finalCentavos: number; feeCentavos: number }
  | { type: "mark_sold_out" }
  | { type: "record_balance"; amountCentavos: number }
  | { type: "edit_receipt"; receiptAmount: number; receiptAt: Date; now: Date; finalCentavos: number | null; feeCentavos: number | null }
  | { type: "record_refund"; amountCentavos: number }
  | { type: "hand_over" }
export type ActionType = OrderAction["type"]
export type TransitionResult = { ok: true; status: OrderStatus } | { ok: false; error: string }

const FROM: Record<ActionType, OrderStatus[]> = {
  record_dp: ["requested"],
  mark_bought: ["requested", "dp_paid"],
  set_rate: ["bought"],
  mark_sold_out: ["requested", "dp_paid"],
  record_balance: ["priced"],
  edit_receipt: ["bought", "priced"],
  record_refund: ["sold_out", "paid"],
  hand_over: ["paid"],
}

const positiveInt = (n: number) => Number.isInteger(n) && n > 0
const hasBalancePayment = (o: Ledger) => o.payments.some((p) => p.kind === "balance")
const ok = (status: OrderStatus): TransitionResult => ({ ok: true, status })
const fail = (error: string): TransitionResult => ({ ok: false, error })

/** New price and fee for a bought order: paid if what is already paid covers it, priced otherwise. */
function repriced(order: Ledger, finalCentavos: number | null, feeCentavos: number | null): TransitionResult {
  if (finalCentavos === null || feeCentavos === null || !positiveInt(finalCentavos) || !Number.isInteger(feeCentavos) || feeCentavos < 0) {
    return fail("Final price must be positive and fee must be zero or more.")
  }
  if (finalCentavos + feeCentavos > MAX_CENTAVOS) return fail("That price is too large. Check the receipt amount and rate.")
  const due = balance({ ...order, finalCentavos, feeCentavos })
  return ok(due !== null && due <= 0 ? "paid" : "priced")
}

export function transition(order: Ledger, action: OrderAction): TransitionResult {
  if (!FROM[action.type].includes(order.status)) {
    return fail("This order has moved on. Refresh the page to see what's next.")
  }
  switch (action.type) {
    case "record_dp":
      return positiveInt(action.amountCentavos) ? ok("dp_paid") : fail("Amount must be a positive whole number of centavos.")
    case "mark_bought":
      if (!positiveInt(action.receiptAmount)) return fail("Receipt amount must be a positive whole number.")
      if (action.receiptAt > action.now) return fail("Receipt date cannot be in the future.")
      if (!action.receiptPath.trim()) return fail("A receipt is required.")
      return ok("bought")
    case "set_rate":
      return repriced(order, action.finalCentavos, action.feeCentavos)
    case "mark_sold_out":
      return ok("sold_out")
    case "record_balance": {
      if (!positiveInt(action.amountCentavos)) return fail("Amount must be a positive whole number of centavos.")
      const due = balance(order)
      if (due === null) return fail("Price is still pending.")
      return ok(due - action.amountCentavos <= 0 ? "paid" : "priced")
    }
    case "edit_receipt":
      if (hasBalancePayment(order)) return fail("Receipt is locked once a balance payment is recorded.")
      if (!positiveInt(action.receiptAmount)) return fail("Receipt amount must be a positive whole number.")
      if (action.receiptAt > action.now) return fail("Receipt date cannot be in the future.")
      return order.status === "bought" ? ok("bought") : repriced(order, action.finalCentavos, action.feeCentavos)
    case "record_refund": {
      if (!positiveInt(action.amountCentavos)) return fail("Amount must be a positive whole number of centavos.")
      const owed = refundOwed(order)
      if (action.amountCentavos > owed) return fail("Refund cannot exceed the amount owed to the buyer.")
      // paid stays paid (not "refunded") so a refunded overpayment can still be handed over.
      if (order.status === "paid") return ok("paid")
      return ok(action.amountCentavos === owed ? "refunded" : "sold_out")
    }
    case "hand_over":
      return balance(order) === 0 ? ok("handed_over") : fail(refundOwed(order) > 0 ? "Record the refund owed to the buyer before handing over." : "The order must be fully settled before handover.")
  }
}

export function allowedActions(order: Ledger): ActionType[] {
  return (Object.keys(FROM) as ActionType[]).filter((type) => {
    if (!FROM[type].includes(order.status)) return false
    if (type === "edit_receipt") return !hasBalancePayment(order)
    if (type === "hand_over") return balance(order) === 0
    if (type === "record_refund") return refundOwed(order) > 0
    return true
  })
}
