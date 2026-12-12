// The SabayBili ad. Every frame is drawn from captured stills (public/shots), so nothing depends on live timing:
// the camera, cursor, page transitions, captions and the title/phone/end scenes are all animated here.
import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion"
import { Audio } from "@remotion/media"
import { loadFont as loadInter } from "@remotion/google-fonts/Inter"
import { loadFont as loadMono } from "@remotion/google-fonts/JetBrainsMono"
import type { CSSProperties, ReactNode } from "react"
import shots from "../public/shots.json"
import { CARDS, FPS, KEYS, SCROLL, T } from "./timeline"

const { fontFamily: SANS } = loadInter("normal", { weights: ["500", "600", "700", "800", "900"], subsets: ["latin", "latin-ext"] })
const { fontFamily: MONO } = loadMono("normal", { weights: ["400", "700", "800"], subsets: ["latin"] })

const LIME = "oklch(0.92 0.2 128)", CHARCOAL = "oklch(0.145 0 0)"
const lime = (pct: number) => `color-mix(in oklch, ${LIME} ${pct}%, transparent)`
const OUT = Easing.bezier(0.2, 0.7, 0.2, 1), WIPE = Easing.bezier(0.7, 0, 0.2, 1), CAM = Easing.bezier(0.6, 0, 0.2, 1), GLIDE = Easing.bezier(0.45, 0, 0.2, 1)
/** 0 → 1 between t0 and t0 + d */
const p = (t: number, t0: number, d: number, ease = OUT) => ease(Math.min(1, Math.max(0, (t - t0) / d)))
const pop = (t: number, t0: number, d: number) => interpolate(t, [t0, t0 + d * 0.7, t0 + d], [0.7, 1.06, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })

type Rect = { x: number; y: number; w: number; h: number }
const S = shots as { states: Record<string, string>; seqs: Record<string, string[]>; rects: Record<string, Rect> }
const R = S.rects
const mid = (r: Rect): [number, number] => [r.x + r.w / 2, r.y + r.h / 2]

// ---------------- what the app screen shows ----------------
type Cut = { t: number; src: string | string[]; ease?: number; slide?: boolean } // an array is one still per frame (a scroll)
const st = (name: string) => S.states[name]
const typed = (prefix: string, keys: number[]): Cut[] => keys.map((k, i) => ({ t: k + 1 / FPS, src: st(prefix + (i + 1)) }))
const CUTS: Cut[] = [
  { t: 0, src: st("login") },
  { t: T.clickEmail, src: st("login-e0") }, ...typed("login-e", KEYS.email),
  { t: T.clickPass, src: st("login-p0") }, ...typed("login-p", KEYS.pass),
  { t: T.hoverSignIn, src: st("login-hover") }, { t: T.pendingSignIn, src: st("login-pending") },
  { t: T.page1, src: st("dash"), ease: 0.5, slide: true },
  { t: T.dashIn, src: S.seqs.dashIn }, { t: T.dashDown, src: S.seqs.dashDown }, { t: T.hoverBatch, src: st("dash-hover") },
  { t: T.page2, src: st("batch"), ease: 0.45, slide: true },
  { t: T.batchScroll, src: S.seqs.batch }, { t: T.hoverRow, src: st("batch-hover") },
  { t: T.page3, src: st("order"), ease: 0.45, slide: true },
  { t: T.clickMethod, src: st("order-m-open") }, { t: T.pickMethod, src: st("order-m-picked") },
  { t: T.clickNote, src: st("order-n0") }, ...typed("order-n", KEYS.note),
  { t: T.hoverRecord, src: st("order-hover") }, { t: T.pending, src: st("order-pending") },
  { t: T.done, src: st("order-done"), ease: 0.25 },
]
const srcAt = (c: Cut, t: number) => (typeof c.src === "string" ? c.src : c.src[Math.min(c.src.length - 1, Math.max(0, Math.floor((t - c.t) * FPS + 1e-6)))])

