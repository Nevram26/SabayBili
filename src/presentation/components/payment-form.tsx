"use client"

import { useActionState } from "react"
import type { CreateBatchAction as PaymentAction } from "./create-batch-button"
import { FormAlert, useFieldCheck } from "./form-feedback"

const input = "h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white outline-none placeholder:text-white/40 focus:ring-2 focus:ring-lime aria-[invalid=true]:border-red-500"

/** One amount + note form for DP, balance and refund; the server action decides what it records. */
export function PaymentForm({ action, label, buttonLabel, defaultAmount, id }: { action: PaymentAction; label: string; buttonLabel: string; defaultAmount: string; id: string }) {
  const [state, formAction, pending] = useActionState(action, undefined)
  const [fieldError, checkRef, alertId] = useFieldCheck()
  return <form ref={checkRef} action={formAction} className="flex flex-col gap-2">
    <label className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/75" htmlFor={id}>{label}</label>
    <input id={id} name="amount" required inputMode="decimal" defaultValue={defaultAmount} className={input} />
    <input name="note" maxLength={200} placeholder="e.g. GCash ref 1234" aria-label="Note" className={input} />
    <FormAlert id={alertId} message={fieldError ?? state?.error} inverse />
    <button disabled={pending} className="flex h-11 w-full items-center justify-center rounded-full bg-lime text-sm font-bold text-charcoal disabled:opacity-60">{pending ? "Saving…" : buttonLabel}</button>
  </form>
}
