import type { PasabuyRepository } from "@/application/ports"
import { DEMO_OWNER_ID } from "./demo/demo-data"
import { demoRepository } from "./demo/demo-repository"
import { prismaRepository } from "./prisma/prisma-repository"

// Demo fallback keeps the app runnable without a database.
export const repository: PasabuyRepository = process.env.DATABASE_URL ? prismaRepository : demoRepository

// Replaced by the Supabase session in the auth slice.
export function currentOwnerId() {
  return DEMO_OWNER_ID
}
