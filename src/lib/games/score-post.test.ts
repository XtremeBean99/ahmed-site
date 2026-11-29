import { test } from 'node:test'
import assert from 'node:assert/strict'
import { AUTO_KEY, NAME_KEY, countsAsNewBest, createScorePoster } from './score-post'
import { BEST_KEYS } from './storage'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

/** A poster over in-memory storage and a fetch that records what it is sent. */
function rig(stored: Record<string, unknown> = {}) {
  const store = new Map<string, unknown>(Object.entries(stored))
  const bests = new Map<string, number>()
  const calls: { url: string; body: unknown }[] = []
  let respond: () => Response = () => json({ success: true, rank: 3 })
  const poster = createScorePoster({
    read: (key) => store.get(key),
    write: (key, value) => { store.set(key, value) },
    best: (key) => bests.get(key) ?? 0,
    fetch: (async (url: unknown, init?: RequestInit) => {
      calls.push({ url: String(url), body: JSON.parse(String(init?.body)) })
      return respond()
    }) as typeof fetch,
  })
  return { poster, store, bests, calls, reply: (r: () => Response) => { respond = r } }
}

const on = { [AUTO_KEY]: 'on', [NAME_KEY]: 'Sam' }

test('countsAsNewBest follows each game\'s direction and range', () => {
  assert.equal(countsAsNewBest('snake', 5, 3), true)
  assert.equal(countsAsNewBest('snake', 3, 3), false)
  assert.equal(countsAsNewBest('minesweeper', 40, 0), true)
  assert.equal(countsAsNewBest('minesweeper', 40, 50), true)
  assert.equal(countsAsNewBest('minesweeper', 60, 50), false)
  assert.equal(countsAsNewBest('minesweeper', 2, 0), false)
})

test('a Blackjack best at or below the starting stake does not count', () => {
  assert.equal(countsAsNewBest('blackjack', 950, 0), false)
  assert.equal(countsAsNewBest('blackjack', 1000, 0), false)
  assert.equal(countsAsNewBest('blackjack', 1100, 0), true)
})

test('checkRun offers only a best that beat the one at the start of the run', () => {
  const { poster, bests } = rig()
  bests.set(BEST_KEYS.snake, 4)
  poster.checkRun('snake')
  assert.equal(poster.snapshot().prompt, null)

  poster.markStart('snake')
  poster.checkRun('snake')
  assert.equal(poster.snapshot().prompt, null)

  bests.set(BEST_KEYS.snake, 9)
  poster.checkRun('snake')
  assert.deepEqual(poster.snapshot().prompt, { game: 'snake', score: 9 })

  poster.notNow()
  poster.checkRun('snake')
  assert.equal(poster.snapshot().prompt, null)
})

test('the first best prompts and sends nothing', async () => {
  const { poster, calls } = rig()
  await poster.offer({ game: 'snake', score: 12 })
  assert.deepEqual(poster.snapshot().prompt, { game: 'snake', score: 12 })
  assert.equal(calls.length, 0)
})

test('submitting a name posts, remembers it and turns auto-posting on', async () => {
  const { poster, calls, store } = rig()
  await poster.offer({ game: 'snake', score: 12 })
  assert.deepEqual(await poster.submit(' Sam ', ''), { ok: true, error: null })
  assert.deepEqual(calls, [{ url: '/api/highscores', body: { game: 'snake', name: 'Sam', score: 12, website: '' } }])
  assert.equal(store.get(NAME_KEY), 'Sam')
  assert.equal(store.get(AUTO_KEY), 'on')
  const { prompt, notice, auto, name } = poster.snapshot()
  assert.equal(prompt, null)
  assert.equal(auto, 'on')
  assert.equal(name, 'Sam')
  assert.deepEqual([notice?.ok, notice?.name, notice?.rank], [true, 'Sam', 3])
})

test('a failed submit keeps the prompt and publishes nothing later', async () => {
  const { poster, store, reply } = rig()
  await poster.offer({ game: 'snake', score: 12 })

  reply(() => json({ error: 'Name rejected.' }, 400))
  assert.deepEqual(await poster.submit('Sam', ''), { ok: false, error: 'Name rejected.' })

  reply(() => { throw new Error('offline') })
  assert.deepEqual(await poster.submit('Sam', ''), { ok: false, error: null })

  reply(() => new Response('<html>busy</html>', { status: 429 }))
  assert.deepEqual(await poster.submit('Sam', ''), { ok: false, error: null })

  assert.deepEqual(poster.snapshot().prompt, { game: 'snake', score: 12 })
  assert.equal(poster.snapshot().auto, 'ask')
  assert.equal(store.has(NAME_KEY), false)
})

