import assert from 'node:assert/strict'
import { test } from 'node:test'
import { anyCounting, addMore, clock, isDone, pauseTimer, remaining, resumeTimer, shouldRing, startTimer } from './timers'

const MIN = 60_000
const T0 = 1_000_000_000
const make = (seconds: number, extra?: number) =>
  startTimer({ slug: 'bread', label: 'Bake', time: { text: 'x', seconds, extra } }, T0, 't1')

test('startTimer ends after the time', () => {
  const t = make(600)
  assert.equal(t.endsAt, T0 + 10 * MIN)
  assert.equal(remaining(t, T0), 10 * MIN)
  assert.equal(t.id, 't1')
})

test('pause keeps what was left, resume counts it from then', () => {
  const t = make(600)
  const paused = pauseTimer(t, T0 + 6 * MIN)
  assert.equal(remaining(paused, T0 + 16 * MIN), 4 * MIN)
  assert.equal(isDone(paused, T0 + 99 * MIN), false)
  const resumed = resumeTimer(paused, T0 + 16 * MIN)
  assert.equal(remaining(resumed, T0 + 16 * MIN), 4 * MIN)
  assert.equal(remaining(resumed, T0 + 18 * MIN), 2 * MIN)
  assert.equal(resumed.left, undefined)
})

test('read an hour after the end: zero, done, and no ring', () => {
  const t = make(600)
  const later = T0 + 70 * MIN
  assert.equal(remaining(t, later), 0)
  assert.equal(isDone(t, later), true)
  assert.equal(shouldRing(t, later), false)
})

test('rings only in the 90 seconds after the end', () => {
  const t = make(600)
  assert.equal(shouldRing(t, T0 + 9 * MIN), false)
  assert.equal(shouldRing(t, T0 + 10 * MIN), true)
  assert.equal(shouldRing(t, T0 + 11 * MIN), true)
  assert.equal(shouldRing(t, T0 + 11 * MIN + 30_000), true)
  assert.equal(shouldRing(t, T0 + 11 * MIN + 30_001), false)
})

test('addMore uses the range extra once, then a minute', () => {
  const t = make(3600, 1800)
  const a = addMore(t, T0 + 3600_000)
  assert.equal(remaining(a, T0 + 3600_000), 30 * MIN)
  assert.equal(a.extra, undefined)
  const b = addMore(a, T0 + 3600_000 + 30 * MIN)
  assert.equal(remaining(b, T0 + 3600_000 + 30 * MIN), MIN)
})

test('clock', () => {
  assert.equal(clock(4 * MIN + 5000), '4:05')
  assert.equal(clock(90 * MIN), '1:30:00')
  assert.equal(clock(0), '0:00')
  assert.equal(clock(-5), '0:00')
  assert.equal(clock(1), '0:01')
  assert.equal(clock(59_001), '1:00')
})

test('only a running timer that has not ended needs the clock to tick', () => {
  const t = { id: 'a', slug: 'bread', label: 'Bake', endsAt: 1000 }
  assert.equal(anyCounting([], 0), false)
  assert.equal(anyCounting([t], 999), true)
  assert.equal(anyCounting([t], 1000), false)
  assert.equal(anyCounting([{ ...t, left: 500 }], 0), false)
  assert.equal(anyCounting([t, { ...t, id: 'b', endsAt: 2000 }], 1500), true)
})
