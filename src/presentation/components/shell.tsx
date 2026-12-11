import Link from "next/link"
import type { ReactNode } from "react"
import { Settings2, ShoppingBag, WalletCards } from "lucide-react"
import type { NavBatch } from "@/application/queries"
import { MobileNav } from "./mobile-nav"
import { Wordmark } from "./ui"

type Props = { title: string; eyebrow: string; batches: NavBatch[]; activeBatchId?: string; overview?: boolean; children: ReactNode; action?: ReactNode }

export function Shell({ title, eyebrow, batches, activeBatchId, overview, children, action }: Props) {
  const mobileLinks = [{ label: "Overview", href: "/batches" }, ...batches.map((b) => ({ label: b.name, href: `/batches/${b.id}` }))]
  return (
    <div className="min-h-screen bg-background text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-border bg-card lg:flex">
        <Link href="/batches" className="flex h-[76px] items-center gap-3 border-b border-border px-6">
          <span className="grid size-9 place-items-center rounded-xl bg-lime text-charcoal"><ShoppingBag size={18} strokeWidth={2.6} /></span>
          <Wordmark className="text-xl" />
        </Link>
        <div className="px-4 pt-6">
          <p className="px-3 pb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Workspace</p>
          <nav className="flex flex-col gap-1">
            <Link href="/batches" className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${overview ? "bg-charcoal text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}><WalletCards size={17} />Overview</Link>
          </nav>
        </div>
        <div className="mt-8 px-4">
          <p className="px-3 pb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Recent batches</p>
          <nav className="flex flex-col gap-1">
            {batches.map((batch) => <Link key={batch.id} href={`/batches/${batch.id}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><span className={`size-2 rounded-full ${batch.id === activeBatchId ? "bg-lime" : "bg-border"}`} />{batch.name}</Link>)}
          </nav>
        </div>
        <div className="mt-auto p-4">
          <div className="mb-3 rounded-2xl border border-border bg-background p-3">
            <div className="flex items-center justify-between"><span className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">Preview mode</span><span className="size-2 rounded-full bg-lime" /></div>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Sample records only. Changes won&apos;t be saved.</p>
          </div>
          <Link href="/login" className="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-muted"><span className="grid size-9 place-items-center rounded-full bg-charcoal font-mono text-xs font-bold text-lime">OR</span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">Organizer</span><span className="block text-xs text-muted-foreground">Demo account</span></span><Settings2 size={16} className="text-muted-foreground" /></Link>
        </div>
      </aside>
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b border-border bg-background/90 px-5 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-3">
            <MobileNav links={mobileLinks} />
            <div><p className="font-mono text-[10px] uppercase tracking-[0.17em] text-muted-foreground">{eyebrow}</p><h1 className="mt-0.5 text-lg font-extrabold tracking-tight md:text-xl">{title}</h1></div>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            <span className="hidden rounded-full border border-border px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-muted-foreground sm:inline-flex">Demo data</span>
            {action}
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9">{children}</main>
      </div>
    </div>
  )
}
