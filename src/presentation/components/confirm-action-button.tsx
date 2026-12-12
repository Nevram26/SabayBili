"use client"

import { useActionState, useId, useState, type ReactNode } from "react"
import { PackageCheck, TriangleAlert } from "lucide-react"
import type { CreateBatchAction as Action } from "./create-batch-button"
import { Modal } from "./modal"
import { SectionLabel } from "./ui"
import { FormAlert } from "./form-feedback"

/**
 * For actions that can't be undone (sold out, hand over): the button opens an in-app dialog that says
 * what will happen to the money before anything is saved. `danger` marks the ones that lose the sale.
 */
export function ConfirmActionButton({ action, label, title, confirmLabel, danger = false, children }: {
  action: Action; label: string; title: string; confirmLabel: string; danger?: boolean; children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [state, formAction, pending] = useActionState(action, undefined)
  const id = useId()
  const Icon = danger ? TriangleAlert : PackageCheck
  return <>
    <button type="button" onClick={() => setOpen(true)} className="flex h-11 w-full items-center justify-center rounded-full border border-white/25 text-sm font-bold text-white hover:bg-white/10">{label}</button>
    {open && <Modal labelledBy={id} onClose={() => setOpen(false)}><form action={formAction} className="p-6">
      <div className="flex items-start gap-4">
        <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${danger ? "bg-destructive/10 text-destructive" : "bg-lime text-charcoal"}`}><Icon size={18} /></span>
        <div>
          <SectionLabel>{danger ? "Can't be undone" : "Please confirm"}</SectionLabel>
          <h2 id={id} className="mt-2 text-2xl font-black tracking-tight">{title}</h2>
          <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
        </div>
      </div>
      <FormAlert message={state?.error} className="mt-4" />
      <div className="mt-6 flex gap-3">
        <button type="button" data-autofocus onClick={() => setOpen(false)} className="h-11 flex-1 rounded-full border border-border text-sm font-bold hover:bg-muted">Cancel</button>
        <button disabled={pending} className={`h-11 flex-1 rounded-full text-sm font-bold text-white transition-opacity enabled:hover:opacity-85 disabled:opacity-60 ${danger ? "bg-destructive" : "bg-charcoal"}`}>{pending ? "Working…" : confirmLabel}</button>
      </div>
    </form></Modal>}
  </>
}
