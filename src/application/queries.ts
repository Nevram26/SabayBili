import type { Batch, Buyer, Order } from "@/domain/order"
import { balance, paidSoFar, refundOwed } from "@/domain/money"
import { allowedActions, type ActionType } from "@/domain/transition"
import { dashboardNumbers, isAtRisk, type DashboardNumbers } from "@/domain/dashboard"
import type { PasabuyRepository } from "./ports"

export type NavBatch = { id: string; name: string }
export type OrderRow = { order: Order; buyerName: string; batchName: string; balance: number | null; refundOwed: number }

const toNav = (batches: Batch[]): NavBatch[] => batches.map(({ id, name }) => ({ id, name }))
const toRow = (order: Order, buyerName: string, batchName: string): OrderRow => ({ order, buyerName, batchName, balance: balance(order), refundOwed: refundOwed(order) })
const isSettled = (o: Order) => o.status === "handed_over" || o.status === "refunded" || (o.status === "sold_out" && refundOwed(o) === 0)

export type OverviewView = {
  navBatches: NavBatch[]
  batches: { batch: Batch; orderCount: number; buyerCount: number; settled: boolean }[]
  numbers: DashboardNumbers
  recent: OrderRow[]
}

export async function getOverview(repo: PasabuyRepository, ownerId: string): Promise<OverviewView> {
  const batches = await repo.listBatches(ownerId)
  const perBatch = await Promise.all(batches.map(async (batch) => ({ batch, buyers: await repo.listBuyers(batch.id), orders: await repo.listOrdersByBatch(batch.id) })))
  const names = new Map(perBatch.flatMap((p) => p.buyers.map((b) => [b.id, b.name] as const)))
  const batchName = new Map(batches.map((b) => [b.id, b.name]))
  const all = perBatch.flatMap((p) => p.orders)
  return {
    navBatches: toNav(batches),
    batches: perBatch.map(({ batch, buyers, orders }) => ({ batch, orderCount: orders.length, buyerCount: buyers.length, settled: orders.length > 0 && orders.every(isSettled) })),
    numbers: dashboardNumbers(all),
    recent: [...all].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, 3).map((o) => toRow(o, names.get(o.buyerId) ?? "", batchName.get(o.batchId) ?? "")),
  }
}

export type BatchView = {
  navBatches: NavBatch[]
  batch: Batch
  settled: boolean
  orderCount: number
  numbers: DashboardNumbers
  groups: { buyer: Buyer; rows: OrderRow[] }[]
}

export async function getBatchView(repo: PasabuyRepository, ownerId: string, batchId: string): Promise<BatchView | null> {
  const batch = await repo.getBatch(batchId)
  if (!batch || batch.ownerId !== ownerId) return null
  const [navBatches, buyers, orders] = await Promise.all([repo.listBatches(ownerId), repo.listBuyers(batchId), repo.listOrdersByBatch(batchId)])
  return {
    navBatches: toNav(navBatches),
    batch,
    settled: orders.length > 0 && orders.every(isSettled),
    orderCount: orders.length,
    numbers: dashboardNumbers(orders),
    groups: buyers.map((buyer) => ({ buyer, rows: orders.filter((o) => o.buyerId === buyer.id).map((o) => toRow(o, buyer.name, batch.name)) })).filter((g) => g.rows.length),
  }
}

export type OrderView = {
  navBatches: NavBatch[]
  order: Order
  buyer: Buyer
  batch: Batch
  balance: number | null
  refundOwed: number
  paidSoFar: number
  allowedActions: ActionType[]
  atRisk: boolean
}

export async function getOrderView(repo: PasabuyRepository, ownerId: string, orderId: string): Promise<OrderView | null> {
  const order = await repo.getOrder(orderId)
  if (!order) return null
  const [batch, buyer] = await Promise.all([repo.getBatch(order.batchId), repo.getBuyer(order.buyerId)])
  if (!batch || !buyer || batch.ownerId !== ownerId) return null
  return {
    navBatches: toNav(await repo.listBatches(ownerId)),
    order, buyer, batch,
    balance: balance(order), refundOwed: refundOwed(order), paidSoFar: paidSoFar(order.payments),
    allowedActions: allowedActions(order), atRisk: isAtRisk(order),
  }
}

export type BuyerView = { buyer: Buyer; batch: Batch; rows: OrderRow[]; totalToSettle: number }

/** The token is the only credential; this view must never include other buyers. */
export async function getBuyerView(repo: PasabuyRepository, token: string): Promise<BuyerView | null> {
  const buyer = await repo.getBuyerByToken(token)
  if (!buyer) return null
  const [batch, orders] = await Promise.all([repo.getBatch(buyer.batchId), repo.listOrdersByBuyer(buyer.id)])
  if (!batch) return null
  const rows = orders.map((o) => toRow(o, buyer.name, batch.name))
  return { buyer, batch, rows, totalToSettle: rows.reduce((n, r) => n + Math.max(r.balance ?? 0, 0), 0) }
}
