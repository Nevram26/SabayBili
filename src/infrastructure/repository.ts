import type { PasabuyRepository } from "@/application/ports"
import { DEMO_OWNER_ID } from "./demo/demo-data"
import { demoRepository } from "./demo/demo-repository"

export const repository: PasabuyRepository = demoRepository

// Replaced by the Supabase session in the auth slice.
export function currentOwnerId() {
  return DEMO_OWNER_ID
}
