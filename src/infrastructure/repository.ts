import { redirect } from "next/navigation"
import type { PasabuyRepository } from "@/application/ports"
import { prismaRepository } from "./prisma/prisma-repository"
import { createClient } from "./supabase/server"

export const repository: PasabuyRepository = prismaRepository

/** The verified signed-in user (getClaims checks the JWT signature); sends visitors to /login. */
export async function currentUser(): Promise<{ id: string; email: string }> {
  const { data } = await (await createClient()).auth.getClaims()
  if (!data?.claims?.sub) redirect("/login")
  return { id: data.claims.sub, email: data.claims.email ?? "" }
}
