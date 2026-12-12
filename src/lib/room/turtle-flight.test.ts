import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { ROOM_OBJECTS, TURTLE_RECT } from './objects'
import { FLIGHT, FLIGHT_CUES, FLIGHT_MS, FLIGHT_SPRITES, NOSE, PIE_TOP, SCENT_HAND, cuesBetween, feathersAt, flightPose, scentAt, trailAt } from './turtle-flight'

const ticks = Array.from({ length: Math.ceil(FLIGHT_MS / 40) + 1 }, (_, i) => i * 40)
const winged = (sprite: string) => /^(fly|panic|chomp|yelp)/.test(sprite)

test('he starts and ends on the rug, upright and facing into the room', () => {
  for (const pose of [flightPose(0), flightPose(FLIGHT_MS), flightPose(FLIGHT_MS + 5000)]) {
    assert.deepEqual(pose.at, { x: TURTLE_RECT.x, y: TURTLE_RECT.y })
    assert.equal(pose.facingRight, false)
    assert.equal(pose.rotate, 0)
    assert.equal(pose.sprite, 'idle')
  }
  assert.equal(flightPose(FLIGHT_MS - 1).done, false)
  assert.equal(flightPose(FLIGHT_MS).done, true)
})

test('he never jumps between ticks or leaves the stage', () => {
  let last = flightPose(0).at
  for (const t of ticks) {
    const { at } = flightPose(t)
    assert.ok(Math.hypot(at.x - last.x, at.y - last.y) <= 48, `jump at ${t} ms`)
    assert.ok(at.x >= 0 && at.x + TURTLE_RECT.w <= 1408 && at.y >= 0 && at.y + TURTLE_RECT.h <= 780, `off stage at ${t} ms`)
    assert.equal(at.x % 2, 0)
    assert.equal(at.y % 2, 0)
    last = at
  }
})

test('he has wings from the pop until the burst, and never in between loses them', () => {
  for (const t of ticks) assert.equal(winged(flightPose(t).sprite), t >= FLIGHT.pop && t < FLIGHT.burst, `${t} ms`)
})

test('his nose is in the pie when he bites', () => {
  const pie = ROOM_OBJECTS.find((o) => o.id === 'pie')!
  const { at, facingRight } = flightPose((FLIGHT.chomp + FLIGHT.yelp) / 2)
  assert.equal(facingRight, true)
  const nose = { x: at.x + NOSE.x, y: at.y + NOSE.y }
  assert.ok(nose.x > pie.x && nose.x < pie.x + pie.w && nose.y > pie.y && nose.y < pie.y + pie.h, JSON.stringify(nose))
})

test('he lands on his shell and rocks', () => {
  const mid = flightPose((FLIGHT.rug + FLIGHT.flip) / 2)
  assert.ok(Math.abs(mid.rotate - 180) < 30)
})

test('the scent is gone before he reaches the pie, feathers only after the burst', () => {
  assert.ok(scentAt(FLIGHT.alert)!.opacity > 0.9)
  assert.equal(scentAt(FLIGHT.hover), null)
  assert.equal(feathersAt(FLIGHT.burst - 1).length, 0)
  assert.ok(feathersAt(FLIGHT.burst + 100).length > 4)
  assert.equal(feathersAt(FLIGHT_MS).length, 0)
})

test('the ribbon of scent joins the pie to the hand', () => {
  for (const t of ticks.filter((t) => t > 300 && t < FLIGHT.sag)) {
    const trail = trailAt(t)
    const last = trail[trail.length - 1]
    const { tip } = scentAt(t)!
    assert.ok(Math.hypot(trail[0].x - PIE_TOP.x, trail[0].y - PIE_TOP.y) <= 12, `pie end at ${t} ms`)
    assert.ok(Math.hypot(last.x - tip.x - SCENT_HAND.w, last.y - tip.y) <= 12, `hand end at ${t} ms`)
  }
})

test('each cue plays once over a whole flight', () => {
  const heard = ticks.slice(1).flatMap((t) => cuesBetween(t - 40, t))
  assert.equal(heard.length, FLIGHT_CUES.length)
  assert.ok(heard.some((c) => c.tone === 'bonk'))
})

test('cues missed in a throttled tab are dropped, not played in a burst', () => {
  const late = cuesBetween(0, FLIGHT_MS - 40)
  assert.ok(late.every((c) => c.at > FLIGHT_MS - 40 - 250))
})

test('every sprite exists for both looks in every light', () => {
  for (const look of ['gurtle', 'jurtle']) for (const s of FLIGHT_SPRITES) for (const dir of ['', 'lighting/dawn/', 'lighting/day/', 'lighting/night/']) {
    assert.ok(existsSync(`public/room/${dir}turtle-${look}-${s}.png`), `${dir}${look}-${s}`)
  }
})
