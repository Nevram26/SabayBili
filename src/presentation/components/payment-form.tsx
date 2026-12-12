"use client"

import type { CreateBatchAction as PaymentAction } from "./create-batch-button"
import { PAYMENT_METHODS } from "@/domain/order"
import { FormAlert, useFieldCheck, useKeepOnError } from "./form-feedback"

const input = "h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white outline-none placeholder:text-white/40 focus:ring-2 focus:ring-lime aria-[invalid=true]:border-red-500"

/** One amount + note form for DP, balance and refund; the server action decides what it records. */
export function PaymentForm({ action, label, buttonLabel, defaultAmount, id }: { action: PaymentAction; label: string; buttonLabel: string; defaultAmount: string; id: string }) {
  const [state, onSubmit, pending] = useKeepOnError(action)
  const [fieldError, checkRef, alertId] = useFieldCheck()
  return <form ref={checkRef} onSubmit={onSubmit} className="flex flex-col gap-2">
    <label className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/75" htmlFor={id}>{label}</label>
    <input id={id} name="amount" required inputMode="decimal" defaultValue={defaultAmount} className={input} />
    <label className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/75" htmlFor={`${id}-method`}>Paid via (optional)</label>
    <select id={`${id}-method`} name="method" defaultValue="" className={`${input} appearance-auto [&>optgroup]:bg-charcoal [&_option]:bg-charcoal`}>
      <option value="">Choose bank or e-wallet</option>
      {Object.entries(PAYMENT_METHODS).map(([group, names]) => <optgroup key={group} label={group}>{names.map((n) => <option key={n}>{n}</option>)}</optgroup>)}
    </select>
    <label className="mt-1 font-mono text-[10px] uppercase tracking-[0.16em] text-white/75" htmlFor={`${id}-note`}>Payment reference (optional)</label>
    <input id={`${id}-note`} name="note" maxLength={200} placeholder="e.g. 1009 482 715 360" className={input} />
    <FormAlert id={alertId} message={fieldError ?? state?.error} inverse />
    <button disabled={pending} className="flex h-11 w-full items-center justify-center rounded-full bg-lime text-sm font-bold text-charcoal transition enabled:hover:brightness-110 disabled:opacity-60">{pending ? "Saving…" : buttonLabel}</button>
  </form>
}
