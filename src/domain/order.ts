// Domain entities. Mirrors the Prisma schema in the build guide so a Prisma
// adapter can map rows 1:1. Money = integer centavos, rate = integer millionths.

export type OrderStatus = "requested" | "dp_paid" | "bought" | "priced" | "sold_out" | "paid" | "refunded" | "handed_over"
export type PaymentKind = "dp" | "balance" | "refund"
export type RateSource = "google" | "card"

export type Batch = {
  id: string
  ownerId: string
  name: string
  dpPercent: number
  feePercent: number
  feeMinCentavos: number
  createdAt: Date
}

export type Buyer = {
  id: string
  batchId: string
  name: string
  contact: string | null
  viewToken: string
}

export type Payment = {
  id: string
  orderId: string
  kind: PaymentKind
  amountCentavos: number // always positive; kind decides the sign
  note: string | null
  createdAt: Date
}

export type OrderEvent = {
  id: string
  orderId: string
  fromStatus: OrderStatus | null
  toStatus: OrderStatus
  note: string | null
  createdAt: Date
}

export type Order = {
  id: string
  batchId: string
  buyerId: string
  item: string
  link: string | null
  estimateCentavos: number
  dpDueCentavos: number
  status: OrderStatus
  version: number // bumped by every saved transition; the write guard that stops a double submit
  yenAmount: number | null
  receiptAt: Date | null
  receiptPath: string | null
  rateMicros: number | null
  rateSource: RateSource | null
  finalCentavos: number | null
  feeCentavos: number | null
  createdAt: Date
  payments: Payment[]
  events: OrderEvent[]
}

/** The slice of an order the money and status rules need. Pure functions take this, not a full row. */
export type Ledger = Pick<Order, "status" | "estimateCentavos" | "finalCentavos" | "feeCentavos"> & {
  payments: Pick<Payment, "kind" | "amountCentavos">[]
}