// ---------------- camera: which point of the 1280x720 screen sits at the frame centre, and how many px per screen px ----------------
type View = { cx: number; cy: number; s: number }
const FULL: View = { cx: 640, cy: 360, s: 1.5 }
const ABOVE_CAPTION = 462 // vertical centre of the frame left above the caption
const frame = (cx: number, top: number, bottom: number, s: number): View => ({ cx, s, cy: (top + bottom) / 2 + (540 - ABOVE_CAPTION) / s })
// Sign-in: exactly the right half of the login page, form centred, the dark panel out of frame.
const SIGN_IN = frame(960, R.emailLabel.y, R.create.y + R.create.h, 3)
// Dashboard: exactly the content column (sidebar out of frame), the three cards centred.
const CARDS_VIEW = frame((248 + 1280) / 2, R.card0.y, R.card0.y + R.card0.h + 20, 1920 / (1280 - 248))
// Payment: the settlement card from "Paid so far" down, lifted out of the dimmed page.
const crop = (card: Rect): Rect => ({ x: card.x, y: R.paidPre.y - 14, w: card.w, h: card.y + card.h - (R.paidPre.y - 14) })
const LIFT_PRE = crop(R.cardPre), LIFT_POST = crop(R.cardPost)
const liftView = (r: Rect) => frame(r.x + r.w / 2, r.y, r.y + r.h, Math.min(2, 880 / r.h)) // 2x, or smaller so the card clears the caption
const MOVES = [
  { t: T.zoomIn, d: 0.9, to: SIGN_IN },
  { t: T.zoomOut1, d: 0.85, to: FULL },
  { t: T.dashIn, d: 0.9, to: CARDS_VIEW },
  { t: T.dashDown, d: SCROLL.dashDown / FPS, to: FULL },
  { t: T.lift, d: 0.9, to: liftView(LIFT_PRE) },
  { t: T.done, d: 0.6, to: liftView(LIFT_POST) },
  { t: T.unlift, d: 0.7, to: FULL },
]
function camera(t: number): View {
  let v = FULL
  for (const m of MOVES) {
    if (t < m.t) break
    const k = p(t, m.t, m.d, CAM)
    v = { cx: v.cx + (m.to.cx - v.cx) * k, cy: v.cy + (m.to.cy - v.cy) * k, s: v.s * (m.to.s / v.s) ** k }
  }
  return v
}
const toScreen = (x: number, y: number, v: View): [number, number] => [960 + (x - v.cx) * v.s, 540 + (y - v.cy) * v.s]
const screenRect = (r: Rect, v: View) => { const [x, y] = toScreen(r.x, r.y, v); return { x, y, w: r.w * v.s, h: r.h * v.s } }

// ---------------- cursor ----------------
const CUR_START: [number, number] = [1030, 520]
const CUR_MOVES: { t: number; d: number; to: [number, number] }[] = [
  { t: T.toEmail, d: T.clickEmail - T.toEmail - 0.06, to: mid(R.email) },
  { t: T.toPass, d: 0.34, to: mid(R.pass) },
  { t: T.toSignIn, d: 0.4, to: mid(R.signin) },
  ...CARDS.map((t, i) => ({ t: t - 0.45, d: 0.45, to: [R[`val${i}`].x + 80, mid(R[`val${i}`])[1]] as [number, number] })),
  { t: T.toBatch, d: 0.55, to: mid(R.viewBatch) },
  { t: T.toRow, d: 0.5, to: mid(R.row) },
  { t: T.toMethod, d: 0.45, to: [R.method.x + R.method.w - 36, mid(R.method)[1]] as [number, number] },
  { t: T.toPick, d: 0.3, to: [R.pick.x + 70, mid(R.pick)[1]] as [number, number] },
  { t: T.toNote, d: 0.4, to: [R.note.x + R.note.w - 36, mid(R.note)[1]] as [number, number] }, // right end: the typed ref stays readable
  { t: T.toRecord, d: 0.4, to: mid(R.record) },
]
const CLICKS = [T.clickEmail, T.clickPass, T.clickSignIn, T.clickBatch, T.clickRow, T.clickMethod, T.pickMethod, T.clickNote, T.clickRecord]
function cursorAt(t: number): [number, number] {
  let [x, y] = CUR_START
  for (const m of CUR_MOVES) {
    if (t < m.t) break
    const k = p(t, m.t, m.d, GLIDE)
    x += (m.to[0] - x) * k; y += (m.to[1] - y) * k
  }
  return [x, y]
}

