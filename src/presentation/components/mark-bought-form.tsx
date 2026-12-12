"use client"

import { useEffect, useState } from "react"
import type { CreateBatchAction as MarkBoughtAction } from "./create-batch-button"
import { destinationOf, minorDigits } from "@/domain/destination"
import { currencySymbol, localInputValue } from "../format"
import { FormAlert, useFieldCheck, useKeepOnError } from "./form-feedback"

const input = "h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white outline-none placeholder:text-white/40 focus:ring-2 focus:ring-lime aria-[invalid=true]:border-red-500"
const label = "font-mono text-[10px] uppercase tracking-[0.16em] text-white/75"

export function MarkBoughtForm({ action, destination, atRisk }: { action: MarkBoughtAction; destination: string; atRisk: boolean }) {
  const [state, onSubmit, pending] = useKeepOnError(action)
  const [fieldError, checkRef, alertId] = useFieldCheck()
  const dest = destinationOf(destination)
  const [at, setAt] = useState("") // set after mount so server and client markup match
  useEffect(() => setAt(localInputValue(new Date(), dest.timeZone)), [dest.timeZone])
  return <form ref={checkRef} onSubmit={onSubmit} className="flex flex-col gap-2 border-t border-white/15 pt-4">
    <p className="text-sm font-bold text-white">Bought it? Log the receipt</p>
    {atRisk && <p className="text-xs font-semibold text-amber-300">No DP yet — this purchase is at risk.</p>}
    <label className={label} htmlFor="receipt-yen">Receipt total</label>
    <div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-white/60">{currencySymbol(dest.currency)}</span><input id="receipt-yen" name="yen" required inputMode={minorDigits(dest.currency) ? "decimal" : "numeric"} placeholder={minorDigits(dest.currency) ? "19.99" : "19,800"} className={`${input} ${currencySymbol(dest.currency).length > 1 ? "pl-12" : "pl-7"}`} /></div>
    <label className={label} htmlFor="receipt-at">Receipt time ({dest.label})</label>
    <input id="receipt-at" name="receiptAt" type="datetime-local" required value={at} onChange={(e) => setAt(e.target.value)} className={input} />
    <label className={label} htmlFor="receipt-photo">Receipt photo</label>
    <input id="receipt-photo" name="receipt" type="file" required accept="image/jpeg,image/png,image/webp,image/heic,image/heif" capture="environment" className={`${input} h-auto py-2 file:mr-3 file:rounded-full file:border-0 file:bg-lime file:px-3 file:py-1 file:text-xs file:font-bold file:text-charcoal`} />
    <FormAlert id={alertId} message={fieldError ?? state?.error} inverse />
    <button disabled={pending} className="flex h-11 w-full items-center justify-center rounded-full bg-lime text-sm font-bold text-charcoal transition enabled:hover:brightness-110 disabled:opacity-60">{pending ? "Uploading…" : "Mark bought"}</button>
  </form>
}
