import type { PasabuyRepository } from "@/application/ports"
import { db } from "./client"

const withLedger = { payments: { orderBy: { createdAt: "asc" } }, events: { orderBy: { createdAt: "asc" } } } as const

export const prismaRepository: PasabuyRepository = {
  listBatches: (ownerId) => db().batch.findMany({ where: { ownerId }, orderBy: { createdAt: "desc" } }),
  createBatch: (data) => db().batch.create({ data }),
  getBatch: (id) => db().batch.findUnique({ where: { id } }),
  listBuyers: (batchId) => db().buyer.findMany({ where: { batchId } }),
  listOrdersByBatch: (batchId) => db().order.findMany({ where: { batchId }, orderBy: { createdAt: "asc" }, include: withLedger }),
  getOrder: (id) => db().order.findUnique({ where: { id }, include: withLedger }),
  getBuyer: (id) => db().buyer.findUnique({ where: { id } }),
  getBuyerByToken: (viewToken) => db().buyer.findUnique({ where: { viewToken } }),
  listOrdersByBuyer: (buyerId) => db().order.findMany({ where: { buyerId }, orderBy: { createdAt: "asc" }, include: withLedger }),
}
