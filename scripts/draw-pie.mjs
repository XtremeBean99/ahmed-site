// Draws the hot pie cooling on the windowsill, left of the bonsai. It opens the cookbook.
//
//   node scripts/draw-pie.mjs && npm run lighting
//
// Output in public/room/:
//   pie-1..3.png    rest, then the #f6da9c hover highlight grown 1 and 2 px
//   pie-steam.png   one wisp; Room.tsx animates copies of it with the `steam-rise` keyframes
import sharp from 'sharp'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'room')

// The sprite box on the stage is PIE in src/lib/room/objects.ts (same size).
const W = 64
const H = 42
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
const C = Object.fromEntries(Object.entries({
  ink: '#000000',
  highlight: '#f6da9c',
  crustLight: '#eebd75',
  crust: '#d9954f',
  crustMid: '#bb7239',
  crustDark: '#8f4f2b',
  filling: '#7d2430',
  fillingLight: '#b23f45',
  tin: '#a89a98',
  tinLight: '#d3c6c0',
  tinDark: '#6f6068',
  shadow: '#ae9593', // the sill's own shaded tone
}).map(([k, v]) => [k, hex(v)]))

const canvas = (w, h) => ({ w, h, px: new Array(w * h).fill(null) })
const get = (c, x, y) => (x >= 0 && y >= 0 && x < c.w && y < c.h ? c.px[y * c.w + x] : null)
const set = (c, x, y, col) => { if (x >= 0 && y >= 0 && x < c.w && y < c.h) c.px[y * c.w + x] = col }

// ---------------------------------------------------------------- the pie

// Ellipses seen from the same height as the bonsai's pot. The sill falls to the right
// (about 1 px in 4), but a round dish keeps level ellipses.
const CX = 32
const RIM = { y: 20, rx: 26, ry: 10 } // the crimped edge of the crust
const BASE = { y: 28, rx: 20, ry: 7.5 } // the foot of the tin
const DOME = { y: 18, rx: 21.5, ry: 7.5, lift: 6 } // the lid, risen above the rim

