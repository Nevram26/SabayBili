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
  createOrder: ({ buyer, ...order }) =>
    db().$transaction(async (tx) => {
      const buyerId = "id" in buyer ? buyer.id : (await tx.buyer.create({ data: { ...buyer, batchId: order.batchId } })).id
      return tx.order.create({
        data: { ...order, buyerId, events: { create: { fromStatus: null, toStatus: "requested", note: "Order added" } } },
        include: withLedger,
      })
    }),
  saveTransition: ({ orderId, from, version, to, note, payment, fields }) =>
    db().$transaction(async (tx) => {
      const { count } = await tx.order.updateMany({ where: { id: orderId, status: from, version }, data: { status: to, version: { increment: 1 }, ...fields } })
      if (count !== 1) throw new Error("Order changed, refresh and try again")
      if (payment) await tx.payment.create({ data: { ...payment, orderId } })
      await tx.orderEvent.create({ data: { orderId, fromStatus: from, toStatus: to, note } })
    }),
}
