import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "@/generated/prisma/client"

const g = globalThis as unknown as { prisma?: PrismaClient }

/** Lazy singleton: nothing is constructed until first use, so importing without DATABASE_URL is safe. */
export function db(): PrismaClient {
  return (g.prisma ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) }))
}
