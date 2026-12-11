import { randomUUID } from "node:crypto"

export interface ReceiptStorage {
  upload(path: string, file: File): Promise<void>
  /** Short-lived URL, or null when the file is missing. */
  signedUrl(path: string): Promise<string | null>
}

export const RECEIPT_MAX_BYTES = 5 * 1024 * 1024

const EXT = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/heic": "heic", "image/heif": "heif" } as const
export const RECEIPT_TYPES = Object.keys(EXT)

/** Server-side check of an uploaded file; returns an error message or null. */
export function checkReceiptFile(file: File | null): string | null {
  if (!file || file.size === 0) return "Choose a receipt photo"
  if (file.size > RECEIPT_MAX_BYTES) return "Receipt photo must be 5 MB or smaller"
  if (!RECEIPT_TYPES.includes(file.type)) return "Receipt must be a JPEG, PNG, WebP or HEIC photo"
  return null
}

/** Unguessable storage path; call only after checkReceiptFile passed. */
export function receiptPath(ownerId: string, orderId: string, file: File): string {
  return `${ownerId}/${orderId}/${randomUUID()}.${EXT[file.type as keyof typeof EXT]}`
}
