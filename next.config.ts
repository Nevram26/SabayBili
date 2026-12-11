import type { NextConfig } from "next"

const config: NextConfig = {
  // Receipt photos (up to 5 MB) arrive through Server Actions; the default body limit is 1 MB.
  experimental: { serverActions: { bodySizeLimit: "6mb" } },
}

export default config
