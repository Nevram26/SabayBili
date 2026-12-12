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

/** Server-side check of an uploaded file; returns an error message or null. */
export function checkReceiptFile(file: File | null): string | null {
  if (!file || file.size === 0) return "Choose a receipt photo"
  if (file.size > RECEIPT_MAX_BYTES) return "Receipt photo must be 4 MB or smaller"
  if (!RECEIPT_TYPES.includes(file.type)) return "Receipt must be a JPEG, PNG, WebP or HEIC photo"
  return null
}

/** Parses a datetime-local value ("2026-12-18T14:32" or with ":ss") as Japan time (UTC+9, no DST). */
export function parseJapanTime(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(value)
  if (!m) return null
  const [y, mo, d, h, mi, s] = m.slice(1).map((x) => Number(x ?? 0))
  const utc = new Date(Date.UTC(y, mo - 1, d, h, mi, s))
  // Date.UTC rolls over invalid parts (month 13, Feb 30); reject if anything shifted.
  if (utc.getUTCMonth() !== mo - 1 || utc.getUTCDate() !== d || h > 23 || mi > 59 || s > 59) return null
  return new Date(utc.getTime() - 9 * 3600_000)
}

/** Unguessable storage path; call only after checkReceiptFile passed. */
export function receiptPath(ownerId: string, orderId: string, file: File): string {
  return `${ownerId}/${orderId}/${randomUUID()}.${EXT[file.type as keyof typeof EXT]}`
}
