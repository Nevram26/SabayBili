"use client"

import Link from "next/link"
import { useState } from "react"
import { Menu } from "lucide-react"

export function MobileNav({ links }: { links: { label: string; href: string }[] }) {
  const [open, setOpen] = useState(false)
  return <>
    <button className="grid size-9 place-items-center rounded-lg border border-border lg:hidden" onClick={() => setOpen(!open)} aria-label="Toggle navigation" aria-expanded={open}><Menu size={18} /></button>
    {open && <nav className="fixed inset-x-0 top-[76px] z-30 flex flex-wrap gap-2 border-b border-border bg-card px-5 py-3 lg:hidden">{links.map((l) => <Link onClick={() => setOpen(false)} key={l.href} href={l.href} className="rounded-lg bg-muted px-3 py-2 text-sm font-semibold">{l.label}</Link>)}</nav>}
  </>
}
