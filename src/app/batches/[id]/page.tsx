import { notFound } from "next/navigation"
import { getBatchView } from "@/application/queries"
import { currentUser, repository } from "@/infrastructure/repository"
import { BatchDetails } from "@/presentation/screens/batch-details"
import { signOut } from "../../login/actions"
import { addOrderAction } from "../actions"

export default async function BatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await currentUser()
  const view = await getBatchView(repository, user.id, id)
  if (!view) notFound()
  return <BatchDetails view={view} account={{ email: user.email, signOut }} addOrder={addOrderAction.bind(null, id)} />
}
