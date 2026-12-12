import type { NextConfig } from "next"

const config: NextConfig = {
  // Receipt photos (up to 4 MB) arrive through Server Actions (default limit 1 MB); Vercel caps bodies at 4.5 MB.
  experimental: { serverActions: { bodySizeLimit: "4.5mb" } },
}

export default config
