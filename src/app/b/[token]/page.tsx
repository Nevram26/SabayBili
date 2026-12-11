import { notFound } from "next/navigation"
import { getBuyerView } from "@/application/queries"
import { repository } from "@/infrastructure/repository"
import { BuyerPortal } from "@/presentation/screens/buyer-portal"

export default async function BuyerPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const view = await getBuyerView(repository, token)
  if (!view) notFound()
  return <BuyerPortal view={view} />
}
