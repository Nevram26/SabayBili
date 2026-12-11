import "dotenv/config"
import { defineConfig } from "prisma/config"

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // CLI (migrate/seed) uses the direct, non-pooled URL. Optional so `prisma generate` works without .env.
  datasource: { url: process.env.DIRECT_URL ?? "" },
})
