import type { ReactNode } from "react"
import type { LucideIcon } from "lucide-react"
import type { OrderStatus } from "@/domain/order"
import { statusLabel } from "../format"

export function SectionLabel({ children, inverse = false }: { children: ReactNode; inverse?: boolean }) {
  return <p className={`font-mono text-[10px] uppercase tracking-[0.18em] ${inverse ? "text-white/80" : "text-muted-foreground"}`}>{children}</p>
}

export function Status({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "lime" | "alert" }) {
  const cls = tone === "lime" ? "bg-lime text-charcoal" : tone === "alert" ? "bg-destructive/10 text-red-800" : "bg-muted text-muted-foreground"
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 font-mono text-[10px] uppercase tracking-wide ${cls}`}>{children}</span>
}

export function OrderStatusBadge({ status, refundOwed }: { status: OrderStatus; refundOwed: number }) {
  const tone = status === "bought" || refundOwed > 0 ? "alert" : status === "paid" ? "lime" : "neutral"
  return <Status tone={tone}>{statusLabel({ status, refundOwed })}</Status>
}

export function Metric({ label, value, note, featured, icon: Icon }: { label: string; value: string; note: string; featured?: boolean; icon: LucideIcon }) {
  return <div className={`relative overflow-hidden rounded-[22px] border p-5 md:p-6 ${featured ? "border-charcoal bg-charcoal text-white" : "border-border bg-card"}`}><div className="flex items-center justify-between"><SectionLabel inverse={featured}>{label}</SectionLabel><span className={`grid size-9 place-items-center rounded-xl ${featured ? "bg-lime text-charcoal" : "bg-muted text-foreground"}`}><Icon size={17} /></span></div><p className={`mt-6 font-mono text-3xl font-medium tracking-[-0.07em] md:text-4xl ${featured ? "text-lime" : "text-foreground"}`}>{value}</p><p className={`mt-2 text-xs ${featured ? "text-white/75" : "text-muted-foreground"}`}>{note}</p><div className={`pointer-events-none absolute -bottom-10 -right-8 size-32 rounded-full border ${featured ? "border-lime/20" : "border-border"}`} /></div>
}

export function DetailRow({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return <div className="flex items-center justify-between gap-4 border-b border-border py-3 last:border-0"><span className="text-sm text-muted-foreground">{label}</span><span className={`text-right font-mono text-sm ${strong ? "font-bold text-foreground" : "text-foreground"}`}>{value}</span></div>
}

/** The SabayBili logo on its charcoal tile (the white half needs a dark ground on light headers). Decorative: the wordmark beside it names the app. */
export function LogoMark({ className = "size-9" }: { className?: string }) {
  return <img src="/brand/logo-mark.png" alt="" width={128} height={128} className={`shrink-0 rounded-[28%] ${className}`} />
}

export function Wordmark({ className = "" }: { className?: string }) {
  return <span className={`font-black tracking-[-0.06em] ${className}`}>sabaybili<span className="text-lime">.</span></span>
}
