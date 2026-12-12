import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { Timer } from '../recipes/timers'
import { decideRings, dishOf, faceText, nextEnding, pickShown, ringKey } from './kitchen-timer'

const MIN = 60_000
const NOW = 1_000_000_000
const timer = (id: string, endsAt: number, extra: Partial<Timer> = {}): Timer => ({ id, slug: 'shakshuka', label: 'Shakshuka, Method, Step 3', endsAt, ...extra })
const none = new Set<string>()
const open = { visibleSince: NOW - MIN }

test('dishOf keeps the dish, which leads the saved label', () => {
  assert.equal(dishOf('Shakshuka, Method, Step 3'), 'Shakshuka')
  assert.equal(dishOf('Pizza'), 'Pizza')
  assert.equal(dishOf(''), '')
})

test('faceText rounds minutes up, shows 0 when done, then hours, then 99', () => {
  assert.equal(faceText(timer('a', NOW + 61_000), NOW), '2')
  assert.equal(faceText(timer('a', NOW + MIN), NOW), '1')
  assert.equal(faceText(timer('a', NOW + 1), NOW), '1')
  assert.equal(faceText(timer('a', NOW), NOW), '0')
  assert.equal(faceText(timer('a', NOW - 5 * MIN), NOW), '0')
  assert.equal(faceText(timer('a', NOW + 99 * MIN), NOW), '99')
  assert.equal(faceText(timer('a', NOW + 100 * MIN), NOW), '2h')
  assert.equal(faceText(timer('a', NOW + 120 * MIN), NOW), '2h')
  assert.equal(faceText(timer('a', NOW + 9 * 60 * MIN), NOW), '9h')
  assert.equal(faceText(timer('a', NOW + 10 * 60 * MIN), NOW), '99')
  assert.equal(faceText(timer('a', NOW + 500 * 60 * MIN), NOW), '99')
})

test('faceText of a paused timer is what it has left, whatever the clock says', () => {
  const paused = timer('a', NOW - 10 * MIN, { left: 7 * MIN })
  assert.equal(faceText(paused, NOW), '7')
  assert.equal(faceText(paused, NOW + 999 * MIN), '7')
})

test('pickShown: nothing, a done timer, else the next to end, else the paused one with least left', () => {
  assert.equal(pickShown([], NOW), null)
  const soon = timer('soon', NOW + 5 * MIN)
  const later = timer('later', NOW + 30 * MIN)
  const done = timer('done', NOW - MIN)
  assert.equal(pickShown([later, soon], NOW)?.id, 'soon')
  assert.equal(pickShown([later, done, soon], NOW)?.id, 'done')
  const p1 = timer('p1', NOW, { left: 9 * MIN })
  const p2 = timer('p2', NOW, { left: 4 * MIN })
  assert.equal(pickShown([p1, p2], NOW)?.id, 'p2')
  // A running timer beats paused ones, even if a paused one has less left.
  assert.equal(pickShown([p2, later], NOW)?.id, 'later')
  // A paused timer is never "done", however old its endsAt.
  assert.equal(pickShown([p2, later], NOW + 999 * MIN)?.id, 'later')
})

test('nextEnding is the soonest end among running timers, null when none count down', () => {
  assert.equal(nextEnding([], NOW), null)
  assert.equal(nextEnding([timer('p', NOW + MIN, { left: MIN }), timer('d', NOW - 1)], NOW), null)
  assert.equal(nextEnding([timer('a', NOW + 9 * MIN), timer('b', NOW + 2 * MIN)], NOW), NOW + 2 * MIN)
})

test('a timer that ends while the room is open rings once', () => {
  const t = timer('a', NOW - 1000)
  const first = decideRings([t], NOW, none, open)
  assert.deepEqual(first.ring.map((x) => x.id), ['a'])
  // The same timer seen again (re-render, storage event, view change) stays quiet.
  const again = decideRings([t], NOW + 2000, first.seen, open)
  assert.deepEqual(again.ring, [])
  const stillAgain = decideRings([{ ...t }], NOW + 5000, again.seen, open)
  assert.deepEqual(stillAgain.ring, [])
})

