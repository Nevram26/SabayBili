// When everything in the ad happens, in seconds. The capture, the video and the sound all read this file.
export const FPS = 30
export const EMAIL = "reviewer@sabaybili.demo"
export const PASSWORD = "sabaybili-demo-2026"
export const NOTE = "1009 482 715 360" // a 13-digit ref, number only
export const MUSIC_OFFSET = 13.81 // the track's drop (16.713 s) lands on the title wipe at 2.9 s

// Real scrolls, captured as one still per video frame.
export const SCROLL = { dashIn: 20, dashDown: 40, batch: 36, buyer: 66 }

// A human typing rhythm: uneven gaps, a beat longer after @ . - and spaces. Seeded so every render matches.
let seed = 11
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
function typing(text: string, start: number) {
  const out: number[] = []
  let t = start
  for (const ch of text) {
    out.push(+t.toFixed(3))
    t += 0.045 + rnd() * 0.04 + (/[@.\- ]/.test(ch) ? 0.07 : 0)
  }
  return out
}

const T: Record<string, number> = {}
const KEYS = { email: [] as number[], pass: [] as number[], note: [] as number[] }
const CARDS: number[] = [] // the cursor arrives on each dashboard card

// title
T.wipe = 2.9 // the title slides up (0.75 s)
// 01 sign in
T.cap1 = 3.7
T.zoomIn = 3.8
T.curIn = 4.1
T.toEmail = 4.25
T.clickEmail = 4.85
KEYS.email = typing(EMAIL, 5.1)
T.toPass = KEYS.email.at(-1)! + 0.25
T.clickPass = T.toPass + 0.4
KEYS.pass = typing(PASSWORD, T.clickPass + 0.25)
T.toSignIn = KEYS.pass.at(-1)! + 0.25
T.hoverSignIn = T.toSignIn + 0.3
T.clickSignIn = T.toSignIn + 0.45
T.pendingSignIn = T.clickSignIn + 0.08
T.cap1Out = T.clickSignIn + 0.25
T.zoomOut1 = T.clickSignIn + 0.25
T.page1 = T.clickSignIn + 0.6 // the dashboard eases in
// 02 dashboard
T.cap2 = T.page1 + 0.55
T.dashIn = T.page1 + 0.75 // small scroll + camera onto the three cards
for (let i = 0; i < 3; i++) CARDS.push(T.dashIn + 1.05 + i * 0.62)
T.marksOut = CARDS[2] + 0.95
T.dashDown = T.marksOut + 0.15 // scroll to the batches + zoom out
T.toBatch = T.dashDown + 0.85
T.hoverBatch = T.toBatch + 0.5
T.clickBatch = T.toBatch + 0.68
T.cap2Out = T.clickBatch + 0.05
T.page2 = T.clickBatch + 0.25
// 03 batch
T.cap3 = T.page2 + 0.45
T.batchScroll = T.page2 + 0.6
T.toRow = T.batchScroll + 0.85
T.hoverRow = T.toRow + 0.45
T.clickRow = T.toRow + 0.62
T.cap3Out = T.clickRow + 0.05
T.page3 = T.clickRow + 0.25
// 04 record a payment
T.cap4 = T.page3 + 0.45
T.lift = T.page3 + 0.6 // the settlement card lifts out, the page dims
T.toMethod = T.lift + 0.55
T.clickMethod = T.toMethod + 0.5 // the provider list opens
T.toPick = T.clickMethod + 0.4
T.pickMethod = T.toPick + 0.35 // GCash picked, list closes
T.toNote = T.pickMethod + 0.3
T.clickNote = T.toNote + 0.45
KEYS.note = typing(NOTE, T.clickNote + 0.25)
T.toRecord = KEYS.note.at(-1)! + 0.3
T.hoverRecord = T.toRecord + 0.3
T.clickRecord = T.toRecord + 0.45
T.pending = T.clickRecord + 0.08
T.done = T.clickRecord + 0.7
T.settled = T.done + 0.7
T.cap4b = T.settled + 0.1
T.unlift = T.settled + 1.9
T.cap4Out = T.unlift - 0.15
// 05 buyer
T.phoneWipe = T.unlift + 0.45
T.bubble = T.phoneWipe + 0.85
T.phoneIn = T.bubble + 0.7
T.cap5 = T.phoneWipe + 0.95
T.phoneScroll = T.phoneIn + 0.95
// end
T.end = T.phoneScroll + SCROLL.buyer / FPS + 0.9
T.cap5Out = T.end - 0.3
export const DURATION = T.end + 3.1

export { T, KEYS, CARDS }

// What the sound design hears.
const click = [T.clickEmail, T.clickPass, T.clickSignIn, T.clickBatch, T.clickRow, T.clickMethod, T.pickMethod, T.clickNote, T.clickRecord]
export const EVENTS = [
  { name: "logo", t: 0.4 }, { name: "line", t: 0.66 }, { name: "line", t: 0.82 },
  { name: "wipe", t: T.wipe }, { name: "wipe", t: T.phoneWipe },
  ...click.map((t) => ({ name: "click", t })),
  ...[...KEYS.email, ...KEYS.pass, ...KEYS.note].map((t) => ({ name: "key", t })),
  ...[T.page1, T.page2, T.page3, T.lift].map((t) => ({ name: "page", t })),
  ...CARDS.map((t) => ({ name: "chip", t: t + 0.05 })),
  { name: "settled", t: T.settled }, { name: "bubble", t: T.bubble }, { name: "phone", t: T.phoneIn }, { name: "end", t: T.end },
].sort((a, b) => a.t - b.t)
