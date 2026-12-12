import { randomUUID } from "node:crypto"

export interface ReceiptStorage {
  upload(path: string, file: File): Promise<void>
  /** Short-lived URL, or null when the file is missing. */
  signedUrl(path: string): Promise<string | null>
}

// Vercel Functions cap request bodies at 4.5 MB; 4 MB leaves room for the other form fields.
export const RECEIPT_MAX_BYTES = 4 * 1024 * 1024

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" } as const
export const RECEIPT_TYPES = Object.keys(EXT)

const NOT_A_PHOTO = "That file isn't a photo. Upload a JPG, PNG, WEBP or HEIC."
const HEIC_BRANDS = ["heic", "heix", "hevc", "heif", "mif1", "msf1"]

/** The file's first bytes must look like a JPEG, PNG, WebP or HEIC/HEIF image; the browser-sent type is not trusted. */
async function looksLikeImage(file: File): Promise<boolean> {
  const b = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  const text = (from: number, to: number) => String.fromCharCode(...b.slice(from, to))
  return (
    (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||
    (b[0] === 0x89 && text(1, 4) === "PNG") ||
    (text(0, 4) === "RIFF" && text(8, 12) === "WEBP") ||
    (text(4, 8) === "ftyp" && HEIC_BRANDS.includes(text(8, 12)))
  )
}

/** Server-side check of an uploaded file; returns an error message or null. */
export async function checkReceiptFile(file: File | null): Promise<string | null> {
  if (!file || file.size === 0) return "Choose a receipt photo."
  if (file.size > RECEIPT_MAX_BYTES) return "Receipt photo must be 4 MB or smaller."
  if (!RECEIPT_TYPES.includes(file.type)) return NOT_A_PHOTO
  if (!(await looksLikeImage(file))) return NOT_A_PHOTO
  return null
}

/** The wall-clock time in `timeZone` at instant `ms`, read back as if it were UTC. */
function wallClockAsUtc(ms: number, timeZone: string): number {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric" }).formatToParts(ms).map((x) => [x.type, Number(x.value)]))
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second)
}

/** Parses a datetime-local value ("2026-12-18T14:32" or with ":ss") as wall-clock time in `timeZone`, DST included. */
export function parseLocalTime(value: string, timeZone: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value)
  if (!m) return null
  const [y, mo, d, h, mi, s] = m.slice(1).map((x) => Number(x ?? 0))
  const utc = new Date(Date.UTC(y, mo - 1, d, h, mi, s))
  // Date.UTC rolls over invalid parts (month 13, Feb 30); reject if anything shifted.
  if (utc.getUTCMonth() !== mo - 1 || utc.getUTCDate() !== d || h > 23 || mi > 59 || s > 59) return null
  // Offset at the guess, then again at the result: a DST change between the two means the first offset was wrong.
  const offset = (ms: number) => wallClockAsUtc(ms, timeZone) - ms
  return new Date(utc.getTime() - offset(utc.getTime() - offset(utc.getTime())))
}

/** Unguessable storage path; call only after checkReceiptFile passed. */
export function receiptPath(ownerId: string, orderId: string, file: File): string {
  return `${ownerId}/${orderId}/${randomUUID()}.${EXT[file.type as keyof typeof EXT]}`
}
