"use client"

import { startTransition, useActionState, useCallback, useEffect, useId, useRef, useState, type FormEvent } from "react"
import { CircleAlert } from "lucide-react"

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

// Same limit as RECEIPT_MAX_BYTES in application/receipts (that module imports node:crypto, so a client component can't).
// Vercel answers bodies over 4.5 MB with a bare 413 before the server check runs, so the file is checked here first.
const RECEIPT_MAX_BYTES = 4 * 1024 * 1024

/** App copy for a failed browser constraint check, named after the field's label. */
function messageFor(field: Field) {
  if (field.validity.customError) return field.validationMessage
  if (field.name === "amount") return "Enter the amount." // the label there is long ("Down payment received (₱)")
  const name = (field.labels?.[0]?.textContent ?? field.getAttribute("aria-label") ?? "this field").replace(/\(.*?\)/g, "").trim().toLowerCase()
  const v = field.validity
  if (v.valueMissing) return field.type === "file" ? `Choose a ${name}.` : `Enter the ${name}.`
  if (v.typeMismatch) return `Enter a valid ${name}.`
  if (v.tooShort && "minLength" in field) return `The ${name} needs at least ${field.minLength} characters.`
  if ((v.rangeUnderflow || v.rangeOverflow) && "min" in field) return `The ${name} must be between ${field.min} and ${field.max}.`
  if (v.stepMismatch || v.badInput) return `Enter the ${name} as a whole number.`
  return field.validationMessage
}

/**
 * Keeps the browser's required/type/range checks but shows their result in the app instead of the
 * browser's bubble. Nothing is submitted, so typed values stay. Put the returned ref on the <form>.
 * The reported field gets aria-invalid, and aria-describedby when the alert is rendered with the returned `alertId`.
 * A chosen file over the receipt limit is reported the same way, so it is never sent.
 */
export function useFieldCheck() {
  const [error, setError] = useState<string | null>(null)
  const alertId = useId()
  const flagged = useRef<Field | null>(null)
  useEffect(() => {
    const alert = error ? document.getElementById(alertId) : null
    if (alert && flagged.current) flagged.current.setAttribute("aria-describedby", alertId)
    alert?.scrollIntoView({ block: "nearest" }) // in a scrolling dialog the message sits below the fold of a short phone
  }, [error, alertId])
  const ref = useCallback((form: HTMLFormElement | null) => {
    if (!form) return
    const unflag = () => {
      flagged.current?.removeAttribute("aria-invalid")
      flagged.current?.removeAttribute("aria-describedby")
      flagged.current = null
      setError(null)
    }
    const report = (field: Field) => {
      unflag()
      flagged.current = field
      field.setAttribute("aria-invalid", "true")
      setError(messageFor(field))
    }
    const onInvalid = (e: Event) => {
      e.preventDefault() // no browser bubble
      const field = e.target as Field
      if (form.querySelector("input:invalid, select:invalid, textarea:invalid") !== field) return // report the first one only
      report(field)
      field.focus()
    }
    const onInput = (e: Event) => {
      const field = e.target as Field
      if (field instanceof HTMLInputElement && field.type === "file") {
        field.setCustomValidity(field.files?.[0] && field.files[0].size > RECEIPT_MAX_BYTES ? "Receipt photo must be 4 MB or smaller." : "")
        if (!field.validity.valid) return report(field)
      }
      unflag()
    }
    form.addEventListener("invalid", onInvalid, true) // `invalid` doesn't bubble, so listen in the capture phase
    form.addEventListener("input", onInput)
    form.addEventListener("submit", unflag)
    return () => {
      form.removeEventListener("invalid", onInvalid, true)
      form.removeEventListener("input", onInput)
      form.removeEventListener("submit", unflag)
    }
  }, [])
  return [error, ref, alertId] as const
}

/**
 * useActionState for a form whose values must survive a server error. React 19 resets uncontrolled fields after
 * every `<form action>`, error or not; submitting through onSubmit + startTransition skips that reset
 * (react.dev/reference/react-dom/components/form), so a success resets by hand. Put `onSubmit` on the <form>, not `action`.
 */
export function useKeepOnError(action: (prev: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string }>) {
  const [state, formAction, pending] = useActionState(action, undefined)
  const form = useRef<HTMLFormElement | null>(null)
  useEffect(() => {
    if (state && !state.error) form.current?.reset()
  }, [state])
  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    form.current = e.currentTarget
    const data = new FormData(e.currentTarget)
    startTransition(() => formAction(data))
  }
  return [state, onSubmit, pending] as const
}

/** The one error style: client checks and server replies look the same. `inverse` is for the dark settlement card. */
export function FormAlert({ message, inverse = false, className = "", id }: { message?: string | null; inverse?: boolean; className?: string; id?: string }) {
  if (!message) return null
  return <p id={id} role="alert" className={`flex items-start gap-2 text-sm font-semibold ${inverse ? "text-red-300" : "text-destructive"} ${className}`}><CircleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />{message}</p>
}
