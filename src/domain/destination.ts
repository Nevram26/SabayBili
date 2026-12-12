/** Where a batch buys from: its currency and the time zone receipts are printed in. `label` reads as "Japan receipt". */
export const DESTINATIONS = {
  JP: { label: "Japan", currency: "JPY", timeZone: "Asia/Tokyo", zone: "JST" },
  KR: { label: "South Korea", currency: "KRW", timeZone: "Asia/Seoul", zone: "KST" },
  CN: { label: "China", currency: "CNY", timeZone: "Asia/Shanghai", zone: "China time" },
  HK: { label: "Hong Kong", currency: "HKD", timeZone: "Asia/Hong_Kong", zone: "HKT" },
  TW: { label: "Taiwan", currency: "TWD", timeZone: "Asia/Taipei", zone: "Taiwan time" },
  SG: { label: "Singapore", currency: "SGD", timeZone: "Asia/Singapore", zone: "SGT" },
  TH: { label: "Thailand", currency: "THB", timeZone: "Asia/Bangkok", zone: "Thailand time" },
  "US-W": { label: "US (Pacific)", currency: "USD", timeZone: "America/Los_Angeles", zone: "Pacific time" },
  "US-E": { label: "US (Eastern)", currency: "USD", timeZone: "America/New_York", zone: "Eastern time" },
  AU: { label: "Australia (Sydney)", currency: "AUD", timeZone: "Australia/Sydney", zone: "Sydney time" },
  GB: { label: "United Kingdom", currency: "GBP", timeZone: "Europe/London", zone: "UK time" },
  AE: { label: "UAE", currency: "AED", timeZone: "Asia/Dubai", zone: "UAE time" },
} as const
export type DestinationCode = keyof typeof DESTINATIONS

/** Unknown codes (old rows, tampered input) fall back to Japan, the original destination. */
export const destinationOf = (code: string) => DESTINATIONS[Object.hasOwn(DESTINATIONS, code) ? (code as DestinationCode) : "JP"]

/** Decimal digits of the currency's minor unit: JPY 0, USD 2. */
export const minorDigits = (currency: string) => new Intl.NumberFormat("en-US", { style: "currency", currency }).resolvedOptions().maximumFractionDigits ?? 2
