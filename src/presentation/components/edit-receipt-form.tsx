"use client"

import type { RateSource } from "@/domain/order"
import type { CreateBatchAction as EditReceiptAction } from "./create-batch-button"
import { destinationOf, minorDigits } from "@/domain/destination"
import { currencySymbol, localInputValue } from "../format"
import { FormAlert, useFieldCheck, useKeepOnError } from "./form-feedback"

const input = "h-10 w-full rounded-xl border border-white/15 bg-white/10 px-3 text-sm text-white outline-none placeholder:text-white/40 focus:ring-2 focus:ring-lime aria-[invalid=true]:border-red-500"
const label = "font-mono text-[10px] uppercase tracking-[0.16em] text-white/75"

/** Integer math only: micros as a rate with at least 4 decimals. */
const rateText = (micros: number) => `${Math.floor(micros / 1e6)}.${String(micros % 1e6).padStart(6, "0")}`.replace(/(\.\d{4}\d*?)0+$/, "$1")

/** `rate` is set only when the order is priced; the server recomputes price and fee from it. */
export function EditReceiptForm({ action, destination, amount, receiptAt, rate }: { action: EditReceiptAction; destination: string; amount: number; receiptAt: Date | null; rate: { micros: number; source: RateSource } | null }) {
  const dest = destinationOf(destination)
  const digits = minorDigits(dest.currency)
  const [state, onSubmit, pending] = useKeepOnError(action)
  const [fieldError, checkRef, alertId] = useFieldCheck()
  return <details className="rounded-2xl border border-white/15 p-3">
    <summary className="cursor-pointer text-sm font-bold text-white">Edit receipt or rate</summary>
    <form ref={checkRef} onSubmit={onSubmit} className="mt-3 flex flex-col gap-2">
      <label className={label} htmlFor="edit-yen">Receipt total</label>
      <div className="relative"><span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-white/60">{currencySymbol(dest.currency)}</span><input id="edit-yen" name="yen" required inputMode={digits ? "decimal" : "numeric"} defaultValue={(amount / 10 ** digits).toFixed(digits)} className={`${input} ${currencySymbol(dest.currency).length > 1 ? "pl-12" : "pl-7"}`} /></div>
      <label className={label} htmlFor="edit-at">Receipt time ({dest.label})</label>
      <input id="edit-at" name="receiptAt" type="datetime-local" required defaultValue={receiptAt ? localInputValue(receiptAt, dest.timeZone) : ""} className={input} />
      <label className={label} htmlFor="edit-photo">New receipt photo (optional)</label>
      <input id="edit-photo" name="receipt" type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" className={`${input} h-auto py-2 file:mr-3 file:rounded-full file:border-0 file:bg-lime file:px-3 file:py-1 file:text-xs file:font-bold file:text-charcoal`} />
      {rate && <>
        <label className={label} htmlFor="edit-rate">Exchange rate</label>
        <input id="edit-rate" name="rate" required inputMode="decimal" defaultValue={rateText(rate.micros)} className={input} />
        <fieldset className="flex flex-col gap-1 text-sm text-white/90">
          <label className="flex items-center gap-2"><input type="radio" name="source" value="google" defaultChecked={rate.source === "google"} />Google rate at receipt time</label>
          <label className="flex items-center gap-2"><input type="radio" name="source" value="card" defaultChecked={rate.source === "card"} />Card charge rate</label>
        </fieldset>
      </>}
      <FormAlert id={alertId} message={fieldError ?? state?.error} inverse />
      <button disabled={pending} className="flex h-11 w-full items-center justify-center rounded-full bg-lime text-sm font-bold text-charcoal transition enabled:hover:brightness-110 disabled:opacity-60">{pending ? "Saving…" : "Save changes"}</button>
    </form>
  </details>
}
