"use client"

import Link from "next/link"
import { useState } from "react"
import { Menu } from "lucide-react"
import { LogoMark, Wordmark } from "./ui"

export function MobileNav({ links, email, signOut }: { links: { label: string; href: string }[]; email: string; signOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false)
  return <>
    <button className="grid size-9 place-items-center rounded-lg border border-border transition-colors hover:bg-muted lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open}><Menu size={18} /></button>
    {open && <nav aria-label="Mobile menu" className="fixed inset-x-0 top-[76px] z-30 border-b border-border bg-card px-5 py-3 lg:hidden">
      <Link href="/batches" onClick={() => setOpen(false)} className="mb-3 flex items-center gap-3 border-b border-border pb-3"><LogoMark className="size-8" /><Wordmark className="text-lg" /></Link>
      <div className="flex flex-wrap gap-2">{links.map((l) => <Link onClick={() => setOpen(false)} key={l.href} href={l.href} className="rounded-lg bg-muted px-3 py-2 text-sm font-semibold">{l.label}</Link>)}</div>
      <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3"><span title={email} className="min-w-0 truncate text-sm text-muted-foreground">{email}</span><form action={signOut}><button className="h-10 shrink-0 rounded-lg border border-border px-4 text-sm font-semibold transition-colors hover:bg-muted">Sign out</button></form></div>
    </nav>}
  </>
}
