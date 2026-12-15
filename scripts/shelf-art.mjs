// Shared pixel art for the shelf's VHS and desk-game objects, used by both
// scripts/draw-shelf-games.mjs (the room's oblique shelf) and
// scripts/draw-desk-shelf-items.mjs (the desk close-up, seen straight on).
//
// A texture is string[] (row 0 at the top, one char per pixel, '.' clear) or a
// single palette char for a flat fill. In the room 1 texel is 1 stage px; in
// the close-up 1 texel is 1 art px (2 stage px), which keeps both shelves in
// proportion with their books.

export const PALETTE = {
  K: '000000', // ink
  // ivory (white chessmen, mahjong faces, cards)
  X: 'fffaec', W: 'efe1c4', w: 'd3c09c', v: 'a8916d', V: '7d6a4e',
  // ebony (black chessmen)
  e: '8a7069', E: '5a4542', f: '3a2a2c', 1: '221819',
  // chessboard
  Q: 'ecca98', 2: 'd8b27c', U: 'a4673c', 3: '87522d',
  F: '6b4229', M: '8d5b38', I: '3e2619', 4: 'b07444',
  // mahjong backs
  G: '3f7a52', g: '2b5a3a', h: '5f9e70',
  // reds
  R: 'c8473a', r: '8e2c26', 5: 'e8806a',
  // blues
  b: '7da0d0', B: '4467a0', n: '2d4a7d', j: '1f3360',
  // chips
  C: '3b3b44', c: '24242a', y: 'e2dccb', k: '5a5a66',
  // floppies
  D: '565a6c', d: '3a3d4b', i: '737890', S: 'cdd0d8', s: '8f929e', t: '5c5e68',
  L: 'f1ead6', l: 'cfc6ad', x: '2d6d8f', z: '74457a', Z: '4f2c53', 6: '9b6aa0',
  // phone
  o: '7083a8', N: '4a5a82', m: '2e3956', P: 'b3c682', p: '3f4c26', 7: 'cfdf9e',
  // cartridges
  H: '6a605a', A: '3a3432', a: '231f1e', T: '857e76',
  O: 'e0903f', Y: 'e8c95c', J: '66aa58',
  // VHS sleeves
  9: '1e1b1c', 0: '3a3536', '@': '5b9c3c', '#': '3c7428', '%': '9ccf5a',
  // mahjong case leather and brass
  '!': '7c3630', '?': '552322', '<': '9c5044', ')': 'a87a30',
  '&': '7fb6e0', '*': 'b9d9f0', '+': 'f0d050', '=': 'e4ddcb', '-': 'b5ad99',
}

// ---- helpers -------------------------------------------------------------------
export const grid = (w, h, ch) => Array.from({ length: h }, () => Array(w).fill(ch))
export function rect(g, x, y, w, h, ch) {
  for (let r = y; r < y + h; r++) for (let c = x; c < x + w; c++) if (g[r]?.[c] !== undefined) g[r][c] = ch
  return g
}
export function stamp(g, x, y, rows) {
  rows.forEach((row, r) => [...row].forEach((ch, c) => { if (ch !== '.' && g[y + r]?.[x + c] !== undefined) g[y + r][x + c] = ch }))
  return g
}
export const done = (g) => g.map((r) => r.join(''))
/** A box's side or top, run back to front: `back` fill with `front` edge columns. */
export const twoTone = (cols, front, back, frontCols = 1) => [back.repeat(cols - frontCols) + front.repeat(frontCols)]
/** A panel: lit top row and left column, dark bottom row and right column. */
function panel(g, x, y, w, h, fill, lit, dark) {
  rect(g, x, y, w, h, fill)
  rect(g, x, y, w, 1, lit)
  rect(g, x, y, 1, h, lit)
  rect(g, x, y + h - 1, w, 1, dark)
  rect(g, x + w - 1, y, 1, h, dark)
}

