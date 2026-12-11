"use client"

import { useState } from "react"
import { Check, Plus } from "lucide-react"
import { SectionLabel } from "./ui"

export function CreateBatchButton() {
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  return <>
    <button onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-full bg-lime px-4 text-sm font-bold text-charcoal transition-transform hover:scale-[1.02] active:scale-[.98]"><Plus size={16} />Create batch</button>
    {open && <div className="fixed inset-0 z-50 grid place-items-center bg-charcoal/50 p-4" role="dialog" aria-modal="true" aria-labelledby="new-batch-title"><div className="w-full max-w-md rounded-3xl border border-border bg-background p-6 shadow-2xl"><div className="flex items-start justify-between"><div><SectionLabel>New trip</SectionLabel><h2 id="new-batch-title" className="mt-2 text-2xl font-black tracking-tight">Start a batch</h2></div><button className="rounded-lg px-2 py-1 text-muted-foreground hover:bg-muted" onClick={() => setOpen(false)} aria-label="Close">×</button></div><label className="mt-6 block text-sm font-semibold" htmlFor="batch-name">Batch name</label><input id="batch-name" placeholder="e.g. Tokyo, Dec" className="mt-2 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring" /><div className="mt-4 flex gap-3"><div className="flex-1"><label className="text-sm font-semibold" htmlFor="dp-percent">Down payment</label><div className="relative mt-2"><input id="dp-percent" defaultValue="25" type="number" className="h-11 w-full rounded-xl border border-border bg-card px-3 pr-8 text-sm" /><span className="absolute right-3 top-3 text-sm text-muted-foreground">%</span></div></div><div className="flex-1"><label className="text-sm font-semibold" htmlFor="fee-percent">Service fee</label><div className="relative mt-2"><input id="fee-percent" defaultValue="10" type="number" className="h-11 w-full rounded-xl border border-border bg-card px-3 pr-8 text-sm" /><span className="absolute right-3 top-3 text-sm text-muted-foreground">%</span></div></div></div><p className="mt-4 rounded-xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">Demo mode: this form is a preview only. Connect a database to save batches.</p><button onClick={() => { setCopied(true); window.setTimeout(() => setCopied(false), 1800) }} className="mt-5 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-charcoal text-sm font-bold text-white">{copied ? <><Check size={16} />Got it</> : "Save batch (preview only)"}</button></div></div>}
  </>
}
