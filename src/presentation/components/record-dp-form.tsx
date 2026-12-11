"use client"

import { useActionState } from "react"
import type { CreateBatchAction as RecordDpAction } from "./create-batch-button"

const input = "h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white outline-none placeholder:text-white/40 focus:ring-2 focus:ring-lime"

export function RecordDpForm({ action, defaultAmount }: { action: RecordDpAction; defaultAmount: string }) {
  const [state, formAction, pending] = useActionState(action, undefined)
  return <form action={formAction} className="flex flex-col gap-2">
    <label className="font-mono text-[10px] uppercase tracking-[0.16em] text-white/75" htmlFor="dp-amount">Down payment received (₱)</label>
    <input id="dp-amount" name="amount" required inputMode="decimal" defaultValue={defaultAmount} className={input} />
    <input name="note" maxLength={200} placeholder="e.g. GCash ref 1234" aria-label="Note" className={input} />
    {state?.error && <p role="alert" className="text-sm font-semibold text-red-300">{state.error}</p>}
    <button disabled={pending} className="flex h-11 w-full items-center justify-center rounded-full bg-lime text-sm font-bold text-charcoal disabled:opacity-60">{pending ? "Saving…" : "Record DP"}</button>
  </form>
}
