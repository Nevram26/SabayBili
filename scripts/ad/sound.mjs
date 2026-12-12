// Sound for the ad: the music (ducked under the effects, faded) plus effects synthesised in the music's key,
// placed on the timeline's events. Writes public/mix.wav at -16 LUFS.
// usage: npm run sound [-- path/to/music.mp3]   (default public/music.mp3)
import fs from "node:fs"
import { execFileSync, spawnSync } from "node:child_process"
import { DURATION, EVENTS, MUSIC_OFFSET } from "./src/timeline.ts"

const MUSIC = process.argv[2] || "public/music.mp3"
const SR = 48000, N = Math.ceil(DURATION * SR), events = EVENTS

// ---------- music ----------
const raw = execFileSync("ffmpeg", ["-v", "error", "-ss", String(MUSIC_OFFSET), "-t", String(DURATION + 0.1), "-i", MUSIC, "-ac", "2", "-ar", String(SR), "-f", "f32le", "-"], { maxBuffer: 1 << 30 })
const music = new Float32Array(raw.buffer, raw.byteOffset, raw.length / 4)

// ---------- key detection (chroma via Goertzel, Krumhansl major/minor profiles) so the chimes sit in the track's key ----------
function detectKey() {
  const chroma = new Float64Array(12), W = 8192
  for (let start = 0; start + W < N; start += W * 2) {
    for (let pc = 0; pc < 12; pc++) for (let oct = 3; oct <= 6; oct++) {
      const f = 440 * 2 ** ((pc - 9) / 12 + (oct - 4)), k = 2 * Math.cos((2 * Math.PI * f) / SR)
      let s1 = 0, s2 = 0
      for (let i = 0; i < W; i++) { const x = (music[(start + i) * 2] + music[(start + i) * 2 + 1]) / 2; const s = x + k * s1 - s2; s2 = s1; s1 = s }
      chroma[pc] += Math.sqrt(s1 * s1 + s2 * s2 - k * s1 * s2)
    }
  }
  const maj = [6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88], min = [6.33, 2.68, 3.52, 5.38, 2.6, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17]
  const corr = (p, r) => { const m = chroma.reduce((a, b) => a + b) / 12, pm = p.reduce((a, b) => a + b) / 12; let n = 0, a = 0, b = 0; for (let i = 0; i < 12; i++) { const x = chroma[(i + r) % 12] - m, y = p[i] - pm; n += x * y; a += x * x; b += y * y } return n / Math.sqrt(a * b) }
  let best = { score: -9 }
  for (let r = 0; r < 12; r++) for (const [mode, p] of [["major", maj], ["minor", min]]) { const score = corr(p, r); if (score > best.score) best = { score, root: r, mode } }
  return best
}
const key = detectKey()
console.log(`key: ${["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"][key.root]} ${key.mode}`)
const third = key.mode === "major" ? 4 : 3
const note = (semis, oct) => 440 * 2 ** ((key.root + semis - 9) / 12 + (oct - 4))

