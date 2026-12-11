import { notFound } from "next/navigation"
import { getOrderView } from "@/application/queries"
import { currentUser, repository } from "@/infrastructure/repository"
import { OrderDetails } from "@/presentation/screens/order-details"

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await getOrderView(repository, (await currentUser()).id, id)
  if (!view) notFound()
  return <OrderDetails view={view} />
}
