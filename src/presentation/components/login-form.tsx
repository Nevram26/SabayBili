"use client"

import { useActionState } from "react"
import { FormAlert, useFieldCheck } from "./form-feedback"

type Action = (prev: { error?: string } | undefined, formData: FormData) => Promise<{ error?: string }>

export function LoginForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, undefined)
  const [fieldError, checkRef, alertId] = useFieldCheck()
  const input = "mt-2 h-12 w-full rounded-xl border border-border bg-card px-4 text-sm aria-[invalid=true]:border-red-500"
  return <form ref={checkRef} action={formAction} className="mt-7">
    <label className="block text-sm font-semibold" htmlFor="login-email">Email address</label>
    <input id="login-email" name="email" type="email" required autoComplete="email" placeholder="you@example.com" className={input} />
    <label className="mt-4 block text-sm font-semibold" htmlFor="login-password">Password</label>
    <input id="login-password" name="password" type="password" required minLength={6} autoComplete="current-password" placeholder="••••••••••" className={input} />
    <FormAlert id={alertId} message={fieldError ?? state?.error} className="mt-4" />
    <button name="intent" value="signin" disabled={pending} className="mt-6 h-12 w-full rounded-full bg-charcoal text-sm font-bold text-white transition-colors enabled:hover:bg-charcoal/85 disabled:opacity-60">{pending ? "Please wait…" : "Sign in"}</button>
    <button name="intent" value="signup" disabled={pending} formNoValidate className="mt-3 h-12 w-full rounded-full border border-border text-sm font-bold transition-colors enabled:hover:bg-muted disabled:opacity-60">Create account</button>
  </form>
}