// ---------------- captions ----------------
const CAPTIONS = [
  { t: T.cap1, out: T.cap1Out, eye: "01 · Sign in", text: "Your pasabuy workspace, one login away." },
  { t: T.cap2, out: T.cap2Out, eye: "02 · Dashboard", text: "Every peso you're owed, fronted or refunding, across every batch." },
  { t: T.cap3, out: T.cap3Out, eye: "03 · Batch", text: "Each trip's orders, grouped by buyer." },
  { t: T.cap4, out: T.cap4b, eye: "04 · Record a payment", text: "GCash came in? Log it. The balance does the math." },
  { t: T.cap4b + 0.18, out: T.cap4Out, eye: "04 · Record a payment", text: "Balance ₱0. Ready to hand over." },
  { t: T.cap5, out: T.cap5Out, eye: "05 · What the buyer sees", text: "A private link. No login, no app, just their items." },
]

const abs: CSSProperties = { position: "absolute" }
const eyebrow: CSSProperties = { fontFamily: MONO, fontSize: 16.5, letterSpacing: "0.18em", textTransform: "uppercase", color: LIME }

const Shot = ({ src, v, opacity = 1, dy = 0 }: { src: string; v: View; opacity?: number; dy?: number }) => (
  <Img src={staticFile(src)} style={{ ...abs, left: 960 - v.cx * v.s, top: 540 + (dy - v.cy) * v.s, width: 1280 * v.s, height: 720 * v.s, opacity }} />
)

function Screen({ t, v }: { t: number; v: View }) {
  const i = Math.max(0, CUTS.findLastIndex((c) => c.t <= t))
  const c = CUTS[i]
  if (c.ease && i > 0 && t < c.t + c.ease) {
    const k = p(t, c.t, c.ease)
    return <><Shot src={srcAt(CUTS[i - 1], t)} v={v} /><Shot src={srcAt(c, t)} v={v} opacity={k} dy={c.slide ? (1 - k) * 14 : 0} /></>
  }
  return <Shot src={srcAt(c, t)} v={v} />
}

function Lift({ t, v }: { t: number; v: View }) {
  const k = p(t, T.lift, 0.6) * (1 - p(t, T.unlift, 0.6))
  if (k <= 0) return null
  const g = p(t, T.done, 0.6, CAM), m = (a: number, b: number) => a + (b - a) * g
  const r = screenRect({ x: LIFT_PRE.x, y: LIFT_PRE.y, w: LIFT_PRE.w, h: m(LIFT_PRE.h, LIFT_POST.h) }, v), rad = 22 * v.s
  return <>
    <AbsoluteFill style={{ background: `rgba(10,10,10,${0.62 * k})` }} />
    <div style={{ ...abs, left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: rad, boxShadow: `0 ${34 * k}px ${90 * k}px rgba(0,0,0,${0.5 * k})` }} />
    <AbsoluteFill style={{ clipPath: `inset(${r.y}px ${1920 - r.x - r.w}px ${1080 - r.y - r.h}px ${r.x}px round ${rad}px)` }}><Screen t={t} v={v} /></AbsoluteFill>
  </>
}

