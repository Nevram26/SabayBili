import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { getBuyerView } from "@/application/queries"
import { repository } from "@/infrastructure/repository"
import { receiptStorage } from "@/infrastructure/supabase/receipt-storage"
import { BuyerPortal } from "@/presentation/screens/buyer-portal"

// The token in the URL is the only credential: keep the page out of search, and no-referrer stops the
// receipt-image request to Supabase (and any outbound link) from carrying the full URL.
export const metadata: Metadata = { title: "Your pasabuy · SabayBili", robots: { index: false, follow: false }, referrer: "no-referrer" }

export default async function BuyerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const view = await getBuyerView(repository, token)
  if (!view) notFound()
  const receiptUrls = Object.fromEntries(
    await Promise.all(view.rows.map(async ({ order }) => [order.id, order.receiptPath ? await receiptStorage.signedUrl(order.receiptPath) : null] as const)),
  )
  return <BuyerPortal view={view} receiptUrls={receiptUrls} />
}
