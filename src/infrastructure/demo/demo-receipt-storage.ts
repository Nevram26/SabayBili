import type { ReceiptStorage } from "@/application/receipts"

/** In-memory fake for tests. */
export function demoReceiptStorage(): ReceiptStorage & { files: Map<string, File> } {
  const files = new Map<string, File>()
  return {
    files,
    async upload(path, file) {
      if (files.has(path)) throw new Error("exists")
      files.set(path, file)
    },
    async signedUrl(path) {
      return files.has(path) ? `https://demo.invalid/${path}?token=test` : null
    },
  }
}
