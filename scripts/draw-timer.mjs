// Draws the little red kitchen timer on the side table, right of the clock. RoomTimer prints the minutes
// left on its blank dark face in green, like the clock's digits.
//
//   node scripts/draw-timer.mjs && npm run lighting
//
// Output in public/room/:
//   kitchen-timer-1..3.png   rest, then the #f6da9c hover highlight grown 1 and 2 px
//
// Drawn on the room's 2 stage px art grid (16x16 art px, 2 px of padding for the highlight), so the
// outlines are 2 px like the bed's. The sprite box on the stage is TIMER_RECT in src/lib/room/objects.ts;
// the face, in sprite px, is TIMER_FACE there.
import sharp from 'sharp'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'room')

const PX = 2 // stage px per art px
const PAD = 2 // stage px round the art, room for the highlight
const ART = 16
const SIZE = ART * PX + PAD * 2 // 36
const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))
const C = Object.fromEntries(Object.entries({
  ink: '#000000',
  highlight: '#f6da9c',
  red: '#c8412f',
  redLight: '#e8604a',
  redDark: '#962c24',
  face: '#1b1416',
  cream: '#f1e3c4',
  creamDark: '#cdb88c',
  foot: '#2a1c1a',
  shadow: '#4a2a26', // the table top, shaded
}).map(([k, v]) => [k, hex(v)]))

// Art pixels, y down. Each is a colour or undefined.
const art = Array.from({ length: ART }, () => new Array(ART).fill(undefined))
const put = (x, y, col) => { if (x >= 0 && y >= 0 && x < ART && y < ART) art[y][x] = col }
const fill = (x0, y0, x1, y1, col) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(x, y, col) }

// The body: a squat rounded block, lit from the upper left like the rest of the room.
fill(1, 4, 14, 12, C.red)
for (const [x, y] of [[1, 4], [14, 4], [1, 12], [14, 12]]) put(x, y, undefined)
fill(2, 4, 12, 4, C.redLight)
fill(1, 5, 1, 11, C.redLight)
fill(14, 5, 14, 11, C.redDark)
fill(2, 12, 13, 12, C.redDark)
// The face: a dark pane set in the red. 10 x 6 art px = 20 x 12, room for two digits.
fill(3, 5, 12, 10, C.face)
// Two little buttons under the face.
put(4, 11, C.cream); put(5, 11, C.creamDark)
put(10, 11, C.creamDark); put(11, 11, C.cream)
// The dial's knob on top.
fill(6, 1, 9, 2, C.cream)
fill(6, 2, 9, 2, C.creamDark)

// Which art pixels are the timer (not shadow), for the outline and the highlight.
const solid = (x, y) => x >= 0 && y >= 0 && x < ART && y < ART && art[y][x] !== undefined
const feet = [[2, 14], [3, 14], [12, 14], [13, 14]]

const canvas = { w: SIZE, h: SIZE, px: new Array(SIZE * SIZE).fill(null) }
const set = (x, y, col) => { if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) canvas.px[y * SIZE + x] = col }
const block = (ax, ay, col) => { for (let dy = 0; dy < PX; dy++) for (let dx = 0; dx < PX; dx++) set(PAD + ax * PX + dx, PAD + ay * PX + dy, col) }

// Contact shadow on the table, falling away from the window (right): rows 14 and 15.
for (let x = 2; x <= 15; x++) block(x, 14, C.shadow)
for (let x = 3; x <= 15; x++) block(x, 15, C.shadow)
// Ink outline round the body and the knob, then the colours, then the feet.
for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) {
  if (solid(x, y)) continue
  if (solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1)) block(x, y, C.ink)
}
for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) if (solid(x, y)) block(x, y, art[y][x])
for (const [x, y] of feet) block(x, y, C.foot)

// The mask the highlight grows from: the timer without its shadow.
const mask = new Array(SIZE * SIZE).fill(false)
for (let y = 0; y < ART; y++) for (let x = 0; x < ART; x++) {
  const body = solid(x, y) || solid(x + 1, y) || solid(x - 1, y) || solid(x, y + 1) || solid(x, y - 1) || feet.some(([fx, fy]) => fx === x && fy === y)
  if (!body) continue
  for (let dy = 0; dy < PX; dy++) for (let dx = 0; dx < PX; dx++) mask[(PAD + y * PX + dy) * SIZE + PAD + x * PX + dx] = true
}

/** The room's hover outline, grown n stage px (4-neighbour steps) round the timer. */
function highlight(n) {
  const out = { ...canvas, px: [...canvas.px] }
  let cur = [...mask]
  const at = (m, x, y) => x >= 0 && y >= 0 && x < SIZE && y < SIZE && m[y * SIZE + x]
  for (let step = 0; step < n; step++) {
    const next = [...cur]
    for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
      if (cur[y * SIZE + x]) continue
      if (at(cur, x + 1, y) || at(cur, x - 1, y) || at(cur, x, y + 1) || at(cur, x, y - 1)) {
        next[y * SIZE + x] = true
        out.px[y * SIZE + x] = C.highlight
      }
    }
    cur = next
  }
  return out
}

async function save(c, name) {
  const buf = Buffer.alloc(SIZE * SIZE * 4)
  c.px.forEach((p, i) => { if (p) buf.set([...p, 255], i * 4) })
  await sharp(buf, { raw: { width: SIZE, height: SIZE, channels: 4 } }).png({ compressionLevel: 9 }).toFile(join(outDir, name))
}

await save(canvas, 'kitchen-timer-1.png')
await save(highlight(1), 'kitchen-timer-2.png')
await save(highlight(2), 'kitchen-timer-3.png')
// The face in sprite px, for TIMER_FACE in objects.ts.
console.log(`kitchen timer: 3 frames ${SIZE}x${SIZE}, face x ${PAD + 3 * PX} y ${PAD + 5 * PX} ${10 * PX}x${6 * PX}`)
