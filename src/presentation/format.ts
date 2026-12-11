import type { OrderStatus } from "@/domain/order"
import type { ActionType } from "@/domain/transition"

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" })
export const formatPeso = (centavos: number) => peso.format(centavos / 100)

export const formatYen = (yen: number) => `¥${yen.toLocaleString("en-US")}`

/** Integer math only: micros -> 4 decimals, rounded half up. */
export function formatRate(rateMicros: number) {
  const ten_thousandths = Math.round(rateMicros / 100)
  return `₱${Math.floor(ten_thousandths / 10000)}.${String(ten_thousandths % 10000).padStart(4, "0")} / ¥`
}

// Fixed zone so server and client render the same text.
export function formatDateTime(date: Date, timeZone = "Asia/Manila") {
  return new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false }).format(date)
}
export const formatDate = (date: Date, timeZone = "Asia/Manila") => new Intl.DateTimeFormat("en-US", { timeZone, month: "short", day: "numeric", year: "numeric" }).format(date)

export function statusLabel(view: { status: OrderStatus; refundOwed: number }) {
  switch (view.status) {
    case "requested": return "Awaiting DP"
    case "dp_paid": return "DP paid"
    case "bought": return "Price pending"
    case "priced": return "Balance due"
    case "paid": return view.refundOwed > 0 ? "Refund owed" : "Ready to hand over"
    case "sold_out": return view.refundOwed > 0 ? "Refund owed" : "Closed"
    case "refunded": return "Refunded"
    case "handed_over": return "Handed over"
  }
}

export const ACTION_LABEL: Record<ActionType, string> = {
  record_dp: "Record down payment",
  mark_bought: "Mark bought",
  set_rate: "Set exchange rate",
  mark_sold_out: "Mark sold out",
  record_balance: "Record balance payment",
  edit_receipt: "Edit receipt",
  record_refund: "Record refund",
  hand_over: "Mark handed over",
}

export const RATE_SOURCE_LABEL = { google: "Google · receipt time", card: "Card charge" } as const