// ---- VHS: three sleeves standing spine out ---------------------------------------
// The film's sleeve is on the left, so its cover shows on the box's side.
export const VHS_W = 27
export const VHS_H = 50
export const VHS_FRONT = (() => {
  const g = grid(VHS_W, VHS_H, '9')
  // 1: the film, green with a yellow title running down it and a white logo.
  panel(g, 0, 0, 9, VHS_H, '@', '%', '#')
  rect(g, 1, 2, 7, 1, '#')
  for (const [y, h] of [[6, 4], [11, 3], [15, 5], [21, 3], [25, 4]]) rect(g, 3, y, 3, h, '+')
  rect(g, 4, 7, 1, 2, 'O')
  rect(g, 4, 16, 1, 3, 'O')
  rect(g, 2, 33, 5, 1, '%')
  rect(g, 2, 42, 5, 5, '=')
  rect(g, 3, 43, 3, 3, '#')
  // 2: a black tape case, a white label with a red stripe.
  panel(g, 9, 0, 9, VHS_H, '9', '0', '9')
  rect(g, 10, 5, 7, 30, '=')
  rect(g, 10, 5, 7, 1, '-')
  rect(g, 11, 8, 5, 3, 'R')
  for (const y of [14, 17, 20, 23, 26, 29]) rect(g, 12, y, 3, 1, '-')
  rect(g, 13, 40, 2, 5, '0')
  // 3: a rental sleeve, white with an orange top band.
  panel(g, 18, 0, 9, VHS_H, '=', 'X', '-')
  rect(g, 19, 2, 7, 7, 'O')
  rect(g, 21, 4, 3, 3, '=')
  for (const [y, h] of [[13, 3], [18, 5], [25, 3]]) rect(g, 21, y, 3, h, '9')
  rect(g, 19, 41, 7, 6, 'B')
  rect(g, 20, 42, 5, 1, 'b')
  return done(g)
})()
/** The film's cover, seen on the left sleeve's side (column 0 is the back). */
export const VHS_COVER = (() => {
  const g = grid(20, VHS_H, '&')
  rect(g, 0, 0, 20, 10, '*')
  for (let c = 0; c < 20; c++) rect(g, c, 10 + ((c * 3) % 4), 1, 1, '*') // soft horizon of the sky
  rect(g, 2, 3, 16, 5, '+') // title block
  rect(g, 3, 4, 14, 1, 'O')
  rect(g, 3, 6, 9, 1, 'O')
  // Rolling green hills, a dark hill in front.
  for (let c = 0; c < 20; c++) {
    const hill = 30 - Math.round(4 * Math.sin((c + 3) / 3.2))
    rect(g, c, hill, 1, VHS_H - hill, '@')
    rect(g, c, hill, 1, 1, '%')
    const front = 38 - Math.round(3 * Math.sin((c + 9) / 2.6))
    rect(g, c, front, 1, VHS_H - front, '#')
  }
  rect(g, 11, 22, 3, 8, '9') // a small figure on the hill
  rect(g, 10, 24, 5, 3, '9')
  rect(g, 11, 23, 1, 1, '@')
  rect(g, 13, 23, 1, 1, '@')
  rect(g, 0, VHS_H - 4, 20, 4, '9') // credits band
  for (let c = 1; c < 19; c += 2) rect(g, c, VHS_H - 3, 1, 1, '-')
  return done(g)
})()
export const VHS_TOP = ['@@@@@@@@@999999999=========']

// ---- solitaire: a closed tuck box ----------------------------------------------------
export const CARDBOX_W = 24
export const CARDBOX_H = 34
export const CARD_BOX = (() => {
  const g = grid(CARDBOX_W, CARDBOX_H, 'B')
  for (let r = 0; r < CARDBOX_H; r++) for (let c = 0; c < CARDBOX_W; c++) if ((r + c) % 4 === 0 || (r - c + 400) % 4 === 0) g[r][c] = 'n'
  panel(g, 0, 0, CARDBOX_W, CARDBOX_H, 'B', 'b', 'j')
  rect(g, 2, 2, CARDBOX_W - 4, 1, 'X') // white border
  rect(g, 2, CARDBOX_H - 3, CARDBOX_W - 4, 1, 'X')
  rect(g, 2, 2, 1, CARDBOX_H - 4, 'X')
  rect(g, CARDBOX_W - 3, 2, 1, CARDBOX_H - 4, 'X')
  rect(g, 0, 6, CARDBOX_W, 1, 'j') // lid fold
  rect(g, 8, 3, 8, 3, 'j') // thumb notch
  // Central medallion with a spade.
  rect(g, 6, 12, 12, 13, 'X')
  rect(g, 7, 11, 10, 15, 'X')
  stamp(g, 8, 13, [
    '...KK...',
    '..KKKK..',
    '.KKKKKK.',
    'KKKKKKKK',
    'KKKKKKKK',
    '.KK.KK..',
    '...KK...',
    '..KKKK..',
  ])
  rect(g, 7, 22, 10, 1, 'R')
  return done(g)
})()
// ---- breakout / pong: Atari-style cartridges ------------------------------------------
export const CART_W = 28
export const CART_H = 34
export const cartridge = (label, trim) => {
  const g = grid(CART_W, CART_H, 'A')
  panel(g, 0, 0, CART_W, CART_H, 'A', 'H', 'a')
  for (let r = 2; r < 14; r += 2) { rect(g, 2, r, CART_W - 4, 1, 'a'); rect(g, 2, r + 1, CART_W - 4, 1, 'H') }
  rect(g, 2, 15, CART_W - 4, 17, trim)
  rect(g, 3, 16, CART_W - 6, 15, 'a')
  stamp(g, 3, 16, label)
  return done(g)
}
export const BREAKOUT_LABEL = [
  'RRRR.RRRR.RRRR.RRRR.RR',
  'OOOO.OOOO.OOOO.OOOO.OO',
  'YYYY.YYYY......YYYY.YY',
  'JJJJ.JJ...JJJJ.JJJJ.JJ',
  'bbbb.bbbb.bbbb...bb.bb',
  '......................',
  '..........X...........',
  '.........XXX..........',
  '..........X...........',
  '......................',
  '......................',
  '......................',
  '.......XXXXXXX........',
  '.......sssssss........',
  '......................',
]
export const PONG_LABEL = [
  '.X.X.....T.....XXX....',
  '.X.X.....T.......X....',
  '.XXX.....T.....XXX....',
  '...X.....T.....X......',
  '...X.....T.....XXX....',
  '.........T............',
  '.S.......T............',
  '.S.......T.......X....',
  '.S.......T............',
  '.S.......T..........S.',
  '.........T..........S.',
  '.........T..........S.',
  '.........T..........S.',
  'OOOOOOOOOOOOOOOOOOOOOO',
  '......................',
]

