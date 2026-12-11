"use client"

import { useActionState, useState } from "react"
import { Plus } from "lucide-react"
import { SectionLabel } from "./ui"

export type CreateBatchAction = (prev: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string }>

const input = "mt-2 h-11 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring"

export function CreateBatchButton({ action }: { action: CreateBatchAction }) {
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(action, undefined)
  return <>
    <button onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-2 rounded-full bg-lime px-4 text-sm font-bold text-charcoal transition-transform hover:scale-[1.02] active:scale-[.98]"><Plus size={16} />Create batch</button>
    {open && <div className="fixed inset-0 z-50 grid place-items-center bg-charcoal/50 p-4" role="dialog" aria-modal="true" aria-labelledby="new-batch-title"><form action={formAction} className="w-full max-w-md rounded-3xl border border-border bg-background p-6 shadow-2xl">
      <div className="flex items-start justify-between"><div><SectionLabel>New trip</SectionLabel><h2 id="new-batch-title" className="mt-2 text-2xl font-black tracking-tight">Start a batch</h2></div><button type="button" className="rounded-lg px-2 py-1 text-muted-foreground hover:bg-muted" onClick={() => setOpen(false)} aria-label="Close">×</button></div>
      <label className="mt-6 block text-sm font-semibold" htmlFor="batch-name">Batch name</label>
      <input id="batch-name" name="name" required maxLength={80} autoFocus placeholder="e.g. Tokyo, Dec" className={input} />
      <div className="mt-4 flex gap-3">
        <div className="flex-1"><label className="text-sm font-semibold" htmlFor="dp-percent">Down payment</label><div className="relative"><input id="dp-percent" name="dpPercent" defaultValue="25" type="number" min={0} max={100} step={1} required className={`${input} pr-8`} /><span className="absolute right-3 top-5 text-sm text-muted-foreground">%</span></div></div>
        <div className="flex-1"><label className="text-sm font-semibold" htmlFor="fee-percent">Service fee</label><div className="relative"><input id="fee-percent" name="feePercent" defaultValue="10" type="number" min={0} max={100} step={1} required className={`${input} pr-8`} /><span className="absolute right-3 top-5 text-sm text-muted-foreground">%</span></div></div>
      </div>
      <label className="mt-4 block text-sm font-semibold" htmlFor="fee-min">Minimum fee per item</label>
      <div className="relative"><span className="absolute left-3 top-5 text-sm text-muted-foreground">₱</span><input id="fee-min" name="feeMinPesos" defaultValue="150" type="number" min={0} max={100000} step={1} required className={`${input} pl-8`} /></div>
      {state?.error && <p role="alert" className="mt-4 text-sm font-semibold text-red-600">{state.error}</p>}
      <button disabled={pending} className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-charcoal text-sm font-bold text-white disabled:opacity-60">{pending ? "Saving…" : "Save batch"}</button>
    </form></div>}
  </>
}
