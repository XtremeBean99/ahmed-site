/**
 * Gurtle flies to the pie (RoomGurtle, drawn by TurtleFlight). The smell of the pie on
 * the windowsill beckons him; he strains out two tiny wings, floats up after it, loses his
 * nerve halfway, burns his mouth, loses the wings and bounces off the bed back to the rug.
 * Everything is a function of the ms since the start. Positions are the sprite's top-left
 * in stage px (92x64), kept on the art's 2 px grid.
 */
import { TURTLE_RECT } from './objects'
import type { Point } from './cat-feeding'

/** When each beat starts, in ms. */
export const FLIGHT = {
  alert: 1200, // the scent reaches him
  turn: 1650, // round to face the window, nose up
  strain: 2250,
  pop: 2950, // wings
  lift: 3300,
  sag: 4700, // remembers he is a turtle
  recover: 5050,
  cruise: 5600,
  hover: 6700,
  lean: 7450,
  chomp: 7700,
  yelp: 7950,
  burst: 8450, // no more wings
  drop: 9000,
  bed: 9400,
  rug: 10150,
  flip: 11550,
  end: 11900,
} as const
export const FLIGHT_MS = FLIGHT.end

export const FLIGHT_SPRITES = [
  'idle', 'alert', 'sniff', 'strain', 'fly-1', 'fly-2', 'fly-3', 'panic-1', 'panic-2', 'chomp', 'yelp', 'shock',
] as const
export type FlightSprite = (typeof FLIGHT_SPRITES)[number]

export interface FlightPose {
  at: Point
  sprite: FlightSprite
  facingRight: boolean
  /** Degrees clockwise about the sprite's centre. */
  rotate: number
  done: boolean
}

/** His nose in the sprite when he faces right. */
export const NOSE: Point = { x: 82, y: 36 }

const RUG: Point = { x: TURTLE_RECT.x, y: TURTLE_RECT.y }
const HALFWAY: Point = { x: 930, y: 520 }
const SAGGED: Point = { x: 946, y: 572 }
const RECOVERED: Point = { x: 972, y: 476 }
const HOVER: Point = { x: 1116, y: 318 }
const BITE: Point = { x: 1128, y: 340 }
const OUCH: Point = { x: 1100, y: 306 }
/** The blanket, clear of every place the cat sleeps. */
const BED: Point = { x: 1044, y: 516 }
/** On his back the shell, not the feet, rests on the rug. */
const ON_SHELL: Point = { x: RUG.x, y: RUG.y + 14 }

const snap = (v: number) => Math.round(v / 2) * 2 || 0
const mix = (a: Point, b: Point, k: number, lift = 0): Point => ({
  x: snap(a.x + (b.x - a.x) * k),
  y: snap(a.y + (b.y - a.y) * k - lift * 4 * k * (1 - k)),
})
const ease = (k: number) => k * k * (3 - 2 * k)
const bob = (p: Point, t: number, size: number): Point => ({ x: p.x, y: snap(p.y + Math.sin(t / 130) * size) })

const FLY = ['fly-1', 'fly-2', 'fly-3', 'fly-2'] as const
const FLY_MS = 100
const PANIC_MS = 60
const fly = (t: number): FlightSprite => FLY[Math.floor(t / FLY_MS) % FLY.length]
const panic = (t: number): FlightSprite => (Math.floor(t / PANIC_MS) % 2 ? 'panic-2' : 'panic-1')

