import type { Batch, Buyer, Order, OrderEvent, OrderStatus, Payment } from "@/domain/order"

export const DEMO_OWNER_ID = "demo-owner"

const d = (iso: string) => new Date(iso)
const settings = { ownerId: DEMO_OWNER_ID, dpPercent: 25, feePercent: 10, feeMinCentavos: 15000, destination: "JP" }

export const demoBatches: Batch[] = [
  { id: "tokyo-dec", name: "Tokyo, Dec", createdAt: d("2026-12-01T02:00:00Z"), ...settings },
  { id: "osaka-nov", name: "Osaka, Nov", createdAt: d("2026-11-01T02:00:00Z"), ...settings },
]

// Demo stand-ins for 32 random bytes, base64url (43 chars).
export const demoBuyers: Buyer[] = [
  { id: "buyer-mika", batchId: "tokyo-dec", name: "Mika Santos", contact: null, viewToken: "mK4v9Qx2LpT7wZ1nB6cYdR3sHfJ8uAeG0iOtV5XlNqM" },
  { id: "buyer-ari", batchId: "tokyo-dec", name: "Ari Reyes", contact: null, viewToken: "aR8w3Nz6KdP1yQ4tUe7XmC2vBhJ5sLfG9iOoV0ZnTqE" },
  { id: "buyer-noah", batchId: "osaka-nov", name: "Noah Lim", contact: null, viewToken: "nL2x7Vb4QmR9tYe1KdC6wZp3HsJ8uAfG5iOoN0XlTqM" },
]

const pay = (orderId: string, n: number, kind: Payment["kind"], amountCentavos: number, method: string, note: string, at: string): Payment => ({ id: `${orderId}-pay-${n}`, orderId, kind, amountCentavos, method, note, createdAt: d(at) })
const ev = (orderId: string, n: number, fromStatus: OrderStatus | null, toStatus: OrderStatus, at: string, note: string | null = null): OrderEvent => ({ id: `${orderId}-ev-${n}`, orderId, fromStatus, toStatus, note, createdAt: d(at) })

const base = { version: 0, link: null, receiptAmount: null, receiptAt: null, receiptPath: null, rateMicros: null, rateSource: null, finalCentavos: null, feeCentavos: null } as const

export const demoOrders: Order[] = [
  {
    ...base, id: "ord-onitsuka", batchId: "tokyo-dec", buyerId: "buyer-mika", item: "Onitsuka Tiger Mexico 66 — Birch / Peacoat",
    estimateCentavos: 800000, dpDueCentavos: 200000, status: "priced", receiptAmount: 19800, receiptAt: d("2026-12-08T05:32:00Z"), receiptPath: "demo/onitsuka.jpg",
    rateMicros: 385000, rateSource: "google", finalCentavos: 762300, feeCentavos: 76230, createdAt: d("2026-12-03T03:00:00Z"),
    payments: [pay("ord-onitsuka", 1, "dp", 200000, "GCash", "1009 346 128 554", "2026-12-04T09:15:00Z")],
    events: [ev("ord-onitsuka", 1, null, "requested", "2026-12-03T03:00:00Z"), ev("ord-onitsuka", 2, "requested", "dp_paid", "2026-12-04T09:15:00Z"), ev("ord-onitsuka", 3, "dp_paid", "bought", "2026-12-08T05:32:00Z"), ev("ord-onitsuka", 4, "bought", "priced", "2026-12-08T06:00:00Z", "Rate from Google at receipt time")],
  },
  {
    ...base, id: "ord-bodywash", batchId: "tokyo-dec", buyerId: "buyer-ari", item: "CeraVe Hydrating Body Wash (FB live)",
    estimateCentavos: 100000, dpDueCentavos: 25000, status: "priced", receiptAmount: 2480, receiptAt: d("2026-12-08T06:08:00Z"), receiptPath: "demo/cerave.jpg",
    rateMicros: 385000, rateSource: "card", finalCentavos: 95480, feeCentavos: 15000, createdAt: d("2026-12-05T04:00:00Z"),
    payments: [],
    events: [ev("ord-bodywash", 1, null, "requested", "2026-12-05T04:00:00Z"), ev("ord-bodywash", 2, "requested", "bought", "2026-12-08T06:08:00Z", "Bought without a down payment"), ev("ord-bodywash", 3, "bought", "priced", "2026-12-08T06:30:00Z", "Rate from card charge")],
  },
  {
    ...base, id: "ord-skincare", batchId: "tokyo-dec", buyerId: "buyer-mika", item: "Shiseido skincare set",
    estimateCentavos: 300000, dpDueCentavos: 75000, status: "sold_out", createdAt: d("2026-12-03T03:30:00Z"),
    payments: [pay("ord-skincare", 1, "dp", 75000, "GCash", "1009 346 207 913", "2026-12-04T09:20:00Z")],
    events: [ev("ord-skincare", 1, null, "requested", "2026-12-03T03:30:00Z"), ev("ord-skincare", 2, "requested", "dp_paid", "2026-12-04T09:20:00Z"), ev("ord-skincare", 3, "dp_paid", "sold_out", "2026-12-08T07:00:00Z", "Out of stock in store")],
  },
  {
    ...base, id: "ord-newbalance", batchId: "osaka-nov", buyerId: "buyer-noah", item: "New Balance 530 — White / Silver",
    estimateCentavos: 690000, dpDueCentavos: 172500, status: "paid", receiptAmount: 16900, receiptAt: d("2026-11-21T02:14:00Z"), receiptPath: "demo/nb530.jpg",
    rateMicros: 382000, rateSource: "google", finalCentavos: 645580, feeCentavos: 64558, createdAt: d("2026-11-05T03:00:00Z"),
    payments: [pay("ord-newbalance", 1, "dp", 172500, "Maya", "1008 917 530 246", "2026-11-06T10:00:00Z"), pay("ord-newbalance", 2, "balance", 537638, "BPI", "0458 2291 0736", "2026-11-28T11:30:00Z")],
    events: [ev("ord-newbalance", 1, null, "requested", "2026-11-05T03:00:00Z"), ev("ord-newbalance", 2, "requested", "dp_paid", "2026-11-06T10:00:00Z"), ev("ord-newbalance", 3, "dp_paid", "bought", "2026-11-21T02:14:00Z"), ev("ord-newbalance", 4, "bought", "priced", "2026-11-21T03:00:00Z"), ev("ord-newbalance", 5, "priced", "paid", "2026-11-28T11:30:00Z")],
  },
]