function Marks({ t, v }: { t: number; v: View }) {
  const out: ReactNode[] = []
  const gone = p(t, T.marksOut, 0.22)
  CARDS.forEach((t0, i) => {
    if (t < t0 || gone >= 1) return
    const r = screenRect(R[`card${i}`], v), k = p(t, t0, 0.38), kc = p(t, t0 + 0.05, 0.32)
    out.push(<div key={`r${i}`} style={{ ...abs, left: r.x - 4.5, top: r.y - 4.5, width: r.w + 9, height: r.h + 9, borderRadius: 22 * v.s + 4.5, border: `3.75px solid ${LIME}`, boxShadow: `0 0 0 9px ${lime(22)}`, boxSizing: "border-box", opacity: k * (1 - gone), scale: String(1.04 - 0.04 * k) }} />)
    out.push(<div key={`c${i}`} style={{ ...abs, left: r.x + r.w / 2, top: r.y + r.h, translate: `-50% calc(-50% + ${(1 - kc) * 12}px)`, background: LIME, color: "#111", fontFamily: MONO, fontSize: 15.75, fontWeight: 700, letterSpacing: "0.16em", textTransform: "uppercase", padding: "9px 16.5px", borderRadius: 999, whiteSpace: "nowrap", boxShadow: "0 9px 27px rgba(0,0,0,.18)", opacity: kc * (1 - gone) }}>{["Fronted", "Owed to you", "Back to buyers"][i]}</div>)
  })
  const glow = p(t, T.clickNote - 0.1, 0.3) * (1 - p(t, KEYS.note.at(-1)! + 0.3, 0.22))
  if (glow > 0) {
    const r = screenRect(R.note, v)
    out.push(<div key="glow" style={{ ...abs, left: r.x, top: r.y, width: r.w, height: r.h, borderRadius: 12 * v.s, boxShadow: `0 0 0 4.5px ${LIME}, 0 0 39px 6px ${lime(45)}`, opacity: glow }} />)
  }
  if (t >= T.settled) {
    const z = screenRect(R.zero, v), cx = z.x + z.w / 2, cy = z.y + z.h / 2, fade = 1 - p(t, T.unlift - 0.1, 0.22)
    const sp = p(t, T.settled, 0.65, Easing.bezier(0.2, 0.8, 0.3, 1))
    for (let i = 0; i < 10; i++) out.push(<div key={`s${i}`} style={{ ...abs, left: cx, top: cy - 2.25, width: 30, height: 4.5, borderRadius: 3, background: LIME, transformOrigin: "0 50%", transform: `rotate(${i * 36}deg) translateX(${21 + 66 * sp}px) scaleX(${1 - sp})`, opacity: 1 - sp }} />)
    out.push(<div key="badge" style={{ ...abs, left: z.x + z.w + 21, top: cy, translate: "0 -50%", scale: String(pop(t, T.settled, 0.42)), opacity: p(t, T.settled, 0.2) * fade, background: LIME, color: "#111", fontFamily: MONO, fontWeight: 800, fontSize: 18, letterSpacing: "0.14em", padding: "10.5px 18px", borderRadius: 999, whiteSpace: "nowrap" }}>SETTLED ✓</div>)
  }
  return <>{out}</>
}

function Cursor({ t, v }: { t: number; v: View }) {
  const show = p(t, T.curIn, 0.25) * (1 - p(t, T.unlift, 0.25))
  if (show <= 0) return null
  const [x, y] = toScreen(...cursorAt(t), v)
  return <div style={{ ...abs, left: x - 4.9, top: y - 3.25, width: 39, height: 39, opacity: show }}>
    {CLICKS.filter((c) => t >= c && t < c + 0.56).map((c) => { const k = p(t, c, 0.56, Easing.out(Easing.quad)); return <div key={c} style={{ ...abs, left: 4.9 - 25.5, top: 3.25 - 25.5, width: 51, height: 51, borderRadius: "50%", border: `4.5px solid ${LIME}`, background: lime(25), boxSizing: "border-box", scale: String(0.3 + 1.4 * k), opacity: 1 - k }} /> })}
    <svg width="39" height="39" viewBox="0 0 24 24" style={{ position: "relative", filter: "drop-shadow(0 3px 4.5px rgba(0,0,0,.35))" }}><path d="M3 2l17 9.5-7.2 1.9L9.7 21z" fill="#111" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" /></svg>
  </div>
}

