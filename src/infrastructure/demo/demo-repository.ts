import type { PasabuyRepository } from "@/application/ports"
import { demoBatches, demoBuyers, demoOrders } from "./demo-data"

const resolve = <T>(v: T) => Promise.resolve(v)

export const demoRepository: PasabuyRepository = {
  listBatches: (ownerId) => resolve(demoBatches.filter((b) => b.ownerId === ownerId)),
  createBatch: (input) => {
    const batch = { ...input, id: crypto.randomUUID(), createdAt: new Date() }
    demoBatches.unshift(batch)
    return resolve(batch)
  },
  getBatch: (id) => resolve(demoBatches.find((b) => b.id === id) ?? null),
  listBuyers: (batchId) => resolve(demoBuyers.filter((b) => b.batchId === batchId)),
  listOrdersByBatch: (batchId) => resolve(demoOrders.filter((o) => o.batchId === batchId)),
  getOrder: (id) => resolve(demoOrders.find((o) => o.id === id) ?? null),
  getBuyer: (id) => resolve(demoBuyers.find((b) => b.id === id) ?? null),
  getBuyerByToken: (token) => resolve(demoBuyers.find((b) => b.viewToken === token) ?? null),
  listOrdersByBuyer: (buyerId) => resolve(demoOrders.filter((o) => o.buyerId === buyerId)),
}
