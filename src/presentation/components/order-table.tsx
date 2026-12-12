import Link from "next/link"
import type { OrderRow } from "@/application/queries"
import { formatPeso } from "../format"
import { OrderStatusBadge } from "./ui"
import type { ReactNode } from "react"

// With a batch column (overview mixes batches) or without it (one batch, rows grouped under their buyer).
const COLS = { batch: "md:grid-cols-[minmax(220px,1.5fr)_minmax(130px,1fr)_minmax(100px,.7fr)_minmax(125px,.8fr)]", single: "md:grid-cols-[minmax(220px,1.5fr)_minmax(100px,.7fr)_minmax(125px,.8fr)]" }

function Row({ row, first, showBatch }: { row: OrderRow; first: boolean; showBatch: boolean }) {
  const cols = showBatch ? COLS.batch : COLS.single
  const { order, balance, refundOwed } = row
  const amount = balance == null ? "—" : formatPeso(balance > 0 ? balance : refundOwed)
  return <Link href={`/orders/${order.id}`} className={`grid grid-cols-[1fr_auto] gap-3 px-4 py-4 transition-colors hover:bg-muted/50 ${cols} md:items-center md:gap-4 md:px-5 ${first ? "" : "border-t border-border"}`}><div className="min-w-0"><p className="line-clamp-2 wrap-anywhere text-sm font-bold">{order.item}</p>{showBatch && <p className="mt-1 text-xs text-muted-foreground">{row.buyerName} <span className="md:hidden">· {row.batchName}</span></p>}</div>{showBatch && <span className="hidden text-sm text-muted-foreground md:block">{row.batchName}</span>}<span className="hidden md:block"><OrderStatusBadge status={order.status} refundOwed={refundOwed} /></span><div className="text-right"><p className="font-mono text-sm font-semibold">{amount}</p><p className="mt-1 md:hidden"><OrderStatusBadge status={order.status} refundOwed={refundOwed} /></p></div></Link>
}

export function OrderTable({ groups, showBatch = true }: { groups: { key: string; header?: ReactNode; rows: OrderRow[] }[]; showBatch?: boolean }) {
  return <div className="overflow-hidden rounded-[20px] border border-border bg-card"><div className={`hidden ${showBatch ? COLS.batch : COLS.single} gap-4 border-b border-border bg-muted/50 px-5 py-3 font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground md:grid`}><span>{showBatch ? "Item / buyer" : "Item"}</span>{showBatch && <span>Batch</span>}<span>Status</span><span className="text-right">Balance</span></div>{groups.map((g) => <div key={g.key}>{g.header}{g.rows.map((row, i) => <Row key={row.order.id} row={row} first={i === 0} showBatch={showBatch} />)}</div>)}</div>
}
