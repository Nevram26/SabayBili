// Captures every screen of the ad as a sharp still (3x), offline, so the video never depends on live frame timing:
// one still per typed letter, one per video frame while scrolling. Writes public/shots/ and public/shots.json.
// It records a real payment on the live demo, so re-seed the demo afterwards (npm run db:seed in the repo root).
import fs from "node:fs"
import path from "node:path"
import { chromium } from "playwright-core"
import { FPS, EMAIL, PASSWORD, NOTE, SCROLL } from "./src/timeline.ts"

const B = "https://sabaybili.vercel.app"
const BUYER = B + "/b/mK4v9Qx2LpT7wZ1nB6cYdR3sHfJ8uAeG0iOtV5XlNqM"
const PUB = path.resolve("public"), SHOTS = path.join(PUB, "shots")
fs.rmSync(SHOTS, { recursive: true, force: true })
fs.mkdirSync(SHOTS, { recursive: true })
for (const f of ["icon.png", "brand/logo-mark.png"]) fs.writeFileSync(path.join(PUB, path.basename(f)), Buffer.from(await (await fetch(`${B}/${f}`)).arrayBuffer()))

const states = {}, seqs = {}, rects = {}
let k = 1 // rects are stored in the 1280x720 space every desktop still is drawn into
const browser = await chromium.launch({ channel: "chrome" })

// Warm the serverless functions so nothing is captured mid-cold-start.
{
  const w = await (await browser.newContext()).newPage()
  await w.goto(B + "/login"); await w.fill("#login-email", EMAIL); await w.fill("#login-password", PASSWORD)
  await w.getByRole("button", { name: "Sign in" }).click(); await w.waitForURL((u) => u.pathname === "/batches")
  for (const p of ["/batches/tokyo-dec", "/orders/ord-onitsuka"]) await w.goto(B + p)
  await w.context().close()
}

// The login page is captured wider (1440x810) so the form sits in a frame that zooms to exactly the right half.
const ctx = await browser.newContext({ viewport: { width: 1440, height: 810 }, deviceScaleFactor: 3 })
const page = await ctx.newPage()
const cdp = await ctx.newCDPSession(page)
k = 1280 / 1440

const shot = async (name, p = page) => {
  const src = `shots/${name}.jpg`
  await p.screenshot({ path: path.join(PUB, src), type: "jpeg", quality: 92, animations: "disabled" })
  return (states[name] = src)
}
const rect = async (name, loc) => {
  const b = await loc.boundingBox()
  if (!b) throw new Error("not on screen: " + name)
  rects[name] = { x: b.x * k, y: b.y * k, w: b.width * k, h: b.height * k }
}
const settle = async (p = page) => { await p.waitForLoadState("networkidle"); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(600) }
const park = () => page.mouse.move(4, 716) // empty sidebar corner: no stray hover states
const slow = (ms) => cdp.send("Network.emulateNetworkConditions", { offline: false, latency: ms, downloadThroughput: -1, uploadThroughput: -1 })
async function typeInto(loc, text, prefix) {
  await loc.click(); await page.waitForTimeout(150); await shot(prefix + 0)
  for (let i = 0; i < text.length; i++) { await page.keyboard.type(text[i]); await shot(prefix + (i + 1)) }
}
const ease = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2)
async function scrollSeq(name, to, frames, p = page) {
  const from = await p.evaluate(() => scrollY)
  seqs[name] = []
  for (let i = 0; i <= frames; i++) {
    const y = from + (to - from) * ease(i / frames)
    const got = await p.evaluate((y) => { scrollTo(0, y); return scrollY }, y)
    if (Math.abs(got - y) > 1) throw new Error(`${name}: asked to scroll to ${y.toFixed(1)}, page is at ${got}`)
    seqs[name].push(await shot(`${name}-${String(i).padStart(3, "0")}`, p))
  }
}

// 01 sign in
await page.goto(B + "/login"); await settle(); await park()
await shot("login")
await rect("email", page.locator("#login-email")); await rect("pass", page.locator("#login-password"))
await rect("signin", page.getByRole("button", { name: "Sign in" })); await rect("create", page.getByRole("button", { name: "Create account" }))
await rect("emailLabel", page.getByText("Email address")); await rect("newHere", page.getByText("New here?"))
await typeInto(page.locator("#login-email"), EMAIL, "login-e")
await typeInto(page.locator("#login-password"), PASSWORD, "login-p")
await page.getByRole("button", { name: "Sign in" }).hover(); await shot("login-hover")
await slow(2500); await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForTimeout(300)
await shot("login-pending"); await slow(0)
await page.waitForURL((u) => u.pathname === "/batches")

