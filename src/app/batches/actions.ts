"use server"

import { redirect } from "next/navigation"
import { createBatch } from "@/application/commands"
import { currentUser, repository } from "@/infrastructure/repository"

export async function createBatchAction(_prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await createBatch(repository, id, Object.fromEntries(formData))
  if (!result.ok) return { error: result.error }
  redirect(`/batches/${result.batch.id}`)
}
