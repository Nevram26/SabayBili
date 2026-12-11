import { describe, expect, it } from "vitest"
import { RECEIPT_MAX_BYTES, checkReceiptFile, receiptPath } from "./receipts"

const file = (type: string, size = 10) => new File([new Uint8Array(size)], "r", { type })

describe("checkReceiptFile", () => {
  it("accepts a small image", () => expect(checkReceiptFile(file("image/jpeg"))).toBeNull())
  it("rejects missing or empty files", () => {
    expect(checkReceiptFile(null)).not.toBeNull()
    expect(checkReceiptFile(file("image/png", 0))).not.toBeNull()
  })
  it("rejects files over 5 MB", () => {
    expect(checkReceiptFile(file("image/png", RECEIPT_MAX_BYTES))).toBeNull()
    expect(checkReceiptFile(file("image/png", RECEIPT_MAX_BYTES + 1))).not.toBeNull()
  })
  it("rejects non-image types", () => expect(checkReceiptFile(file("application/pdf"))).not.toBeNull())
})

describe("receiptPath", () => {
  it("is scoped to owner and order, with the right extension, and unique", () => {
    const a = receiptPath("own", "ord", file("image/webp"))
    expect(a).toMatch(/^own\/ord\/[0-9a-f-]{36}\.webp$/)
    expect(receiptPath("own", "ord", file("image/webp"))).not.toBe(a)
  })
})
