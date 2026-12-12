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
  destination: string // a DestinationCode; kept a string so an old row never fails to load
  createdAt: Date
}

export type Buyer = {
  id: string
  batchId: string
  name: string
  contact: string | null
  viewToken: string
}

/** Where the money moved through, grouped for the dropdown. Stored as the label. */
export const PAYMENT_METHODS = {
  "E-wallet": ["GCash", "Maya", "GoTyme", "ShopeePay"],
  Bank: ["BPI", "BDO", "UnionBank", "Metrobank", "Security Bank", "Landbank", "RCBC", "PNB"],
  Other: ["Cash"],
} as const
export const ALL_PAYMENT_METHODS: readonly string[] = Object.values(PAYMENT_METHODS).flat()

export type Payment = {
  id: string
  orderId: string
  kind: PaymentKind
  amountCentavos: number // always positive; kind decides the sign
  method: string | null // one of ALL_PAYMENT_METHODS
  note: string | null // the reference number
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
  receiptAmount: number | null // minor units of the batch currency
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
