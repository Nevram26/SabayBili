import Link from "next/link"
import { ArrowDownLeft, ArrowLeft, ArrowRight, ArrowUpRight, PackageCheck } from "lucide-react"
import type { OverviewView } from "@/application/queries"
import { formatDate, formatPeso } from "../format"
import { CreateBatchButton, type CreateBatchAction } from "../components/create-batch-button"
import { OrderTable } from "../components/order-table"
import { Shell, type Account } from "../components/shell"
import { Metric, SectionLabel, Status } from "../components/ui"

export function BatchDashboard({ view, account, createBatch }: { account: Account; view: OverviewView; createBatch: CreateBatchAction }) {
  const { numbers, batches, recent } = view
  const latest = batches[0]?.batch
  return <Shell account={account} title="Your batches" eyebrow="Organizer workspace" batches={view.navBatches} overview action={<CreateBatchButton action={createBatch} />}>
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4"><div><div className="mb-3 inline-flex items-center gap-2 rounded-full bg-lime/20 px-3 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-foreground"><span className="size-1.5 rounded-full bg-lime" />The money, all in one place</div><h2 className="max-w-2xl text-3xl font-black leading-[1.03] tracking-[-0.06em] md:text-5xl">A little trip.<br /><span className="text-muted-foreground">A lot less spreadsheet.</span></h2><p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground">Every down payment, receipt, rate and handover — organized around the people who are counting on you.</p></div>{latest && <Link href={`/batches/${latest.id}`} className="hidden items-center gap-2 text-sm font-semibold underline decoration-lime decoration-2 underline-offset-4 sm:flex">Open latest batch <ArrowRight size={15} /></Link>}</div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"><Metric featured label="Spent with no DP" value={formatPeso(numbers.spentNoDpCentavos)} note="Items you bought before the buyer paid a DP" icon={ArrowUpRight} /><Metric label="To collect" value={formatPeso(numbers.toCollectCentavos)} note="Balances buyers still owe you" icon={ArrowDownLeft} /><Metric label="Refunds owed" value={formatPeso(numbers.refundsOwedCentavos)} note="Money to return to buyers" icon={ArrowLeft} /></div>
    <section className="mt-10"><div className="mb-4"><SectionLabel>Trip ledger</SectionLabel><h3 className="mt-1 text-xl font-extrabold tracking-tight">Batches</h3></div>
      {!batches.length && <p className="rounded-[22px] border border-dashed border-border p-8 text-center text-sm text-muted-foreground">A batch is one trip&apos;s orders. Create one to start.</p>}
      <div className="grid gap-4 xl:grid-cols-2">{batches.map(({ batch, orderCount, buyerCount, settled }) => <Link key={batch.id} href={`/batches/${batch.id}`} className="group rounded-[22px] border border-border bg-card p-5 transition-all hover:-translate-y-0.5 hover:border-foreground/30 md:p-6"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><span className={`grid size-11 place-items-center rounded-2xl ${settled ? "bg-muted text-foreground" : "bg-lime text-charcoal"}`}><PackageCheck size={20} /></span><div><p className="font-mono text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Created {formatDate(batch.createdAt)}</p><h4 className="mt-1 text-lg font-extrabold tracking-tight">{batch.name}</h4></div></div><Status tone={settled ? "neutral" : "lime"}>{settled ? "Settled" : "In progress"}</Status></div><div className="mt-6 flex flex-wrap gap-x-7 gap-y-3 border-t border-border pt-4"><div><SectionLabel>Orders</SectionLabel><p className="mt-1 font-mono text-sm">{orderCount} <span className="text-muted-foreground">· {buyerCount} {buyerCount === 1 ? "buyer" : "buyers"}</span></p></div><span className="ml-auto flex items-center gap-2 self-end text-xs font-bold group-hover:text-foreground">View batch <ArrowRight size={14} /></span></div></Link>)}</div>
    </section>
    {recent.length > 0 && <section className="mt-10"><div className="mb-4"><SectionLabel>Latest</SectionLabel><h3 className="mt-1 text-xl font-extrabold tracking-tight">Recent orders</h3></div><OrderTable groups={[{ key: "recent", rows: recent }]} /></section>}
  </Shell>
}
