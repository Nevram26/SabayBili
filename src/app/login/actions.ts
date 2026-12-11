"use server"

import { redirect } from "next/navigation"
import { z } from "zod"
import { createClient } from "@/infrastructure/supabase/server"

const credentials = z.object({ email: z.email("Enter a valid email address."), password: z.string().min(6, "Password must be at least 6 characters.") })

export async function authenticate(_prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const parsed = credentials.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0]?.message }
  const supabase = await createClient()
  if (formData.get("intent") === "signup") {
    const { data, error } = await supabase.auth.signUp(parsed.data)
    if (error) return { error: error.message }
    if (!data.session) return { error: "Check your email to confirm your account." }
  } else {
    const { error } = await supabase.auth.signInWithPassword(parsed.data)
    if (error) return { error: "Incorrect email or password." }
  }
  redirect("/batches")
}

export async function signOut() {
  await (await createClient()).auth.signOut()
  redirect("/login")
}
