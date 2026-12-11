import { getOverview } from "@/application/queries"
import { currentUser, repository } from "@/infrastructure/repository"
import { BatchDashboard } from "@/presentation/screens/batch-dashboard"
import { createBatchAction } from "./actions"
import { signOut } from "../login/actions"

export default async function BatchesPage() {
  const user = await currentUser()
  return <BatchDashboard view={await getOverview(repository, user.id)} account={{ email: user.email, signOut }} createBatch={createBatchAction} />
}
