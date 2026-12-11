"use client"

import { useActionState } from "react"
import type { CreateBatchAction as Action } from "./create-batch-button"

/** A button-only form that asks before submitting (sold out and hand over can't be undone). */
export function ConfirmActionButton({ action, label, confirm }: { action: Action; label: string; confirm: string }) {
  const [state, formAction, pending] = useActionState(action, undefined)
  return <form action={formAction} onSubmit={(e) => { if (!window.confirm(confirm)) e.preventDefault() }} className="flex flex-col gap-2">
    {state?.error && <p role="alert" className="text-sm font-semibold text-red-300">{state.error}</p>}
    <button disabled={pending} className="flex h-11 w-full items-center justify-center rounded-full border border-white/25 text-sm font-bold text-white hover:bg-white/10 disabled:opacity-60">{pending ? "Saving…" : label}</button>
  </form>
}