// ---- the packed sets -----------------------------------------------------
const FONT = {
  B: ['####.', '#...#', '#...#', '####.', '#...#', '#...#', '####.'],
  L: ['#....', '#....', '#....', '#....', '#....', '#....', '#####'],
  A: ['.###.', '#...#', '#...#', '#####', '#...#', '#...#', '#...#'],
  C: ['.####', '#....', '#....', '#....', '#....', '#....', '.####'],
  K: ['#...#', '#..#.', '#.#..', '##...', '#.#..', '#..#.', '#...#'],
  J: ['..###', '...#.', '...#.', '...#.', '...#.', '#..#.', '.##..'],
}
const write = (g, x, y, str, ch) =>
  [...str].forEach((c, i) => stamp(g, x + i * 6, y, FONT[c].map((r) => r.replaceAll('#', ch))))
/** A brass catch, 5x5. */
const CATCH = ['YYYY)', 'Y)))1', 'Y)1)1', 'Y)))1', ')1111']

// chess: the folding board, shut with the men inside and stood on its long edge
export const CHESSBOX_W = 72
export const CHESSBOX_H = 40
export const CHESSBOX = (() => {
  const g = grid(CHESSBOX_W, CHESSBOX_H, 'F')
  panel(g, 0, 0, CHESSBOX_W, CHESSBOX_H, 'F', 'M', 'I')
  rect(g, 3, 3, 66, 34, 'I')
  for (let r = 0; r < 4; r++) for (let c = 0; c < 8; c++) {
    const lightSq = (r + c) % 2 === 0
    rect(g, 4 + c * 8, 4 + r * 8, 8, 8, lightSq ? 'Q' : 'U')
    rect(g, 4 + c * 8, 11 + r * 8, 8, 1, lightSq ? '2' : '3')
    rect(g, 11 + c * 8, 4 + r * 8, 1, 8, lightSq ? '2' : '3')
  }
  return done(g)
})()
export const CHESSBOX_SIDE = ['3FFFFFFI3FFFFFI']
export const CHESSBOX_TOP = (() => {
  const g = grid(CHESSBOX_W, 5, '4')
  rect(g, 0, 2, CHESSBOX_W, 1, 'I')
  for (const x of [14, 53]) { rect(g, x, 1, 5, 2, 'Y'); rect(g, x, 3, 5, 1, ')') }
  return done(g)
})()