// ---------- synthesis helpers (mono Float32 buffers) ----------
let seed = 7
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
const noise = () => rnd() * 2 - 1
const buf = (sec) => new Float32Array(Math.ceil(sec * SR))
function transient(freq, amp, nTau = 0.0025) { // one mechanical tick: high-passed noise + tone + body
  const b = buf(0.07); let prev = 0, hp = 0
  for (let i = 0; i < b.length; i++) {
    const t = i / SR, n = noise(); hp = 0.82 * (hp + n - prev); prev = n
    b[i] = amp * (hp * Math.exp(-t / nTau) * 0.9 + 0.35 * Math.sin(2 * Math.PI * freq * t) * Math.exp(-t / 0.006) + 0.3 * Math.sin(2 * Math.PI * 160 * t) * Math.exp(-t / 0.018))
  }
  return b
}
function tone(f0, f1, sec, tau, amp, harm = 0.2, glide = 0.02) { // pitch glide f0 -> f1, exponential decay
  const b = buf(sec); let ph = 0
  for (let i = 0; i < b.length; i++) {
    const t = i / SR, f = f1 + (f0 - f1) * Math.exp(-t / glide); ph += (2 * Math.PI * f) / SR
    b[i] = amp * Math.min(1, t / 0.003) * Math.exp(-t / tau) * (Math.sin(ph) + harm * Math.sin(2 * ph))
  }
  return b
}
function whoosh(sec, amp, fLo, fHi, peakAt = 0.6) { // noise through a swept band-pass
  const b = buf(sec); let low = 0, band = 0
  for (let i = 0; i < b.length; i++) {
    const x = i / b.length, fc = fLo * (fHi / fLo) ** x, F = 2 * Math.sin((Math.PI * fc) / SR)
    const hi = noise() - low - 0.9 * band; band += F * hi; low += F * band
    const env = x < peakAt ? Math.sin((Math.PI / 2) * (x / peakAt)) ** 2 : Math.cos((Math.PI / 2) * ((x - peakAt) / (1 - peakAt))) ** 2
    b[i] = amp * band * env
  }
  return b
}
const mix = (...bs) => { const out = buf(Math.max(...bs.map((b) => b.length / SR))); bs.forEach((b) => b.forEach((v, i) => (out[i] += v))); return out }
const at = (b, sec) => { const out = buf(sec + b.length / SR); out.set(b, Math.round(sec * SR)); return out }

// ---------- the sounds ----------
const SOUNDS = {
  click: () => mix(transient(2500, 0.55), at(transient(3100, 0.32), 0.09)), // press + release
  key: () => transient(2000 + rnd() * 1200, 0.16 + rnd() * 0.07, 0.0018),
  logo: () => tone(320, 900, 0.25, 0.05, 0.42),
  line: () => whoosh(0.38, 0.5, 500, 2600),
  page: () => whoosh(0.34, 0.4, 700, 2800, 0.45),
  wipe: () => whoosh(0.8, 0.85, 350, 3200, 0.55),
  chip: (i) => { const f = note(0, 6) * 2 ** ([0, third, 7][i] / 12); return mix(tone(f, f, 0.3, 0.05, 0.3, 0.25, 0.001), transient(4000, 0.12, 0.001)) },
  settled: () => {
    const parts = [[0, 6], [third, 6], [7, 6], [0, 7]].map(([s, o], i) => at(tone(note(s, o), note(s, o), 1.4, 0.55, 0.22, 0.25, 0.001), i * 0.065))
    const sparkle = buf(0.4); for (let i = 0; i < sparkle.length; i++) sparkle[i] = 0.07 * noise() * Math.exp(-i / SR / 0.12) * (i % 7 < 3 ? 1 : 0.4)
    return mix(...parts, sparkle)
  },
  bubble: () => mix(tone(note(7, 5) * 0.97, note(7, 5), 0.18, 0.045, 0.32, 0.15, 0.01), at(tone(note(0, 6) * 0.97, note(0, 6), 0.25, 0.06, 0.32, 0.15, 0.01), 0.075)),
  phone: () => whoosh(0.7, 0.55, 300, 2200, 0.5),
  end: () => {
    const sub = tone(75, 42, 1.2, 0.38, 0.75, 0.05, 0.12), thud = buf(0.12); let lp = 0
    for (let i = 0; i < thud.length; i++) { lp += 0.06 * (noise() - lp); thud[i] = 0.9 * lp * Math.exp(-i / SR / 0.03) }
    const shimmer = [[0, 7], [third, 7], [7, 7], [0, 8]].map(([s, o], i) => at(tone(note(s, o) * (1 + (i - 1.5) * 0.002), note(s, o), 2.2, 0.9, 0.05, 0, 0.001), 0.03 + i * 0.04))
    return mix(sub, thud, ...shimmer)
  },
}
const LEVEL = { click: 0.75, key: 0.9, logo: 0.9, line: 0.55, page: 0.45, wipe: 0.5, chip: 0.85, settled: 1, bubble: 0.9, phone: 0.7, end: 0.7 }
const WET = { settled: 0.28, end: 0.32, bubble: 0.15, chip: 0.12 } // send to the echo

