"use server"

import { refresh } from "next/cache"
import { recordDp } from "@/application/commands"
import { currentUser, repository } from "@/infrastructure/repository"

export async function recordDpAction(orderId: string, _prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await recordDp(repository, id, orderId, Object.fromEntries(formData))
  if (!result.ok) return { error: result.error }
  refresh()
  return {}
}
