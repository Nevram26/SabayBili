import { createClient } from "@supabase/supabase-js"
import type { ReceiptStorage } from "@/application/receipts"

// Server-only: the secret key bypasses storage RLS, so callers must check ownership first.
function admin() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export const receiptStorage: ReceiptStorage = {
  async upload(path, file) {
    const { error } = await admin().storage.from("receipts").upload(path, file, { contentType: file.type, upsert: false })
    if (error) throw new Error(`Receipt upload failed: ${error.message}`)
  },
  async signedUrl(path) {
    const { data, error } = await admin().storage.from("receipts").createSignedUrl(path, 300)
    return error ? null : data.signedUrl
  },
}