// ---------- place the effects ----------
const dryL = new Float32Array(N), dryR = new Float32Array(N), wetIn = new Float32Array(N)
let chipIndex = 0
for (const e of events) {
  const b = e.name === "chip" ? SOUNDS.chip(chipIndex++) : SOUNDS[e.name]()
  const pan = e.name === "key" ? (rnd() - 0.5) * 0.5 : e.name === "click" ? 0.1 : 0
  const g = LEVEL[e.name], gl = g * Math.min(1, 1 - pan), gr = g * Math.min(1, 1 + pan), i0 = Math.round(e.t * SR)
  for (let i = 0; i < b.length && i0 + i < N; i++) { dryL[i0 + i] += b[i] * gl; dryR[i0 + i] += b[i] * gr; if (WET[e.name]) wetIn[i0 + i] += b[i] * g * WET[e.name] }
}
const dL = Math.round(0.113 * SR), dR = Math.round(0.157 * SR), echoL = new Float32Array(N), echoR = new Float32Array(N) // ping-pong echo
for (let i = 0; i < N; i++) { echoL[i] = wetIn[i] + (i >= dR ? echoR[i - dR] * 0.38 : 0); echoR[i] = i >= dL ? echoL[i - dL] * 0.38 : 0 }

// ---------- music level: under the effects, ducked while typing and on the hero moments, faded in and out ----------
const BASE = 0.3 // the track is mastered hot (about -9 LUFS)
const target = new Float32Array(N).fill(1)
const duck = (t0, t1, g) => { for (let i = Math.max(0, Math.round(t0 * SR)); i < Math.min(N, Math.round(t1 * SR)); i++) target[i] = Math.min(target[i], g) }
for (const e of events) {
  if (e.name === "key") duck(e.t - 0.05, e.t + 0.25, 0.72)
  if (e.name === "settled") duck(e.t - 0.05, e.t + 1.3, 0.5)
  if (e.name === "end") duck(e.t, e.t + 0.9, 0.62)
}
const fadeIn = 0.25, fadeOut = 2.3, out = new Float32Array(N * 2)
let gNow = 1
for (let i = 0; i < N; i++) {
  const tg = target[i]; gNow += (tg - gNow) * (1 - Math.exp(-1 / ((tg < gNow ? 0.06 : 0.45) * SR)))
  const t = i / SR, m = BASE * gNow * Math.min(1, t / fadeIn) * Math.min(1, Math.max(0, (DURATION - t) / fadeOut) ** 1.6)
  const L = (music[i * 2] || 0) * m + dryL[i] + echoL[i], R = (music[i * 2 + 1] || 0) * m + dryR[i] + echoR[i]
  out[i * 2] = Math.tanh(L * 1.1) / 1.1; out[i * 2 + 1] = Math.tanh(R * 1.1) / 1.1 // gentle soft clip
}

// ---------- loudness-normalise (2 passes, linear) to public/mix.wav ----------
const pcm = Buffer.from(out.buffer)
const r = spawnSync("ffmpeg", ["-hide_banner", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "-", "-af", "loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { input: pcm, encoding: "utf8", maxBuffer: 1 << 26 })
const m = JSON.parse(r.stderr.match(/{[^{}]*"input_i"[^{}]*}/)[0])
const ln = `loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${m.input_i}:measured_TP=${m.input_tp}:measured_LRA=${m.input_lra}:measured_thresh=${m.input_thresh}:offset=${m.target_offset}:linear=true`
execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "f32le", "-ar", String(SR), "-ac", "2", "-i", "-", "-af", ln + ",aresample=48000", "-c:a", "pcm_s16le", "public/mix.wav"], { input: pcm })
console.log(`mix: ${events.length} events, ${m.input_i} LUFS → -16 LUFS → public/mix.wav`)
