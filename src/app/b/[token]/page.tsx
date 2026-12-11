import { notFound } from "next/navigation"
import { getBuyerView } from "@/application/queries"
import { repository } from "@/infrastructure/repository"
import { receiptStorage } from "@/infrastructure/supabase/receipt-storage"
import { BuyerPortal } from "@/presentation/screens/buyer-portal"

export default async function BuyerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const view = await getBuyerView(repository, token)
  if (!view) notFound()
  const receiptUrls = Object.fromEntries(
    await Promise.all(view.rows.map(async ({ order }) => [order.id, order.receiptPath ? await receiptStorage.signedUrl(order.receiptPath) : null] as const)),
  )
  return <BuyerPortal view={view} receiptUrls={receiptUrls} />
}
