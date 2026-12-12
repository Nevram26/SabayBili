"use client"

import { useState } from "react"
import { Plus } from "lucide-react"
import { DESTINATIONS } from "@/domain/destination"
import { Modal, ModalHeader } from "./modal"
import { currencySymbol } from "../format"
import { FormAlert, useFieldCheck, useKeepOnError } from "./form-feedback"

export type CreateBatchAction = (prev: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string }>

const input = "mt-2 h-12 w-full rounded-xl border border-border bg-card px-3 text-sm outline-none focus:ring-2 focus:ring-ring aria-[invalid=true]:border-red-500"

export function CreateBatchButton({ action }: { action: CreateBatchAction }) {
  const [open, setOpen] = useState(false)
  const [state, onSubmit, pending] = useKeepOnError(action)
  const [fieldError, checkRef, alertId] = useFieldCheck()
  return <>
    <button onClick={() => setOpen(true)} className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full bg-lime px-4 text-sm font-bold text-charcoal transition-transform hover:scale-[1.02] active:scale-[.98]"><Plus size={16} />Create batch</button>
    {open && <Modal labelledBy="new-batch-title" onClose={() => setOpen(false)}><form ref={checkRef} onSubmit={onSubmit} className="p-6 sm:p-8">
      <ModalHeader id="new-batch-title" eyebrow="New batch" title="Start a batch" onClose={() => setOpen(false)} />
      <label className="mt-6 block text-sm font-semibold" htmlFor="batch-name">Batch name</label>
      <input id="batch-name" name="name" required maxLength={80} data-autofocus placeholder="e.g. Tokyo, Dec" className={input} />
      <label className="mt-4 block text-sm font-semibold" htmlFor="batch-destination">Destination</label>
      <select id="batch-destination" name="destination" defaultValue="JP" className={input}>{Object.entries(DESTINATIONS).map(([code, d]) => <option key={code} value={code}>{d.label} ({currencySymbol(d.currency)} {d.currency})</option>)}</select>
      <div className="mt-4 grid grid-cols-2 gap-4">
        <div><label className="text-sm font-semibold" htmlFor="dp-percent">Down payment</label><div className="relative"><input id="dp-percent" name="dpPercent" defaultValue="25" type="number" min={0} max={100} step={1} required className={`${input} pr-8`} /><span className="absolute right-3 top-[calc(50%+4px)] -translate-y-1/2 text-sm text-muted-foreground">%</span></div><p className="mt-1.5 text-xs text-muted-foreground">% of the estimate, paid up front</p></div>
        <div><label className="text-sm font-semibold" htmlFor="fee-percent">Pasabuy fee</label><div className="relative"><input id="fee-percent" name="feePercent" defaultValue="10" type="number" min={0} max={100} step={1} required className={`${input} pr-8`} /><span className="absolute right-3 top-[calc(50%+4px)] -translate-y-1/2 text-sm text-muted-foreground">%</span></div></div>
      </div>
      <label className="mt-4 block text-sm font-semibold" htmlFor="fee-min">Minimum fee per item</label>
      <div className="relative"><span className="absolute left-3 top-[calc(50%+4px)] -translate-y-1/2 text-sm text-muted-foreground">₱</span><input id="fee-min" name="feeMinPesos" defaultValue="150" type="number" min={0} max={100000} step={1} required className={`${input} pl-8`} /></div>
      <FormAlert id={alertId} message={fieldError ?? state?.error} className="mt-4" />
      <button disabled={pending} className="mt-5 flex h-11 w-full items-center justify-center rounded-full bg-charcoal text-sm font-bold text-white transition-colors enabled:hover:bg-charcoal/85 disabled:opacity-60">{pending ? "Saving…" : "Save batch"}</button>
    </form></Modal>}
  </>
}