// mahjong: the tile case, shut, a red dragon, bamboo and circles on its label
export const CASE_W = 76
export const CASE_H = 26
export const CASE = (() => {
  const g = grid(CASE_W, CASE_H, '!')
  panel(g, 0, 0, CASE_W, CASE_H, '!', '<', '?')
  rect(g, 0, 8, CASE_W, 1, '?')
  for (const x of [0, CASE_W - 4]) for (const y of [0, CASE_H - 4]) { rect(g, x, y, 4, 4, 'Y'); rect(g, x, y + 3, 4, 1, ')') }
  stamp(g, 8, 6, CATCH)
  stamp(g, 63, 6, CATCH)
  rect(g, 17, 4, 42, 19, '?')
  rect(g, 18, 5, 40, 17, 'W')
  rect(g, 18, 21, 40, 1, 'w')
  stamp(g, 22, 7, ['....R....', '....R....', 'RRRRRRRRR', 'R...R...R', 'R...R...R', 'R...R...R', 'RRRRRRRRR', '....R....', '....R....', '....R....', '....R....', '....R....'])
  const stick = (ch, dk) => [ch + ch, ch + dk, ch + ch, ch + dk, dk + dk, ch + ch, ch + dk, ch + ch, ch + dk, ch + ch, dk + dk]
  stamp(g, 35, 8, stick('G', 'g')); stamp(g, 38, 8, stick('R', 'r')); stamp(g, 41, 8, stick('G', 'g'))
  const dot = (ch) => ['.' + ch + ch + ch + '.', ch + ch + ch + ch + ch, ch + ch + 'W' + ch + ch, ch + ch + ch + ch + ch, '.' + ch + ch + ch + '.']
  stamp(g, 46, 7, dot('B')); stamp(g, 52, 7, dot('G')); stamp(g, 46, 14, dot('G')); stamp(g, 52, 14, dot('B'))
  return done(g)
})()
export const CASE_SIDE = (() => {
  const g = grid(19, CASE_H, '?')
  rect(g, 0, 0, 19, 1, '!')
  rect(g, 0, 8, 19, 1, '1')
  rect(g, 4, 11, 10, 2, '1') // handle
  rect(g, 4, 11, 2, 5, '1')
  rect(g, 12, 11, 2, 5, '1')
  rect(g, 16, 0, 3, 4, ')')
  rect(g, 16, CASE_H - 4, 3, 4, ')')
  return done(g)
})()

// blackjack: the boxed set, lying flat
export const BJ_W = 74
export const BJ_H = 19
export const BJ_BOX = (() => {
  const g = grid(BJ_W, BJ_H, 'G')
  panel(g, 0, 0, BJ_W, BJ_H, 'G', 'h', 'g')
  rect(g, 0, 1, BJ_W, 1, 'Y')
  rect(g, 0, BJ_H - 2, BJ_W, 1, ')')
  stamp(g, 4, 4, ['...RXXXR...', '.RRRRRRRRR.', '.RRRRXRRRR.', 'XRRRXXXRRRX', 'XRRXXXXXRRX', 'XRRXXXXXRRX', 'XRRRRXRRRRX', '.RRRXXXRRR.', '.rRRRRRRRr.', '...rXXXr...'])
  write(g, 18, 7, 'BLACKJACK', 'g')
  write(g, 18, 6, 'BLACKJACK', 'Y')
  return done(g)
})()
export const BJ_SIDE = ['g', 'Y', ...Array(15).fill('g'), ')', 'g']
export const BJ_TOP = ['h']

// minesweeper: the mine, a round steel body with studs
export const MINE = (() => {
  const n = 27, c = 13, g = grid(n, n, '.')
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4
    for (let r = 8; r <= 12; r += 0.25) {
      const x = Math.round(c + Math.cos(a) * r), y = Math.round(c + Math.sin(a) * r)
      const ch = r > 11 ? 'S' : 's'
      g[y][x] = ch
      if (k % 2 === 0) g[y + (k % 4 === 0 ? 1 : 0)][x + (k % 4 === 0 ? 0 : 1)] = r > 11 ? 's' : 't'
      else if (r < 11.5) g[y][x + 1] = 't'
    }
  }
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    if (Math.hypot(x - c, y - c) > 8.6) continue
    const l = Math.hypot(x - c + 3, y - c + 3)
    g[y][x] = l < 3.5 ? 'i' : l < 7 ? 'D' : l < 10 ? 'd' : 'c'
  }
  stamp(g, 8, 8, ['.XX', 'XX.', 'X..'])
  for (const [x, y] of [[14, 12], [18, 15], [12, 18]]) stamp(g, x, y, ['Ss', 'st'])
  return done(g)
})()

// snake: the apple
export const APPLE = [
  '.........F..JJJ...',
  '.........FFJJJJG..',
  '........3F.JJGG...',
  '........3F.GG.....',
  '...RRRR.3F.RRRR...',
  '..R5555RrrRRRRRR..',
  '.R55555RRRRRRRRRR.',
  '.R5XX55RRRRRRRRRr.',
  'R55X555RRRRRRRRRRr',
  'R55555RRRRRRRRRRRr',
  'R5555RRRRRRRRRRRRr',
  'RR55RRRRRRRRRRRRrr',
  'RRRRRRRRRRRRRRRRrr',
  '.RRRRRRRRRRRRRRrr.',
  '.RRRRRRRRRRRRRRrr.',
  '..RRRRRRRRRRRrrr..',
  '..rRRRRRRRRRrrrr..',
  '...rRRRrrRRrrrr...',
  '....rrr..rrrr.....',
]

const hex = (h) => [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
export const RGB = Object.fromEntries(Object.entries(PALETTE).map(([k, h]) => [k, hex(h)]))
