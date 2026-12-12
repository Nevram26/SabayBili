import Link from "next/link"
import type { ReactNode } from "react"
import { WalletCards } from "lucide-react"
import type { NavBatch } from "@/application/queries"
import { MobileNav } from "./mobile-nav"
import { LogoMark, Wordmark } from "./ui"

export type Account = { email: string; signOut: () => Promise<void> }
type Props = { account: Account; title: string; eyebrow: string; batches: NavBatch[]; activeBatchId?: string; overview?: boolean; children: ReactNode; action?: ReactNode }

export function Shell({ account, title, eyebrow, batches, activeBatchId, overview, children, action }: Props) {
  const mobileLinks = [{ label: "Overview", href: "/batches" }, ...batches.map((b) => ({ label: b.name, href: `/batches/${b.id}` }))]
  return (
    <div className="min-h-screen bg-background text-foreground">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-charcoal focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col border-r border-border bg-card lg:flex">
        <Link href="/batches" className="flex h-[76px] items-center gap-3 border-b border-border px-6">
          <LogoMark className="size-9" />
          <Wordmark className="text-xl" />
        </Link>
        <div className="px-4 pt-6">
          <p className="px-3 pb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Workspace</p>
          <nav aria-label="Workspace" className="flex flex-col gap-1">
            <Link href="/batches" className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors ${overview ? "bg-charcoal text-white" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}><WalletCards size={17} />Overview</Link>
          </nav>
        </div>
        <div className="mt-8 px-4">
          <p className="px-3 pb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">Recent batches</p>
          <nav aria-label="Batches" className="flex flex-col gap-1">
            {batches.map((batch) => <Link key={batch.id} href={`/batches/${batch.id}`} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"><span className={`size-2 rounded-full ${batch.id === activeBatchId ? "bg-lime" : "bg-border"}`} />{batch.name}</Link>)}
          </nav>
        </div>
        <div className="mt-auto p-4">
          <div className="flex items-center gap-3 px-3 py-3"><span className="grid size-9 shrink-0 place-items-center rounded-full bg-charcoal font-mono text-xs font-bold uppercase text-lime">{account.email.slice(0, 2)}</span><span className="min-w-0 flex-1"><span title={account.email} className="block truncate text-sm font-semibold">{account.email}</span><form action={account.signOut}><button className="min-h-6 text-xs text-muted-foreground underline hover:text-foreground">Sign out</button></form></span></div>
        </div>
      </aside>
      <div className="lg:pl-[248px]">
        <header className="sticky top-0 z-30 flex min-h-[76px] items-center justify-between border-b border-border bg-background/90 px-5 backdrop-blur-md md:px-8">
          <div className="flex items-center gap-3">
            <Link href="/batches" aria-label="SabayBili overview" className="lg:hidden"><LogoMark className="size-9" /></Link>
            <MobileNav links={mobileLinks} email={account.email} signOut={account.signOut} />
            <div><p className="font-mono text-[10px] uppercase tracking-[0.17em] text-muted-foreground">{eyebrow}</p><h1 className="mt-0.5 text-lg font-extrabold tracking-tight md:text-xl">{title}</h1></div>
          </div>
          <div className="flex items-center gap-2 md:gap-3">
            {action}
          </div>
        </header>
        <main id="main" className="mx-auto max-w-[1440px] px-5 py-7 md:px-8 md:py-9">{children}</main>
      </div>
    </div>
  )
}
