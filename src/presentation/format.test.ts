import { describe, expect, it } from "vitest"
import { destinationOf, minorDigits } from "@/domain/destination"
import { formatDateTime, formatMoney, formatRate, localInputValue } from "./format"

describe("Japan renders as before", () => {
  it("money, rate, labels and time", () => {
    expect(formatMoney(19800, "JPY")).toBe("¥19,800")
    expect(formatRate(385000, "JPY")).toBe("₱0.3850 / ¥")
    const jp = destinationOf("JP")
    expect(jp.label).toBe("Japan")
    expect(`${formatDateTime(new Date("2026-12-08T05:32:00Z"), jp.timeZone)} ${jp.zone}`).toBe("Dec 8, 2026, 14:32 JST")
    expect(localInputValue(new Date("2026-12-08T05:32:00Z"), jp.timeZone)).toBe("2026-12-08T14:32")
  })
})

describe("other destinations", () => {
  it("currency digits, symbols and fallback", () => {
    expect([minorDigits("JPY"), minorDigits("KRW"), minorDigits("USD")]).toEqual([0, 0, 2])
    expect(formatMoney(1999, "USD")).toBe("$19.99")
    expect(formatRate(56_500_000, "USD")).toBe("₱56.5000 / $")
    expect(destinationOf("nope").label).toBe("Japan")
  })
})
