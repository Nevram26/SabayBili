import Link from "next/link"
import { ArrowDownLeft, ArrowLeft, ArrowUpRight } from "lucide-react"
import type { BatchView } from "@/application/queries"
import { destinationOf } from "@/domain/destination"
import { currencySymbol, formatDate, formatPeso } from "../format"
import { AddOrderButton } from "../components/add-order-button"
import type { CreateBatchAction } from "../components/create-batch-button"
import { CopyButton } from "../components/copy-button"
import { OrderTable } from "../components/order-table"
import { Shell, type Account } from "../components/shell"
import { Metric, SectionLabel, Status } from "../components/ui"

export function BatchDetails({ view, account, addOrder }: { account: Account; view: BatchView; addOrder: CreateBatchAction }) {
  const { batch, numbers, groups } = view
  return <Shell account={account} title={batch.name} eyebrow="Batch details" batches={view.navBatches} activeBatchId={batch.id}>
    <Link href="/batches" className="mb-4 inline-flex items-center gap-2 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground"><ArrowLeft size={14} />All batches</Link>
    <div className="mb-7 flex flex-wrap items-end justify-between gap-4"><div className="min-w-0"><div className="flex items-center gap-3"><h2 className="text-3xl wrap-anywhere font-black tracking-[-0.05em] md:text-4xl">{batch.name}</h2><Status tone={view.settled ? "neutral" : "lime"}>{view.settled ? "Settled" : "In progress"}</Status></div><p className="mt-2 text-sm text-muted-foreground">Created {formatDate(batch.createdAt)}</p></div><AddOrderButton action={addOrder} buyers={groups.map((g) => ({ id: g.buyer.id, name: g.buyer.name }))} dpPercent={batch.dpPercent} /></div>
    <div className="grid gap-3 sm:grid-cols-3"><Metric featured label="Spent with no DP" value={formatPeso(numbers.spentNoDpCentavos)} note="Items you bought before the buyer paid a DP" icon={ArrowUpRight} /><Metric label="To collect" value={formatPeso(numbers.toCollectCentavos)} note="Balances buyers still owe you in this batch" icon={ArrowDownLeft} /><Metric label="Refunds owed" value={formatPeso(numbers.refundsOwedCentavos)} note="Money to return to buyers" icon={ArrowLeft} /></div>
    <div className="mt-8 rounded-2xl border border-border bg-card p-4"><SectionLabel>Batch settings</SectionLabel><p className="mt-1 text-sm font-semibold">{destinationOf(batch.destination).label} · {currencySymbol(destinationOf(batch.destination).currency)} <span className="mx-2 text-border">/</span> {batch.dpPercent}% down payment <span className="mx-2 text-border">/</span> {batch.feePercent}% fee <span className="mx-2 text-border">/</span> {formatPeso(batch.feeMinCentavos)} minimum</p></div>
    <section className="mt-8"><div className="mb-4 flex items-end justify-between"><div><SectionLabel>Buyer ledger</SectionLabel><h3 className="mt-1 text-xl font-extrabold tracking-tight">Orders by buyer</h3></div><span className="font-mono text-xs text-muted-foreground">{view.orderCount} item{view.orderCount === 1 ? "" : "s"}</span></div>
      <OrderTable showBatch={false} groups={groups.map(({ buyer, rows }) => ({ key: buyer.id, rows, header: <div className="flex items-center justify-between gap-3 border-t border-border bg-muted/50 px-4 py-3 first:border-t-0 md:px-5"><span className="text-xs font-bold">{buyer.name}</span><span className="flex items-center gap-4"><span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">{rows.length} {rows.length === 1 ? "order" : "orders"}</span><CopyButton path={`/b/${buyer.viewToken}`} label="Buyer link" /></span></div> }))} />
    </section>
  </Shell>
}