// 02 dashboard (back to the 1280x720 desktop the rest of the ad uses)
k = 1
await page.setViewportSize({ width: 1280, height: 720 }); await settle(); await park()
await shot("dash")
await scrollSeq("dashIn", 60, SCROLL.dashIn)
const card = (label) => page.locator("div").filter({ has: page.getByText(label, { exact: true }) }).filter({ hasText: "₱" }).last()
for (const [i, label] of ["Spent with no DP", "To collect", "Refunds owed"].entries()) {
  await rect(`card${i}`, card(label)); await rect(`val${i}`, card(label).getByText("₱").first())
}
const batches = await page.getByRole("heading", { name: "Batches", exact: true }).boundingBox()
const maxY = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)
await scrollSeq("dashDown", Math.min(maxY, 60 + batches.y - 100), SCROLL.dashDown)
const viewBatch = page.locator('a[href="/batches/tokyo-dec"]').filter({ hasText: "Created" }).getByText("View batch")
await rect("viewBatch", viewBatch)
await viewBatch.hover(); await shot("dash-hover")
await viewBatch.click(); await page.waitForURL((u) => u.pathname === "/batches/tokyo-dec")

// 03 batch
await settle(); await park()
await shot("batch")
await scrollSeq("batch", await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), SCROLL.batch)
const row = page.locator('a[href="/orders/ord-onitsuka"]').getByText("Onitsuka Tiger").first()
await rect("row", row)
await row.hover(); await shot("batch-hover")
await row.click(); await page.waitForURL((u) => u.pathname === "/orders/ord-onitsuka")

// 04 record a payment
await settle(); await park()
const settlement = () => page.locator("section.bg-charcoal").filter({ hasText: "Settlement" })
{ // the settlement card is taller than the 720px window at scroll 0; scroll just enough to keep its bottom on screen
  const b = await settlement().boundingBox()
  await page.evaluate((y) => scrollTo(0, y), Math.max(0, Math.ceil(b.y + b.height - 704)))
}
await shot("order")
await rect("cardPre", settlement()); await rect("paidPre", page.getByText("Paid so far").first())
const note = page.locator("#balance-amount-note"), record = page.getByRole("button", { name: "Record balance payment" })
await rect("note", note); await rect("record", record)
await note.evaluate((el) => { el.spellcheck = false }) // no red squiggle in the typed stills
// "Paid via": a native <select> popup never shows in screenshots, so draw a stand-in list from its real options.
const method = page.locator("#balance-amount-method")
await rect("method", method)
await method.focus()
await method.evaluate((s) => {
  const r = s.getBoundingClientRect(), mono = getComputedStyle(document.querySelector(`label[for="${s.id}"]`)).fontFamily
  const m = document.createElement("div")
  m.id = "fake-menu"
  Object.assign(m.style, { position: "fixed", left: `${r.left}px`, top: `${r.bottom + 6}px`, width: `${r.width}px`, maxHeight: "190px", overflow: "hidden", zIndex: "99", background: "#1e1e1e", border: "1px solid rgba(255,255,255,.16)", borderRadius: "12px", padding: "6px", boxShadow: "0 18px 40px rgba(0,0,0,.55)", fontSize: "14px", color: "#fff" })
  for (const g of s.querySelectorAll("optgroup")) {
    const h = document.createElement("div")
    Object.assign(h.style, { fontFamily: mono, fontSize: "10px", letterSpacing: ".16em", textTransform: "uppercase", color: "rgba(255,255,255,.5)", padding: "6px 10px 4px" })
    h.textContent = g.label; m.append(h)
    for (const o of g.querySelectorAll("option")) {
      const d = document.createElement("div")
      d.dataset.opt = o.textContent
      Object.assign(d.style, { padding: "6px 10px", borderRadius: "8px", background: o.textContent === "GCash" ? "rgba(255,255,255,.12)" : "transparent" })
      d.textContent = o.textContent; m.append(d)
    }
  }
  document.body.append(m)
})
await shot("order-m-open")
await rect("pick", page.locator('#fake-menu [data-opt="GCash"]'))
await page.evaluate(() => document.getElementById("fake-menu").remove())
await method.selectOption("GCash")
await shot("order-m-picked")
await typeInto(note, NOTE, "order-n")
await record.hover(); await shot("order-hover")
await slow(2500); await record.click(); await page.waitForTimeout(300)
await shot("order-pending"); await slow(0)
await page.getByRole("button", { name: "Hand over" }).waitFor({ timeout: 30000 }); await settle()
await shot("order-done")
await rect("cardPost", settlement()); await rect("paidPost", page.getByText("Paid so far").first())
const zero = page.locator("div").filter({ has: page.getByText("Outstanding balance") }).last().getByText("₱0.00")
rects.zero = await zero.evaluate((el) => { const r = document.createRange(); r.selectNodeContents(el); const b = r.getBoundingClientRect(); return { x: b.x, y: b.y, w: b.width, h: b.height } })

// 05 the buyer's phone (390 wide, as tall as the phone's screen below its status bar)
const phone = await (await browser.newContext({ viewport: { width: 390, height: 799 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true })).newPage()
await phone.goto(BUYER); await settle(phone)
const items = await phone.getByText("Your items", { exact: true }).boundingBox()
const phoneMax = await phone.evaluate(() => document.documentElement.scrollHeight - innerHeight)
await scrollSeq("buyer", Math.min(phoneMax, items.y - 18), SCROLL.buyer, phone)

await browser.close()
fs.writeFileSync(path.join(PUB, "shots.json"), JSON.stringify({ states, seqs, rects }, null, 1))
console.log(`${Object.keys(states).length} stills → public/shots (${FPS} fps scrolls: ${Object.entries(seqs).map(([n, s]) => `${n} ${s.length}`).join(", ")})`)
