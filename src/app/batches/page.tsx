import { getOverview } from "@/application/queries"
import { currentUser, repository } from "@/infrastructure/repository"
import { BatchDashboard } from "@/presentation/screens/batch-dashboard"

export default async function BatchesPage() {
  return <BatchDashboard view={await getOverview(repository, (await currentUser()).id)} />
}
