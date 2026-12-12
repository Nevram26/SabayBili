import { describe, expect, it } from "vitest"
import { redactBuyerToken } from "./analytics"

describe("redactBuyerToken", () => {
  it("hides the token and keeps the rest", () => {
    expect(redactBuyerToken("https://x.app/b/abc_-123?x=1")).toBe("https://x.app/b/[token]?x=1")
    expect(redactBuyerToken("https://x.app/b/abc_-123#top")).toBe("https://x.app/b/[token]#top")
    expect(redactBuyerToken("/b/abc")).toBe("/b/[token]")
  })

  it("leaves other URLs alone", () => {
    for (const u of ["https://x.app/", "https://x.app/batches/b1", "https://x.app/orders/b/1", "https://x.app/b"]) expect(redactBuyerToken(u)).toBe(u)
  })
})