function Caption({ t }: { t: number }) {
  const c = CAPTIONS.find((c) => t >= c.t && t < c.out + 0.22)
  if (!c) return null
  const kin = p(t, c.t, 0.32), kout = p(t, c.out, 0.2)
  return <div style={{ ...abs, left: "50%", bottom: 36, translate: `-50% ${(1 - kin) * 15 + kout * 9}px`, opacity: kin * (1 - kout), display: "flex", gap: 21, alignItems: "flex-start", padding: "19.5px 36px 22.5px 27px", background: CHARCOAL, border: "1.5px solid rgba(255,255,255,.12)", borderRadius: 27, boxShadow: "0 21px 54px rgba(0,0,0,.32)", color: "#fff" }}>
    <span style={{ flex: "none", width: 12, height: 12, marginTop: 7.5, borderRadius: "50%", background: LIME, boxShadow: `0 0 0 6px ${lime(20)}` }} />
    <div><p style={{ ...eyebrow, margin: 0 }}>{c.eye}</p><p style={{ margin: "6px 0 0", fontWeight: 700, fontSize: 27, letterSpacing: "-0.015em", lineHeight: 1.3, whiteSpace: "nowrap" }}>{c.text}</p></div>
  </div>
}

// ---------------- the charcoal stage: title, phone, end card ----------------
const rise = (t: number, t0: number, d: number, dist: number): CSSProperties => ({ opacity: p(t, t0, d), translate: `0 ${(1 - p(t, t0, d)) * dist}px` })

function Title({ t }: { t: number }) {
  const line = (t0: number, children: ReactNode) => <span style={{ display: "block", overflow: "hidden", paddingBottom: "0.08em" }}><span style={{ display: "block", translate: `0 ${(1 - p(t, t0, 0.7)) * 105}%` }}>{children}</span></span>
  return <AbsoluteFill style={{ justifyContent: "center", paddingLeft: 210 }}>
    <div style={{ display: "flex", alignItems: "center", gap: 24, ...rise(t, 0.4, 0.45, 15) }}>
      <Img src={staticFile("icon.png")} style={{ width: 87, height: 87, borderRadius: "28%", scale: String(pop(t, 0.4, 0.52)) }} />
      <span style={eyebrow}>For pasabuy organizers</span>
    </div>
    <h1 style={{ margin: "42px 0 0", fontWeight: 900, fontSize: 150, lineHeight: 1, letterSpacing: "-0.055em" }}>
      {line(0.66, "Pasabuy, without")}{line(0.82, <>the spreadsheet<span style={{ color: LIME }}>.</span></>)}
    </h1>
  </AbsoluteFill>
}

