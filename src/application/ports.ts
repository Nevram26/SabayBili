import type { Batch, Buyer, Order } from "@/domain/order"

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
}
