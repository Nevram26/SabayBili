import { notFound } from "next/navigation"
import { getOrderView } from "@/application/queries"
import { currentUser, repository } from "@/infrastructure/repository"
import { OrderDetails } from "@/presentation/screens/order-details"
import { signOut } from "../../login/actions"
import { recordDpAction } from "../actions"

export default async function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await currentUser()
  const view = await getOrderView(repository, user.id, id)
  if (!view) notFound()
  return <OrderDetails view={view} account={{ email: user.email, signOut }} recordDp={recordDpAction.bind(null, id)} />
}
