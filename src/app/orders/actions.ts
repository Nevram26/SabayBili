"use server"

import { refresh } from "next/cache"
import { editReceipt, handOver, markBought, markSoldOut, recordBalance, recordDp, recordRefund, setRate } from "@/application/commands"
import { currentUser, repository } from "@/infrastructure/repository"
import { receiptStorage } from "@/infrastructure/supabase/receipt-storage"

export async function recordDpAction(orderId: string, _prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await recordDp(repository, id, orderId, Object.fromEntries(formData))
  if (!result.ok) return { error: result.error }
  refresh()
  return {}
}

export async function markBoughtAction(orderId: string, _prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await markBought(repository, receiptStorage, id, orderId, Object.fromEntries(formData))
  if (!result.ok) return { error: result.error }
  refresh()
  return {}
}

export async function setRateAction(orderId: string, _prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await setRate(repository, id, orderId, Object.fromEntries(formData))
  if (!result.ok) return { error: result.error }
  refresh()
  return {}
}

export async function recordBalanceAction(orderId: string, _prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await recordBalance(repository, id, orderId, Object.fromEntries(formData))
  if (!result.ok) return { error: result.error }
  refresh()
  return {}
}

export async function recordRefundAction(orderId: string, _prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await recordRefund(repository, id, orderId, Object.fromEntries(formData))
  if (!result.ok) return { error: result.error }
  refresh()
  return {}
}

export async function markSoldOutAction(orderId: string, _prev: { error?: string } | undefined, _formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await markSoldOut(repository, id, orderId)
  if (!result.ok) return { error: result.error }
  refresh()
  return {}
}

export async function handOverAction(orderId: string, _prev: { error?: string } | undefined, _formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await handOver(repository, id, orderId)
  if (!result.ok) return { error: result.error }
  refresh()
  return {}
}

export async function editReceiptAction(orderId: string, _prev: { error?: string } | undefined, formData: FormData): Promise<{ error?: string }> {
  const { id } = await currentUser()
  const result = await editReceipt(repository, receiptStorage, id, orderId, Object.fromEntries(formData))
  if (!result.ok) return { error: result.error }
  refresh()
  return {}
}
