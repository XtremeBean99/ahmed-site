// Draws the shelf's VHS sleeves and the desk games' objects (chess, mahjong,
// solitaire, blackjack, minesweeper, snake, pong, breakout) as pixel art on the
// full 1408x768 stage canvas, in the same rest + two-step highlight format as
// the hand-drawn shelf sources, then hands them to scripts/extract-shelf.mjs
// for cropping. The art itself (textures and palette) lives in
// scripts/shelf-art.mjs, shared with the desk close-up's shelf.
//
//   node scripts/draw-shelf-games.mjs && node scripts/extract-shelf.mjs && npm run lighting
//
// The objects live in the shelf's own 3D space, so they stand at different
// depths and overlap like the catan boxes and books do:
//   u  along the shelf, in stage px measured on the front lip
//   v  height above the shelf floor, in px
//   w  depth, 0 at the front lip and 1 at the back wall
// `proj` maps that space onto the stage with the oblique projection measured
// off background.png (the floor recedes up and to the left). Each object is a
// list of parts painted back to front; a part is one or more textured faces
// (a box's left side, top and front, a board leaning on the wall, a chess
// piece). Every part gets a 1 px ink ring, so a front part keeps its edge
// where it overlaps the one behind. The #f6da9c highlight outline is then grown
// by 1 px (frame 2) and 2 px (frame 3), like catan and books.
//
// Layout: every set is packed away. Right of the books: the VHS sleeves, the
// folded chess box with the mine on top, the mahjong case with the blackjack box
// and the apple on it, then the card box and the two cartridges.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import * as art from './shelf-art.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const outDir = join(__dirname, '..', 'assets', 'pixel-art', 'shelf')

const W = 1408
const H = 768
const INK = [0, 0, 0]
const HIGHLIGHT = [0xf6, 0xda, 0x9c]
const { RGB } = art

// Shelf geometry, measured off background.png: the front edge of the floor is
// y 242 at x 300 and rises 0.135 px per px; the back wall meets the floor
// 24 px higher; the side wall at the right shows depth runs (-54, -16).
const SLOPE = 0.135
const DEPTH = [-54, -16]
const proj = (u, v, w) => [u + DEPTH[0] * w, 242 - SLOPE * (u - 300) + DEPTH[1] * w - v]
// Direction vectors of the three axes on the stage, per unit.
const AX_U = [1, -SLOPE]
const AX_V = [0, -1]
const AX_W = DEPTH

// ---- faces and parts ----------------------------------------------------------
const add = (a, b) => [a[0] + b[0], a[1] + b[1]]
const mul = (a, k) => [a[0] * k, a[1] * k]
const texSize = (tex) => (typeof tex === 'string' ? [1, 1] : [tex[0].length, tex.length])

/**
 * A textured parallelogram. `o` is its bottom-left corner on the stage, `a` and
 * `b` the stage vectors of its full width and height. Texel rows run top down.
 */
const face = (o, a, b, tex) => ({ o, a, b, tex })

// Placement is by stage x of an object's front-left-bottom corner at its own
// depth, so neighbours at different depths are easy to line up.
const at = (x, v, w) => proj(x - DEPTH[0] * w, v, w)


/** A box standing on the floor: left side, top, then front (front-left-bottom at x, w). */
function box(x, w, du, dv, dd, { front, side, top }, up = 0) {
  const u = x - DEPTH[0] * w
  const lift = (p) => [p[0], p[1] - up]
  return {
    faces: [
      face(lift(proj(u, 0, w + dd)), mul(AX_W, -dd), mul(AX_V, dv), side),
      face(lift(proj(u, dv, w)), mul(AX_U, du), mul(AX_W, dd), top),
      face(lift(proj(u, 0, w)), mul(AX_U, du), mul(AX_V, dv), front),
    ],
  }
}

/** Upright art with no shear (round things: the mine, the apple), left edge at x, `up` px off the floor. */
function billboard(x, w, map, up = 0) {
  const [, y] = at(x + map[0].length / 2, 0, w)
  return { faces: [face([x, Math.round(y) - up], [map[0].length, 0], [0, -map.length], map)] }
}

/** Stage pixels of one part: Map(index -> palette char), last face wins. */
function rasterPart(part) {
  const out = new Map()
  for (const f of part.faces) {
    const [tw, th] = texSize(f.tex)
    const corners = [f.o, add(f.o, f.a), add(f.o, f.b), add(add(f.o, f.a), f.b)]
    const x0 = Math.floor(Math.min(...corners.map((p) => p[0]))) - 1
    const x1 = Math.ceil(Math.max(...corners.map((p) => p[0]))) + 1
    const y0 = Math.floor(Math.min(...corners.map((p) => p[1]))) - 1
    const y1 = Math.ceil(Math.max(...corners.map((p) => p[1]))) + 1
    const det = f.a[0] * f.b[1] - f.a[1] * f.b[0]
    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        // Pixel centre in the face's own (s, t) space, both 0..1.
        const px = x + 0.5 - f.o[0]
        const py = y + 0.5 - f.o[1]
        const s = (px * f.b[1] - py * f.b[0]) / det
        const t = (f.a[0] * py - f.a[1] * px) / det
        if (s < 0 || s >= 1 || t < 0 || t >= 1) continue
        const ch = typeof f.tex === 'string' ? f.tex : f.tex[th - 1 - Math.floor(t * th)][Math.floor(s * tw)]
        if (ch === '.') continue
        if (!RGB[ch]) throw new Error(`unknown palette key '${ch}'`)
        out.set(y * W + x, ch)
      }
    }
  }
  return out
}

