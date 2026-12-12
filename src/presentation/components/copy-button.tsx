"use client"

import { useState } from "react"
import { Check, Copy } from "lucide-react"

/** Copies an absolute URL built from a site-relative path. */
export function CopyButton({ path, label }: { path: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  async function copy() {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // clipboard blocked (insecure context / permissions): leave the button as-is
    }
  }
  return <button onClick={copy} aria-label="Copy buyer link" className="inline-flex min-h-8 min-w-8 items-center justify-center gap-1.5 rounded-full px-2 text-xs font-semibold text-muted-foreground hover:text-foreground">{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : label}</button>
}