test('a blank name is never sent', async () => {
  const { poster, calls } = rig()
  await poster.offer({ game: 'snake', score: 12 })
  assert.equal((await poster.submit('   ', '')).ok, false)
  assert.equal(calls.length, 0)
})

test('with auto-posting on, a new best posts at once', async () => {
  const { poster, calls, reply } = rig(on)
  await poster.offer({ game: 'typing', score: 80 })
  assert.equal(poster.snapshot().prompt, null)
  assert.deepEqual(calls[0].body, { game: 'typing', name: 'Sam', score: 80, website: '' })
  assert.equal(poster.snapshot().notice?.rank, 3)

  reply(() => json({ success: true }))
  await poster.offer({ game: 'typing', score: 81 })
  assert.deepEqual([poster.snapshot().notice?.ok, poster.snapshot().notice?.rank], [true, null])

  reply(() => json({ error: 'Could not save right now.' }, 500))
  await poster.offer({ game: 'typing', score: 82 })
  assert.equal(poster.snapshot().notice?.ok, false)
})

test('auto-posting without a usable name asks again; off stays quiet', async () => {
  for (const name of ['   ', 123, undefined]) {
    const { poster, calls } = rig({ [AUTO_KEY]: 'on', [NAME_KEY]: name })
    await poster.offer({ game: 'snake', score: 12 })
    assert.notEqual(poster.snapshot().prompt, null)
    assert.equal(calls.length, 0)
  }
  const { poster, calls } = rig({ [AUTO_KEY]: 'off', [NAME_KEY]: 'Sam' })
  await poster.offer({ game: 'snake', score: 12 })
  assert.equal(poster.snapshot().prompt, null)
  assert.equal(calls.length, 0)
})

test('"not now" asks next time, "off" does not', async () => {
  const { poster, store } = rig()
  await poster.offer({ game: 'snake', score: 12 })
  poster.notNow()
  assert.equal(poster.snapshot().prompt, null)
  await poster.offer({ game: 'snake', score: 13 })
  assert.notEqual(poster.snapshot().prompt, null)

  poster.setAuto('off')
  assert.equal(poster.snapshot().prompt, null)
  assert.equal(store.get(AUTO_KEY), 'off')
  await poster.offer({ game: 'snake', score: 14 })
  assert.equal(poster.snapshot().prompt, null)
})

test('a daily time goes to the daily board with its date', async () => {
  const { poster, calls } = rig(on)
  await poster.offer({ game: 'minesweeper', score: 41, date: '2026-11-29' })
  assert.deepEqual(calls, [{
    url: '/api/highscores/daily',
    body: { game: 'minesweeper', date: '2026-11-29', name: 'Sam', score: 41, website: '' },
  }])
})

test('a better score replaces the one waiting, and one submit posts every board', async () => {
  const { poster, calls } = rig()
  await poster.offer({ game: 'snake', score: 5 })
  await poster.offer({ game: 'snake', score: 9 })
  assert.deepEqual(poster.snapshot().prompt, { game: 'snake', score: 9 })
  await poster.offer({ game: 'typing', score: 60 })
  await poster.submit('Sam', '')
  assert.deepEqual(calls.map((c) => (c.body as { game: string; score: number })).map((b) => [b.game, b.score]), [['snake', 9], ['typing', 60]])
})

test('the snapshot is stable until something changes, and listeners hear changes', async () => {
  const { poster } = rig()
  const first = poster.snapshot()
  assert.equal(poster.snapshot(), first)
  let heard = 0
  const stop = poster.subscribe(() => { heard++ })
  await poster.offer({ game: 'snake', score: 12 })
  assert.equal(heard, 1)
  assert.notEqual(poster.snapshot(), first)
  stop()
  poster.notNow()
  assert.equal(heard, 1)
})

test('clearing an old notice leaves a newer one up', async () => {
  const { poster } = rig(on)
  await poster.offer({ game: 'snake', score: 12 })
  const old = poster.snapshot().notice!.id
  await poster.offer({ game: 'snake', score: 13 })
  poster.clearNotice(old)
  assert.notEqual(poster.snapshot().notice, null)
  poster.clearNotice(poster.snapshot().notice!.id)
  assert.equal(poster.snapshot().notice, null)
})

test('a score the server would refuse is never offered', async () => {
  const { poster, calls } = rig()
  await poster.offer({ game: 'minesweeper', score: 2, date: '2026-11-29' })
  assert.equal(poster.snapshot().prompt, null)
  assert.equal(calls.length, 0)
})