function setPx(data, i, rgb) {
  data[i * 4] = rgb[0]
  data[i * 4 + 1] = rgb[1]
  data[i * 4 + 2] = rgb[2]
  data[i * 4 + 3] = 255
}

/** Paints an object: each part gets a 1 px ink ring, then its fills. */
function paintObject(obj) {
  const data = Buffer.alloc(W * H * 4)
  for (const part of obj.parts) {
    const px = rasterPart(part)
    for (const i of px.keys()) {
      for (const d of [1, -1, W, -W]) if (!px.has(i + d)) setPx(data, i + d, INK)
    }
    for (const [i, ch] of px) setPx(data, i, RGB[ch])
  }
  return data
}


// ---- the shelf ---------------------------------------------------------------
// Positions are stage x of an object's front-left-bottom corner at its own
// depth w. Objects are listed (and rendered) in paint order: where two
// overlap, the later one is in front, so the DOM order is also the paint order.
const twoTone = art.twoTone
const cart = (x, w, label, trim) =>
  box(x, w, art.CART_W, art.CART_H, 0.14, { front: art.cartridge(label, trim), side: twoTone(8, 'H', 'a', 2), top: twoTone(8, 'T', 'H', 2) })

const OBJECTS = [
  {
    id: 'vhs',
    parts: [box(274, 0.3, art.VHS_W, art.VHS_H, 0.34, { front: art.VHS_FRONT, side: art.VHS_COVER, top: art.VHS_TOP })],
  },
  {
    id: 'chess',
    parts: [box(319, 0.28, art.CHESSBOX_W, art.CHESSBOX_H, 0.28, { front: art.CHESSBOX, side: art.CHESSBOX_SIDE, top: art.CHESSBOX_TOP })],
  },
  // The mine sits on the chess box.
  { id: 'minesweeper', parts: [billboard(338, 0.4, art.MINE, art.CHESSBOX_H)] },
  {
    id: 'mahjong',
    parts: [box(413, 0.16, art.CASE_W, art.CASE_H, 0.35, { front: art.CASE, side: art.CASE_SIDE, top: '<' })],
  },
  // The blackjack box lies on the mahjong case, the apple on the blackjack box.
  {
    id: 'blackjack',
    parts: [box(412, 0.2, art.BJ_W, art.BJ_H, 0.28, { front: art.BJ_BOX, side: art.BJ_SIDE, top: art.BJ_TOP }, art.CASE_H)],
  },
  { id: 'snake', parts: [billboard(450, 0.32, art.APPLE, art.CASE_H + art.BJ_H)] },
  { id: 'breakout', parts: [cart(523, 0.78, art.BREAKOUT_LABEL, 'O')] },
  {
    id: 'solitaire',
    parts: [box(498, 0.26, art.CARDBOX_W, art.CARDBOX_H, 0.14, { front: art.CARD_BOX, side: twoTone(6, 'B', 'j'), top: twoTone(6, 'b', 'n') })],
  },
  { id: 'pong', parts: [cart(555, 0.28, art.PONG_LABEL, 'R')] },
]

// Every textured face must be a rectangle of known palette chars.
for (const obj of OBJECTS) for (const part of obj.parts) for (const f of part.faces) {
  if (typeof f.tex === 'string') continue
  const len = f.tex[0].length
  f.tex.forEach((row, r) => {
    if (row.length !== len) throw new Error(`${obj.id}: texture row ${r} is ${row.length} wide, not ${len}`)
  })
}

/** Grows the opaque area by `radius` (diamond kernel) in `rgb`, under the art. */
function grow(src, radius, rgb) {
  const out = Buffer.from(src)
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (src[(y * W + x) * 4 + 3]) continue
      let hit = false
      for (let dy = -radius; dy <= radius && !hit; dy++) {
        for (let dx = -radius; dx <= radius && !hit; dx++) {
          if (Math.abs(dx) + Math.abs(dy) > radius) continue
          const nx = x + dx
          const ny = y + dy
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
          if (src[(ny * W + nx) * 4 + 3]) hit = true
        }
      }
      if (hit) setPx(out, y * W + x, rgb)
    }
  }
  return out
}

const save = (data, file) =>
  sharp(data, { raw: { width: W, height: H, channels: 4 } }).png().toFile(join(outDir, file))

async function main() {
  await mkdir(outDir, { recursive: true })
  for (const obj of OBJECTS) {
    const rest = paintObject(obj)
    await save(rest, `${obj.id}.png`)
    await save(grow(rest, 1, HIGHLIGHT), `${obj.id}2.png`)
    await save(grow(rest, 2, HIGHLIGHT), `${obj.id}3.png`)
    console.log(`drew ${obj.id}`)
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