function Phone({ t }: { t: number }) {
  const seq = S.seqs.buyer, frameSrc = seq[Math.min(seq.length - 1, Math.max(0, Math.floor((t - T.phoneScroll) * FPS)))]
  const leave = p(t, T.end - 0.4, 0.38)
  return <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 120, paddingBottom: 138 }}>
    <div style={{ width: 510, ...rise(t, T.bubble, 0.45, 21), opacity: p(t, T.bubble, 0.45) * (1 - leave) }}>
      <p style={{ ...eyebrow, margin: 0, color: "rgba(255,255,255,.55)" }}>Organizer · Group chat</p>
      <div style={{ marginTop: 18, background: "#fff", color: "#111", borderRadius: "33px 33px 33px 9px", padding: "22.5px 25.5px 21px", fontSize: 25.5, fontWeight: 600, lineHeight: 1.35 }}>
        Mika, here's your pasabuy link 🔗
        <div style={{ marginTop: 16.5, display: "flex", alignItems: "center", gap: 13.5, borderRadius: 18, background: "#f1f1ee", padding: "13.5px 16.5px" }}>
          <Img src={staticFile("logo-mark.png")} style={{ width: 30, height: 30, borderRadius: "28%" }} />
          <span style={{ fontFamily: MONO, fontSize: 17, fontWeight: 400, color: "#333" }}>sabaybili.vercel.app/b/mK4v…</span>
        </div>
      </div>
      <p style={{ ...eyebrow, margin: "13.5px 0 0", fontSize: 15, letterSpacing: "0.16em", color: "rgba(255,255,255,.45)" }}>Sent · No app needed</p>
    </div>
    <div style={{ position: "relative", width: 402, height: 843, borderRadius: 69, background: "#1c1c1c", padding: 15, boxSizing: "border-box", boxShadow: "0 0 0 1.5px rgba(255,255,255,.16), 0 51px 135px rgba(0,0,0,.55)", opacity: p(t, T.phoneIn, 0.7) * (1 - leave), translate: `0 ${(1 - p(t, T.phoneIn, 0.7)) * 90 + leave * 60}px` }}>
      <div style={{ width: 372, height: 813, borderRadius: 55, overflow: "hidden", background: "#fff" }}>
        <div style={{ height: 51, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 36px 0 39px", fontSize: 18, fontWeight: 700, color: "#111" }}>
          <span>9:41</span><span style={{ width: 30, height: 15, borderRadius: 4.5, border: "2.25px solid #111", boxShadow: "inset 0 0 0 2.25px #fff", background: "#111", boxSizing: "border-box" }} />
        </div>
        <Img src={staticFile(frameSrc)} style={{ display: "block", width: 372, height: 762 }} />
      </div>
      <div style={{ ...abs, top: 28.5, left: "50%", width: 117, height: 31.5, marginLeft: -58.5, borderRadius: 18, background: "#000" }} />
    </div>
  </AbsoluteFill>
}

function End({ t }: { t: number }) {
  const part = (i: number): CSSProperties => rise(t, T.end + i * 0.14, 0.52, 24)
  return <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", textAlign: "center" }}>
    <div style={{ display: "flex", alignItems: "center", gap: 30, ...part(0) }}>
      <Img src={staticFile("icon.png")} style={{ width: 120, height: 120, borderRadius: "28%", scale: String(pop(t, T.end, 0.52)) }} />
      <span style={{ fontWeight: 900, fontSize: 144, letterSpacing: "-0.06em", lineHeight: 1 }}>sabaybili<span style={{ color: LIME }}>.</span></span>
    </div>
    <p style={{ margin: "36px 0 0", fontSize: 37.5, fontWeight: 500, color: "rgba(255,255,255,.75)", ...part(1) }}>Sabay sa bili. <b style={{ color: LIME, fontWeight: 600 }}>Klaro sa bayaran.</b></p>
    <span style={{ marginTop: 54, display: "inline-flex", alignItems: "center", height: 81, padding: "0 42px", borderRadius: 999, background: LIME, color: "#111", fontWeight: 800, fontSize: 27, letterSpacing: "-0.01em", ...part(2) }}>Try it live → sabaybili.vercel.app</span>
    <p style={{ ...eyebrow, margin: "45px 0 0", color: "rgba(255,255,255,.55)", ...part(3) }}>Open source · For pasabuy organizers</p>
  </AbsoluteFill>
}

function Stage({ t }: { t: number }) {
  const entering = t >= T.phoneWipe
  if (!entering && t > T.wipe + 0.75) return null
  const y = entering ? (1 - p(t, T.phoneWipe, 0.7, WIPE)) * 100 : -p(t, T.wipe, 0.75, WIPE) * 100
  const edge = (side: "top" | "bottom"): CSSProperties => ({ ...abs, left: 0, right: 0, [side]: 0, height: 4.5, background: LIME })
  const ring = (size: number, pos: CSSProperties) => <div style={{ ...abs, width: size, height: size, borderRadius: "50%", border: `1.5px solid ${lime(24)}`, ...pos }} />
  return <AbsoluteFill style={{ background: CHARCOAL, overflow: "hidden", translate: `0 ${y}%`, color: "#fff" }}>
    <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(255,255,255,.085) 1.5px, transparent 2px)", backgroundSize: "33px 33px" }} />
    {ring(840, { right: -285, top: -375 })}{ring(660, { left: -315, bottom: -375 })}
    {!entering && <Title t={t} />}
    {entering && t < T.end && <Phone t={t} />}
    {t >= T.end && <End t={t} />}
    <div style={edge(entering ? "top" : "bottom")} />
  </AbsoluteFill>
}

export const Ad = () => {
  const t = useCurrentFrame() / FPS
  const v = camera(t)
  return <AbsoluteFill style={{ background: "#fff", fontFamily: SANS, WebkitFontSmoothing: "antialiased" }}>
    <Screen t={t} v={v} />
    <Lift t={t} v={v} />
    <Marks t={t} v={v} />
    <Cursor t={t} v={v} />
    <Stage t={t} />
    <Caption t={t} />
    <Audio src={staticFile("mix.wav")} />
  </AbsoluteFill>
}
