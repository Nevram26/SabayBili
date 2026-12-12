import { describe, expect, it } from "vitest"
import { RECEIPT_MAX_BYTES, checkReceiptFile, parseLocalTime, receiptPath } from "./receipts"

describe("parseLocalTime", () => {
  it("reads datetime-local as Japan time", () => {
    expect(parseLocalTime("2026-12-18T14:32", "Asia/Tokyo")?.toISOString()).toBe("2026-12-18T05:32:00.000Z")
    expect(parseLocalTime("2026-01-01T03:00:30", "Asia/Tokyo")?.toISOString()).toBe("2025-12-31T18:00:30.000Z")
  })
  it("rejects garbage and impossible dates", async () => {
    for (const v of ["", "nope", "2026-13-01T10:00", "2026-02-30T10:00", "2026-12-18T24:00", "2026-12-18"]) expect(parseLocalTime(v, "Asia/Tokyo")).toBeNull()
  })
})

const file = (type: string, size = 10, head: number[] = [0xff, 0xd8, 0xff]) => new File([Uint8Array.from({ length: size }, (_, i) => head[i] ?? 0)], "r", { type })

describe("checkReceiptFile", () => {
  it("accepts a small image", async () => expect(await checkReceiptFile(file("image/jpeg"))).toBeNull())
  it("rejects missing or empty files", async () => {
    expect(await checkReceiptFile(null)).not.toBeNull()
    expect(await checkReceiptFile(file("image/png", 0))).not.toBeNull()
  })
  it("rejects files over 4 MB", async () => {
    expect(await checkReceiptFile(file("image/png", RECEIPT_MAX_BYTES))).toBeNull()
    expect(await checkReceiptFile(file("image/png", RECEIPT_MAX_BYTES + 1))).not.toBeNull()
  })
  it("rejects non-image types", async () => expect(await checkReceiptFile(file("application/pdf"))).not.toBeNull())
  it("rejects a non-image whose type says image, and accepts each real format", async () => {
    expect(await checkReceiptFile(file("image/jpeg", 20, [0x4d, 0x5a]))).toMatch(/isn't a photo/)
    const bytes = (s: string) => [...s].map((c) => c.charCodeAt(0))
    expect(await checkReceiptFile(file("image/png", 20, [0x89, ...bytes("PNG")]))).toBeNull()
    expect(await checkReceiptFile(file("image/webp", 20, [...bytes("RIFF"), 0, 0, 0, 0, ...bytes("WEBP")]))).toBeNull()
    expect(await checkReceiptFile(file("image/heic", 20, [0, 0, 0, 0x18, ...bytes("ftypheic")]))).toBeNull()
  })
})

describe("receiptPath", () => {
  it("is scoped to owner and order, with the right extension, and unique", () => {
    const a = receiptPath("own", "ord", file("image/webp"))
    expect(a).toMatch(/^own\/ord\/[0-9a-f-]{36}\.webp$/)
    expect(receiptPath("own", "ord", file("image/webp"))).not.toBe(a)
  })
})

describe("parseLocalTime in other zones", () => {
  it("New York: UTC-5 in January, UTC-4 in July", () => {
    expect(parseLocalTime("2026-01-15T10:00", "America/New_York")?.toISOString()).toBe("2026-01-15T15:00:00.000Z")
    expect(parseLocalTime("2026-07-15T10:00", "America/New_York")?.toISOString()).toBe("2026-07-15T14:00:00.000Z")
  })
  it("uses the new offset on the day clocks change", () => {
    expect(parseLocalTime("2026-03-08T12:00", "America/New_York")?.toISOString()).toBe("2026-03-08T16:00:00.000Z")
  })
})
