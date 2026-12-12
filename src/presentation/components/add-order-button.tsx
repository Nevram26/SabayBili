"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { dpDue, parsePeso } from "@/domain/money"
import { formatPeso } from "../format"
import type { CreateBatchAction as AddOrderAction } from "./create-batch-button"
import { Modal, ModalHeader } from "./modal"
import { FormAlert, useFieldCheck, useKeepOnError } from "./form-feedback"

const input = "mt-2 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring aria-[invalid=true]:border-red-500"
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
  const [state, onSubmit, pending] = useKeepOnError(action)
  const [fieldError, checkRef, alertId] = useFieldCheck()
  const hint = dpHint(estimate, dpPercent)
  return <>
    <button onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full bg-lime px-4 text-sm font-bold text-charcoal transition-transform hover:scale-[1.02] active:scale-[.98]"><Plus size={16} />Add order</button>
    {open && <Modal labelledBy="new-order-title" onClose={() => setOpen(false)}><form ref={checkRef} onSubmit={onSubmit} className="p-6">
      <ModalHeader id="new-order-title" eyebrow="New order" title="Add an order" onClose={() => setOpen(false)} />
      <label className="mt-6 block text-sm font-semibold" htmlFor="order-buyer">Buyer</label>
      <select id="order-buyer" value={buyer} onChange={(e) => setBuyer(e.target.value)} className={input}>{buyers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}<option value={NEW}>New buyer…</option></select>
      {buyer === NEW
        ? <div className="mt-4 flex gap-3"><div className="flex-1"><label className="text-sm font-semibold" htmlFor="buyer-name">Name</label><input id="buyer-name" name="buyerName" required maxLength={80} className={input} /></div><div className="flex-1"><label className="text-sm font-semibold" htmlFor="buyer-contact">Contact (optional)</label><input id="buyer-contact" name="buyerContact" maxLength={120} className={input} /></div></div>
        : <input type="hidden" name="buyerId" value={buyer} />}
      <label className="mt-4 block text-sm font-semibold" htmlFor="order-item">Item</label>
      <input id="order-item" name="item" required maxLength={120} data-autofocus placeholder="e.g. Onitsuka Tiger Mexico 66" className={input} />
      <label className="mt-4 block text-sm font-semibold" htmlFor="order-link">Link (optional)</label>
      <input id="order-link" name="link" type="url" placeholder="https://…" className={input} />
      <label className="mt-4 block text-sm font-semibold" htmlFor="order-estimate">Estimate</label>
      <div className="relative"><span className="absolute left-3 top-5 text-sm text-muted-foreground">₱</span><input id="order-estimate" name="estimate" required inputMode="decimal" placeholder="8,000" value={estimate} onChange={(e) => setEstimate(e.target.value)} className={`${input} pl-8`} /></div>
      {hint && <p className="mt-2 font-mono text-xs text-muted-foreground">{hint}</p>}
      <FormAlert id={alertId} message={fieldError ?? state?.error} className="mt-4" />
      <button disabled={pending} className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-charcoal text-sm font-bold text-white transition-colors enabled:hover:bg-charcoal/85 disabled:opacity-60">{pending ? "Saving…" : "Save order"}</button>
    </form></Modal>}
  </>
}
