"use client"

import { useCallback, useState } from "react"
import { CircleAlert } from "lucide-react"

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

/** App copy for a failed browser constraint check, named after the field's label. */
function messageFor(field: Field) {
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
 */
export function useFieldCheck() {
  const [error, setError] = useState<string | null>(null)
  const ref = useCallback((form: HTMLFormElement | null) => {
    if (!form) return
    const onInvalid = (e: Event) => {
      e.preventDefault() // no browser bubble
      const field = e.target as Field
      if (form.querySelector("input:invalid, select:invalid, textarea:invalid") !== field) return // report the first one only
      setError(messageFor(field))
      field.focus()
    }
    const clear = () => setError(null)
    form.addEventListener("invalid", onInvalid, true) // `invalid` doesn't bubble, so listen in the capture phase
    form.addEventListener("input", clear)
    form.addEventListener("submit", clear)
    return () => {
      form.removeEventListener("invalid", onInvalid, true)
      form.removeEventListener("input", clear)
      form.removeEventListener("submit", clear)
    }
  }, [])
  return [error, ref] as const
}

/** The one error style: client checks and server replies look the same. `inverse` is for the dark settlement card. */
export function FormAlert({ message, inverse = false, className = "" }: { message?: string | null; inverse?: boolean; className?: string }) {
  if (!message) return null
  return <p role="alert" className={`flex items-start gap-2 text-sm font-semibold ${inverse ? "text-red-300" : "text-destructive"} ${className}`}><CircleAlert size={16} aria-hidden className="mt-0.5 shrink-0" />{message}</p>
}