/** Where he is and how he looks `t` ms in. */
export function flightPose(t: number): FlightPose {
  const F = FLIGHT
  const pose = (at: Point, sprite: FlightSprite, rotate = 0, facingRight = true): FlightPose => ({ at, sprite, rotate, facingRight, done: false })
  const part = (from: number, to: number) => Math.max(0, (t - from) / (to - from))

  if (t >= F.end) return { ...pose(RUG, 'idle', 0, false), done: true }
  if (t < F.alert) return pose(RUG, 'idle', 0, false)
  if (t < F.turn) return pose(RUG, 'alert', 0, false)
  if (t < F.strain) return pose(bob(RUG, t, 1.4), 'sniff')
  if (t < F.pop) return pose({ x: RUG.x + (Math.floor(t / 45) % 2 ? 2 : -2), y: RUG.y }, 'strain')
  if (t < F.lift) return pose(mix(RUG, RUG, part(F.pop, F.lift), 18), 'panic-1')
  if (t < F.sag) {
    const k = part(F.lift, F.sag)
    return pose(bob(mix(RUG, HALFWAY, ease(k)), t - F.lift, 5 * Math.min(1, k * 4, (1 - k) * 4)), fly(t))
  }
  if (t < F.recover) return pose(mix(HALFWAY, SAGGED, part(F.sag, F.recover) ** 2), 'panic-1')
  if (t < F.cruise) return pose(mix(SAGGED, RECOVERED, ease(part(F.recover, F.cruise))), panic(t))
  if (t < F.hover) return pose(mix(RECOVERED, HOVER, ease(part(F.cruise, F.hover))), fly(t))
  if (t < F.lean) return pose(bob(HOVER, t - F.hover, 3), fly(t))
  if (t < F.chomp) return pose(mix(HOVER, BITE, ease(part(F.lean, F.chomp))), 'chomp')
  if (t < F.yelp) return pose(BITE, 'chomp')
  if (t < F.burst) return pose(mix(BITE, OUCH, Math.min(1, part(F.yelp, F.yelp + 160))), 'yelp')
  // The wings have gone and he has not noticed yet.
  if (t < F.drop) return pose(OUCH, 'shock')
  if (t < F.bed) return pose(mix(OUCH, BED, part(F.drop, F.bed) ** 2), 'shock')
  if (t < F.rug) {
    // Quarter turns only, so the pixels stay square: one and a half somersaults, ending on his back.
    const k = part(F.bed, F.rug)
    return pose(mix(BED, ON_SHELL, k, 70), 'shock', -90 * Math.min(6, Math.floor(k * 7)))
  }
  if (t < F.flip) {
    const k = part(F.rug, F.flip)
    const legs = Math.floor(t / 110) % 2 ? 'alert' : 'shock'
    return pose(ON_SHELL, legs, 180 + Math.round(Math.sin(k * Math.PI * 6) * 22 * (1 - k)))
  }
  const k = part(F.flip, F.end)
  return pose(mix(ON_SHELL, RUG, k, 22), 'idle', k < 0.35 ? 180 : k < 0.7 ? 90 : 0, false)
}

/** The scent hand's sprite. */
export const SCENT_HAND = { w: 60, h: 24 } as const
/** `tip` is its fingertip, on the sprite's left, in stage px. */
export interface Scent { tip: Point; opacity: number; beckon: boolean }
/** Where the smell comes off the pie. */
export const PIE_TOP: Point = { x: 1216, y: 358 }

const HAND: readonly [number, Point][] = [
  [0, { x: 1176, y: 350 }],
  [FLIGHT.alert, { x: 812, y: 688 }],
  [FLIGHT.turn, { x: 812, y: 688 }],
  [FLIGHT.strain, { x: 880, y: 694 }],
  [FLIGHT.lift, { x: 880, y: 694 }],
  [FLIGHT.sag, { x: 1058, y: 520 }],
  [FLIGHT.cruise, { x: 1080, y: 470 }],
  [FLIGHT.hover, { x: 1206, y: 344 }],
]

/** The beckoning smell, or null once he has reached the pie. */
export function scentAt(t: number): Scent | null {
  if (t < 0 || t >= FLIGHT.hover) return null
  const i = HAND.findIndex(([at]) => at > t)
  const [t0, a] = HAND[i - 1]
  const [t1, b] = HAND[i]
  return {
    tip: bob(mix(a, b, ease((t - t0) / (t1 - t0))), t, 3),
    opacity: Math.min(1, t / 300, (FLIGHT.hover - t) / 500),
    beckon: t > FLIGHT.alert && Math.floor(t / 190) % 2 === 1,
  }
}

