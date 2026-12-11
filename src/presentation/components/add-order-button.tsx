"use client"

import { useActionState, useState } from "react"
import { Plus } from "lucide-react"
import { dpDue, parsePeso } from "@/domain/money"
import { formatPeso } from "../format"
import type { CreateBatchAction as AddOrderAction } from "./create-batch-button"
import { SectionLabel } from "./ui"

const input = "mt-2 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
const NEW = "__new__"

/** Preview only; the server recomputes the DP. */
function dpHint(estimate: string, dpPercent: number) {
  try {
    const c = parsePeso(estimate)
    return c > 0 ? `DP due ≈ ${formatPeso(dpDue(c, dpPercent))} (${dpPercent}%)` : null
  } catch {
    return null
  }
}

export function AddOrderButton({ action, buyers, dpPercent }: { action: AddOrderAction; buyers: { id: string; name: string }[]; dpPercent: number }) {
  const [open, setOpen] = useState(false)
  const [buyer, setBuyer] = useState(buyers[0]?.id ?? NEW)
  const [estimate, setEstimate] = useState("")
  const [state, formAction, pending] = useActionState(action, undefined)
  const hint = dpHint(estimate, dpPercent)
  return <>
    <button onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-full bg-lime px-4 text-sm font-bold text-charcoal transition-transform hover:scale-[1.02] active:scale-[.98]"><Plus size={16} />Add order</button>
    {open && <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-charcoal/50 p-4" role="dialog" aria-modal="true" aria-labelledby="new-order-title"><form action={formAction} className="w-full max-w-md rounded-3xl border border-border bg-background p-6 shadow-2xl">
      <div className="flex items-start justify-between"><div><SectionLabel>New order</SectionLabel><h2 id="new-order-title" className="mt-2 text-2xl font-black tracking-tight">Add an order</h2></div><button type="button" className="rounded-lg px-2 py-1 text-muted-foreground hover:bg-muted" onClick={() => setOpen(false)} aria-label="Close">×</button></div>
      <label className="mt-6 block text-sm font-semibold" htmlFor="order-buyer">Buyer</label>
      <select id="order-buyer" value={buyer} onChange={(e) => setBuyer(e.target.value)} className={input}>{buyers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}<option value={NEW}>New buyer…</option></select>
      {buyer === NEW
        ? <div className="mt-4 flex gap-3"><div className="flex-1"><label className="text-sm font-semibold" htmlFor="buyer-name">Name</label><input id="buyer-name" name="buyerName" required maxLength={80} className={input} /></div><div className="flex-1"><label className="text-sm font-semibold" htmlFor="buyer-contact">Contact (optional)</label><input id="buyer-contact" name="buyerContact" maxLength={120} className={input} /></div></div>
        : <input type="hidden" name="buyerId" value={buyer} />}
      <label className="mt-4 block text-sm font-semibold" htmlFor="order-item">Item</label>
      <input id="order-item" name="item" required maxLength={120} autoFocus placeholder="e.g. Onitsuka Tiger Mexico 66" className={input} />
      <label className="mt-4 block text-sm font-semibold" htmlFor="order-link">Link (optional)</label>
      <input id="order-link" name="link" type="url" placeholder="https://…" className={input} />
      <label className="mt-4 block text-sm font-semibold" htmlFor="order-estimate">Estimate</label>
      <div className="relative"><span className="absolute left-3 top-5 text-sm text-muted-foreground">₱</span><input id="order-estimate" name="estimate" required inputMode="decimal" placeholder="8,000" value={estimate} onChange={(e) => setEstimate(e.target.value)} className={`${input} pl-8`} /></div>
      {hint && <p className="mt-2 font-mono text-xs text-muted-foreground">{hint}</p>}
      {state?.error && <p role="alert" className="mt-4 text-sm font-semibold text-red-600">{state.error}</p>}
      <button disabled={pending} className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-charcoal text-sm font-bold text-white disabled:opacity-60">{pending ? "Saving…" : "Save order"}</button>
    </form></div>}
  </>
}