test('a timer still counting does not ring', () => {
  assert.deepEqual(decideRings([timer('a', NOW + MIN)], NOW, none, open).ring, [])
})

test('"one more minute" on the same timer can ring again when it ends again', () => {
  const t = timer('a', NOW - 1000)
  const first = decideRings([t], NOW, none, open)
  const extended = { ...t, endsAt: NOW + MIN } // same id, new end
  const mid = decideRings([extended], NOW + 1000, first.seen, open)
  assert.deepEqual(mid.ring, [])
  const second = decideRings([extended], NOW + MIN + 500, mid.seen, open)
  assert.deepEqual(second.ring.map((x) => x.id), ['a'])
})

test('timers already done when the room opens show but make no sound', () => {
  const fresh = timer('fresh', NOW - 10_000)
  const old = timer('old', NOW - 60 * MIN)
  const start = decideRings([fresh, old], NOW, none, { visibleSince: NOW })
  assert.deepEqual(start.ring, [])
  // And they stay quiet afterwards.
  assert.deepEqual(decideRings([fresh, old], NOW + 1000, start.seen, open).ring, [])
})

test('a timer finished long ago, met later, is quiet even when not first', () => {
  assert.deepEqual(decideRings([timer('old', NOW - 10 * MIN)], NOW, none, { visibleSince: NOW - 60 * MIN }).ring, [])
})

test('a hidden tab stays quiet and does not ring on return', () => {
  const t = timer('a', NOW - 1000)
  const hidden = decideRings([t], NOW, none, { visibleSince: null })
  assert.deepEqual(hidden.ring, [])
  assert.deepEqual(decideRings([t], NOW + 5000, hidden.seen, open).ring, [])
})

test('a page frozen past the end stays quiet on return: the room was not in front', () => {
  // The last look was visible and counting; then the tab froze or was hidden without a check running.
  // The first look after is the visibilitychange to visible, and that is when visibleSince restarts.
  const t = timer('a', NOW + MIN)
  const before = decideRings([t], NOW, none, { visibleSince: NOW })
  const back = NOW + MIN + 20_000
  const r = decideRings([t], back, before.seen, { visibleSince: back })
  assert.deepEqual(r.ring, [])
  assert.ok(r.seen.has(ringKey(t)))
})

test('the next timer to end after the return rings', () => {
  const back = NOW + 5 * MIN
  const later = timer('later', back + 30_000)
  assert.deepEqual(decideRings([later], back + 31_000, none, { visibleSince: back }).ring.map((x) => x.id), ['later'])
})

test('a timer extended in another tab while the room was hidden rings when it ends in view', () => {
  const t = timer('a', NOW + MIN)
  const hiddenFrom = NOW + 10_000
  // Hidden: the end passes unseen. Another tab then adds a minute (same id, new end), and the room returns.
  const back = NOW + 2 * MIN
  const extended = { ...t, endsAt: back + MIN }
  const mid = decideRings([extended], back + 1000, none, { visibleSince: back })
  assert.deepEqual(mid.ring, [])
  assert.deepEqual(decideRings([extended], back + MIN + 500, mid.seen, { visibleSince: back }).ring.map((x) => x.id), ['a'])
  assert.ok(hiddenFrom < back)
})

test('paused timers never ring', () => {
  const p = timer('p', NOW - 5 * MIN, { left: 3 * MIN })
  assert.deepEqual(decideRings([p], NOW, none, open).ring, [])
})

test('two timers ending together both ring, each once', () => {
  const a = timer('a', NOW - 500)
  const b = timer('b', NOW - 800)
  const r = decideRings([a, b], NOW, none, open)
  assert.deepEqual(r.ring.map((x) => x.id).sort(), ['a', 'b'])
  assert.deepEqual(decideRings([a, b], NOW + 1000, r.seen, open).ring, [])
})

test('removed timers leave the seen set, so it cannot grow', () => {
  const a = timer('a', NOW - 500)
  const r = decideRings([a], NOW, none, open)
  assert.ok(r.seen.has(ringKey(a)))
  assert.equal(decideRings([], NOW + 1000, r.seen, open).seen.size, 0)
})
