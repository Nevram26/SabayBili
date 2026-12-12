import type { Batch, Buyer, Order, OrderStatus, PaymentKind } from "@/domain/order"

export interface PasabuyRepository {
  listBatches(ownerId: string): Promise<Batch[]>
  createBatch(input: Omit<Batch, "id" | "createdAt">): Promise<Batch>
  getBatch(id: string): Promise<Batch | null>
  listBuyers(batchId: string): Promise<Buyer[]>
  listOrdersByBatch(batchId: string): Promise<Order[]>
  getOrder(id: string): Promise<Order | null>
  getBuyer(id: string): Promise<Buyer | null>
  getBuyerByToken(token: string): Promise<Buyer | null>
  listOrdersByBuyer(buyerId: string): Promise<Order[]>
  /** Creates the buyer if new, the order (status requested) and its first event in one transaction. */
  createOrder(input: {
    batchId: string; item: string; link: string | null; estimateCentavos: number; dpDueCentavos: number
    buyer: { id: string } | { name: string; contact: string | null; viewToken: string }
  }): Promise<Order>
  /** The single write path for status changes. Throws if the order is no longer in `from` (concurrent change). */
  saveTransition(input: {
    orderId: string; from: OrderStatus; to: OrderStatus; note: string | null
    /** The version the caller loaded; the write fails if the order moved on, even to the same status. */
    version: number
    payment?: { kind: PaymentKind; amountCentavos: number; method: string | null; note: string | null }
    /** Order fields this transition locks, written in the same guarded update. */
    fields?: Partial<Pick<Order, "receiptAmount" | "receiptAt" | "receiptPath" | "rateMicros" | "rateSource" | "finalCentavos" | "feeCentavos">>
  }): Promise<void>
}
