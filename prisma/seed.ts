import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { PrismaClient } from "../src/generated/prisma/client"
import { DEMO_OWNER_ID, demoBatches, demoBuyers, demoOrders } from "../src/infrastructure/demo/demo-data"

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DIRECT_URL ?? process.env.DATABASE_URL }) })

async function main() {
  const ownerId = process.env.SEED_OWNER_ID ?? DEMO_OWNER_ID
  console.log(`Seeding demo batches for owner ${ownerId}`)
  // Idempotent: drop the demo batches (cascade removes buyers/orders/payments/events), then recreate.
  const orders = demoOrders.map(({ payments, events, ...o }) => o)
  const payments = demoOrders.flatMap((o) => o.payments)
  const events = demoOrders.flatMap((o) => o.events)

  await prisma.$transaction([
    prisma.batch.deleteMany({ where: { id: { in: demoBatches.map((b) => b.id) } } }),
    prisma.batch.createMany({ data: demoBatches.map((b) => ({ ...b, ownerId })) }),
    prisma.buyer.createMany({ data: demoBuyers }),
    prisma.order.createMany({ data: orders }),
    prisma.payment.createMany({ data: payments }),
    prisma.orderEvent.createMany({ data: events }),
  ])
  console.log(`Seeded ${demoBatches.length} batches, ${demoBuyers.length} buyers, ${orders.length} orders, ${payments.length} payments, ${events.length} events`)
}

main().finally(() => prisma.$disconnect())