/** Stage px between the puffs of the trail: close enough to overlap into a ribbon. */
const TRAIL_STEP = 7

/** Square puffs from the pie to the hand's wrist, wavering like steam. */
export function trailAt(t: number): { x: number; y: number; size: number }[] {
  const scent = scentAt(t)
  if (!scent) return []
  const dx = scent.tip.x + SCENT_HAND.w - PIE_TOP.x
  const dy = scent.tip.y - PIE_TOP.y
  const n = Math.floor(Math.hypot(dx, dy) / TRAIL_STEP)
  return Array.from({ length: n }, (_, i) => {
    const k = (i + 0.5) / n
    // Pinned at both ends, so it never comes loose from the pie or the hand.
    const sway = Math.sin(i * 0.26 - t / 220) * 12 * Math.sin(Math.PI * k)
    return { x: snap(PIE_TOP.x + dx * k + sway), y: snap(PIE_TOP.y + dy * k + sway), size: 6 + 2 * Math.round(1 + Math.sin(i * 0.5 - t / 160)) }
  })
}

export interface Feather { at: Point; rotate: number; opacity: number }
const FEATHER_MS = 2600
/** Launch velocities in px per second. */
const FEATHERS = [[-150, -90], [-95, -170], [-40, -120], [10, -190], [55, -110], [105, -160], [150, -70], [-10, -60]] as const

/** The burst: flung out, then rocking down. */
export function feathersAt(t: number): Feather[] {
  const age = t - FLIGHT.burst
  if (age < 0 || age >= FEATHER_MS) return []
  const s = age / 1000
  const slow = (1 - Math.exp(-3 * s)) / 3 // air drag
  return FEATHERS.map(([vx, vy], i) => ({
    at: { x: snap(OUCH.x + 34 + vx * slow + Math.sin(s * 4 + i) * 10 * Math.min(1, s)), y: snap(OUCH.y + 22 + vy * slow + 55 * s * Math.min(1, s)) },
    rotate: 90 * (i % 4),
    opacity: Math.min(1, (FEATHER_MS - age) / 700),
  }))
}

export interface FlightCue { at: number; tone: 'flap' | 'pop' | 'bonk' | 'blip'; pitch: number }
const every = (from: number, to: number, step: number, pitch: number): FlightCue[] =>
  Array.from({ length: Math.ceil((to - from) / step) }, (_, i) => ({ at: from + i * step, tone: 'flap', pitch }))

export const FLIGHT_CUES: readonly FlightCue[] = [
  { at: FLIGHT.alert, tone: 'blip', pitch: 1.6 },
  { at: FLIGHT.pop, tone: 'pop', pitch: 1 },
  ...every(FLIGHT.lift, FLIGHT.sag, FLY_MS * 4, 1),
  ...every(FLIGHT.recover, FLIGHT.cruise, PANIC_MS * 2, 1.5),
  ...every(FLIGHT.cruise, FLIGHT.lean, FLY_MS * 4, 1),
  { at: FLIGHT.yelp, tone: 'blip', pitch: 2.4 },
  { at: FLIGHT.burst, tone: 'pop', pitch: 0.8 },
  { at: FLIGHT.bed, tone: 'pop', pitch: 0.45 },
  { at: FLIGHT.rug, tone: 'bonk', pitch: 1 },
]

/** A cue later than this is dropped: a tab in the background ticks once a second. */
const LATE_MS = 250

/** The sounds due after `from`, up to and including `to`. */
export const cuesBetween = (from: number, to: number): FlightCue[] =>
  FLIGHT_CUES.filter((c) => c.at > from && c.at <= to && c.at > to - LATE_MS)
