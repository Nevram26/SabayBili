import { notFound } from "next/navigation"
import { getBatchView } from "@/application/queries"
import { currentUser, repository } from "@/infrastructure/repository"
import { BatchDetails } from "@/presentation/screens/batch-details"

export default async function BatchDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const view = await getBatchView(repository, (await currentUser()).id, id)
  if (!view) notFound()
  return <BatchDetails view={view} />
}
