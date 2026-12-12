import type { PasabuyRepository } from "@/application/ports"
import type { Order } from "@/domain/order"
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
  createOrder: ({ buyer, ...input }) => {
    let buyerId: string
    if ("id" in buyer) buyerId = buyer.id
    else {
      buyerId = crypto.randomUUID()
      demoBuyers.push({ ...buyer, id: buyerId, batchId: input.batchId })
    }
    const id = crypto.randomUUID()
    const now = new Date()
    const order: Order = {
      ...input, id, buyerId, status: "requested", version: 0, receiptAmount: null, receiptAt: null, receiptPath: null, rateMicros: null, rateSource: null, finalCentavos: null, feeCentavos: null,
      createdAt: now, payments: [], events: [{ id: crypto.randomUUID(), orderId: id, fromStatus: null, toStatus: "requested", note: "Order added", createdAt: now }],
    }
    demoOrders.push(order)
    return resolve(order)
  },
  saveTransition: ({ orderId, from, version, to, note, payment, fields }) => {
    const order = demoOrders.find((o) => o.id === orderId)
    if (!order || order.status !== from || order.version !== version) return Promise.reject(new Error("Order changed, refresh and try again"))
    const createdAt = new Date()
    order.status = to
    order.version++
    Object.assign(order, fields)
    if (payment) order.payments.push({ ...payment, id: crypto.randomUUID(), orderId, createdAt })
    order.events.push({ id: crypto.randomUUID(), orderId, fromStatus: from, toStatus: to, note, createdAt })
    return resolve(undefined)
  },
}