const inEllipse = (x, y, cy, rx, ry) => ((x + 0.5 - CX) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1

function drawPie() {
  const c = canvas(W, H)
  const body = canvas(W, H)

  // The tin: every ellipse from the foot up to the rim, fluted, lit from the window (right).
  for (let y = BASE.y; y >= RIM.y; y--) {
    const t = (BASE.y - y) / (BASE.y - RIM.y)
    const rx = BASE.rx + (RIM.rx - 3 - BASE.rx) * t
    const ry = BASE.ry + (RIM.ry - 1 - BASE.ry) * t
    for (let py = 0; py < H; py++) for (let x = 0; x < W; x++) {
      if (!inEllipse(x, py, y, rx, ry) || get(body, x, py)) continue
      const a = (x + 0.5 - CX) / rx
      // Flutes crowd together toward the sides, as they would round a cylinder.
      const flute = Math.floor((Math.asin(Math.max(-1, Math.min(1, a))) + 2) * 7) % 2
      set(body, x, py, flute ? (a > 0.1 ? C.tinLight : C.tin) : a < -0.35 ? C.tinDark : C.tin)
    }
  }

  // The crust's edge: pinched into scallops by a wobble on the ellipse.
  const rimAt = (x, y) => {
    const dx = (x + 0.5 - CX) / RIM.rx, dy = (y + 0.5 - RIM.y) / RIM.ry
    return { r: Math.hypot(dx, dy), a: Math.atan2(dy, dx) }
  }
  const PINCHES = 16
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const { r, a } = rimAt(x, y)
    const wave = Math.cos(a * PINCHES)
    if (r > 0.96 + 0.05 * wave) continue
    set(body, x, y, wave < -0.55 ? C.crustMid : Math.sin(a) < -0.2 || Math.cos(a) > 0.5 ? C.crustLight : C.crust)
  }
  // The dip between the edge and the lid.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (inEllipse(x, y, DOME.y + 1, DOME.rx + 1, DOME.ry + 1)) set(body, x, y, C.crustDark)
  }

  // The lid: a low dome, lit from the upper right, with a lattice cut through to the filling.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = (x + 0.5 - CX) / DOME.rx
    if (Math.abs(u) >= 1) continue
    const edge = Math.sqrt(1 - u * u)
    const top = DOME.y - (DOME.ry * 0.55 + DOME.lift) * edge
    const bottom = DOME.y + DOME.ry * edge
    if (y + 0.5 < top || y + 0.5 > bottom) continue
    const v = ((y + 0.5 - top) / (bottom - top)) * 2 - 1 // -1 at the back, 1 at the front
    // Plane coordinates of the lid, turned 45 degrees for the diagonal strips.
    const vy = v * edge
    const p = (u + vy) * 1.75 + 20.3, q = (u - vy) * 1.75 + 20.3
    const fp = p % 1, fq = q % 1
    const holeP = fp > 0.6, holeQ = fq > 0.6
    const nearEdge = u * u + vy * vy > 0.84
    let col
    if (holeP && holeQ && !nearEdge) {
      col = fp > 0.72 && fq < 0.85 ? C.fillingLight : C.filling
    } else {
      const light = u * 0.6 - vy * 0.8
      col = light > 0.12 ? C.crustLight : light > -0.5 ? C.crust : C.crustMid
      // Strips cross over and under: a seam beside each strip that passes beneath.
      const over = (Math.floor(p) + Math.floor(q)) % 2 === 0
      if (!nearEdge && (over ? fq > 0.6 && fq < 0.75 : fp > 0.6 && fp < 0.75)) col = C.crustMid
    }
    set(body, x, y, col)
  }

  // Contact shadow on the sill, falling away from the window.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (((x + 0.5 - CX + 3) / 21) ** 2 + ((y + 0.5 - 28) / 7) ** 2 <= 1) set(c, x, y, C.shadow)
  }
  // Ink outline round the body, then the body.
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (get(body, x, y)) set(c, x, y, get(body, x, y))
    else if (get(body, x + 1, y) || get(body, x - 1, y) || get(body, x, y + 1) || get(body, x, y - 1)) set(c, x, y, C.ink)
  }
  const solid = canvas(W, H)
  for (let i = 0; i < W * H; i++) if (body.px[i] || c.px[i] === C.ink) solid.px[i] = true
  return { c, solid }
}

/** The room's hover outline, grown n px (4-neighbour steps) round the pie but not its shadow. */
function highlight({ c, solid }, n) {
  const out = { ...c, px: [...c.px] }
  let mask = solid
  for (let step = 0; step < n; step++) {
    const next = { ...mask, px: [...mask.px] }
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (get(mask, x, y)) continue
      if (get(mask, x + 1, y) || get(mask, x - 1, y) || get(mask, x, y + 1) || get(mask, x, y - 1)) {
        set(next, x, y, true)
        set(out, x, y, C.highlight)
      }
    }
    mask = next
  }
  return out
}

// ---------------------------------------------------------------- the steam

// One S-shaped wisp, thick at the foot and thin at the tip, in solid pixels: the CSS
// animation does the fading.
function drawSteam() {
  const c = canvas(16, 34)
  for (let y = 0; y < c.h; y++) {
    const t = y / (c.h - 1) // 0 at the tip
    const mid = 8 + Math.sin(t * Math.PI * 2.1 + 0.4) * (4.4 - t * 1.6)
    const half = 0.7 + Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.8) * 2.1
    for (let x = 0; x < c.w; x++) {
      const d = x + 0.5 - mid
      if (Math.abs(d) <= half) set(c, x, y, d < -half + 1.2 ? hex('#d9cfd2') : hex('#fbf6ee'))
    }
  }
  return c
}

async function save(c, name) {
  const buf = Buffer.alloc(c.w * c.h * 4)
  c.px.forEach((p, i) => { if (p) buf.set([...p, 255], i * 4) })
  await sharp(buf, { raw: { width: c.w, height: c.h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(join(outDir, name))
}

const pie = drawPie()
await save(pie.c, 'pie-1.png')
await save(highlight(pie, 1), 'pie-2.png')
await save(highlight(pie, 2), 'pie-3.png')
await save(drawSteam(), 'pie-steam.png')
console.log(`pie: 3 frames ${W}x${H} and a steam wisp`)
