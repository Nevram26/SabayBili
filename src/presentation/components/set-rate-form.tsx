"use client"

import { useState } from "react"
import { destinationOf, minorDigits } from "@/domain/destination"
import { finalCentavos, parseRate, pasabuyFee } from "@/domain/money"
import { currencySymbol, formatPeso } from "../format"
import type { CreateBatchAction as SetRateAction } from "./create-batch-button"
import { FormAlert, useFieldCheck, useKeepOnError } from "./form-feedback"

const input = "h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white outline-none placeholder:text-white/40 focus:ring-2 focus:ring-lime aria-[invalid=true]:border-red-500"
const label = "font-mono text-[10px] uppercase tracking-[0.16em] text-white/75"

/** Preview only; the server recomputes and its value is the one saved. */
function preview(rate: string, amount: number, digits: number, feePercent: number, feeMinCentavos: number) {
  try {
    const final = finalCentavos(amount, parseRate(rate), digits)
    const fee = pasabuyFee(final, feePercent, feeMinCentavos)
    return `Item ${formatPeso(final)} + fee ${formatPeso(fee)} = ${formatPeso(final + fee)}`
  } catch {
    return null
  }
}

export function SetRateForm({ action, destination, amount, feePercent, feeMinCentavos }: { action: SetRateAction; destination: string; amount: number; feePercent: number; feeMinCentavos: number }) {
  const [state, onSubmit, pending] = useKeepOnError(action)
  const [fieldError, checkRef, alertId] = useFieldCheck()
  const [rate, setRate] = useState("")
  const { currency } = destinationOf(destination)
  const total = preview(rate, amount, minorDigits(currency), feePercent, feeMinCentavos)
  return <form ref={checkRef} onSubmit={onSubmit} className="flex flex-col gap-2">
    <label className={label} htmlFor="rate">Exchange rate</label>
    <div className="relative"><input id="rate" name="rate" required inputMode="decimal" placeholder="0.3850" value={rate} onChange={(e) => setRate(e.target.value)} className={`${input} pr-20`} /><span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-white/60">₱ per {currencySymbol(currency)}</span></div>
    <fieldset className="flex flex-col gap-1 text-sm text-white/90">
      <label className="flex items-center gap-2"><input type="radio" name="source" value="google" defaultChecked />Google rate at receipt time</label>
      <label className="flex items-center gap-2"><input type="radio" name="source" value="card" />Card charge rate</label>
    </fieldset>
    {total && <p className="font-mono text-xs text-lime">{total}</p>}
    <FormAlert id={alertId} message={fieldError ?? state?.error} inverse />
    <button disabled={pending} className="flex h-11 w-full items-center justify-center rounded-full bg-lime text-sm font-bold text-charcoal transition enabled:hover:brightness-110 disabled:opacity-60">{pending ? "Saving…" : "Set price"}</button>
  </form>
}
