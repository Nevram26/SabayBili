import { minorDigits } from "@/domain/destination"
import type { OrderStatus } from "@/domain/order"

const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" })
export const formatPeso = (centavos: number) => peso.format(centavos / 100)

/** Amount in minor units (yen, cents) as "¥19,800" or "$19.99". */
export const formatMoney = (amountMinor: number, currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amountMinor / 10 ** minorDigits(currency))

export const currencySymbol = (currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency }).formatToParts(0).find((p) => p.type === "currency")!.value

/** Integer math only: micros -> 4 decimals, rounded half up. */
export function formatRate(rateMicros: number, currency: string) {
  const ten_thousandths = Math.round(rateMicros / 100)
  return `₱${Math.floor(ten_thousandths / 10000)}.${String(ten_thousandths % 10000).padStart(4, "0")} / ${currencySymbol(currency)}`
}

/** A datetime-local value ("2026-12-18T14:32") for the wall clock in `timeZone`. */
export function localInputValue(date: Date, timeZone: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" }).formatToParts(date).map((x) => [x.type, x.value]))
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`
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
    case "bought": return "Waiting for the rate"
    case "priced": return "Balance due"
    case "paid": return view.refundOwed > 0 ? "Refund owed" : "Ready to hand over"
    case "sold_out": return view.refundOwed > 0 ? "Refund owed" : "Closed"
    case "refunded": return "Refunded"
    case "handed_over": return "Handed over"
  }
}

export const PAYMENT_LABEL = { dp: "DP received", balance: "Balance received", refund: "Refund sent" } as const

export const RATE_SOURCE_LABEL = { google: "Google · receipt time", card: "Card charge" } as const

/** History has no past ledger, so a sold-out step can't know if a refund was owed then. */
export const eventLabel = (status: OrderStatus) => (status === "sold_out" ? "Sold out" : statusLabel({ status, refundOwed: 0 }))
