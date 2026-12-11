import { describe, expect, it } from "vitest"
import { RECEIPT_MAX_BYTES, checkReceiptFile, parseJapanTime, receiptPath } from "./receipts"

describe("parseJapanTime", () => {
  it("reads datetime-local as Japan time", () => {
    expect(parseJapanTime("2026-12-18T14:32")?.toISOString()).toBe("2026-12-18T05:32:00.000Z")
    expect(parseJapanTime("2026-01-01T03:00:30")?.toISOString()).toBe("2025-12-31T18:00:30.000Z")
  })
  it("rejects garbage and impossible dates", () => {
    for (const v of ["", "nope", "2026-13-01T10:00", "2026-02-30T10:00", "2026-12-18T24:00", "2026-12-18"]) expect(parseJapanTime(v)).toBeNull()
  })
})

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
