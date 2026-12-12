"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { SectionLabel } from "./ui"

/**
 * Mount it to open it. The native <dialog> gives focus trapping, Escape to close and the top layer,
 * so it renders above any card it is placed in. Clicking the backdrop closes it too.
 */
export function Modal({ onClose, labelledBy, children }: { onClose: () => void; labelledBy: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (!dialog || dialog.open) return
    dialog.showModal()
    dialog.querySelector<HTMLElement>("[data-autofocus]")?.focus() // React's autoFocus fires before the dialog is shown
  }, [])
  return <dialog
    ref={ref}
    aria-labelledby={labelledBy}
    onClose={onClose}
    onClick={(e) => e.target === e.currentTarget && onClose()}
    data-lenis-prevent
    className="modal m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-3xl border border-border bg-background p-0 text-foreground shadow-2xl backdrop:bg-charcoal/50"
  >
    {children}
  </dialog>
}

/** Eyebrow + title + close button, the header every SabayBili dialog uses. */
export function ModalHeader({ eyebrow, title, id, onClose }: { eyebrow: string; title: string; id: string; onClose: () => void }) {
  return <div className="flex items-start justify-between gap-4">
    <div><SectionLabel>{eyebrow}</SectionLabel><h2 id={id} className="mt-2 text-2xl font-black tracking-tight">{title}</h2></div>
    <button type="button" className="rounded-lg px-2 py-1 text-muted-foreground hover:bg-muted" onClick={onClose} aria-label="Close">×</button>
  </div>
}
