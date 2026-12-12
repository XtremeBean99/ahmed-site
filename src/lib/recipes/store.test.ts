import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cookbook, createCookbook, EMPTY, parseSave, withFavourite, withNote, withShopping, type Backend, type CookbookSave } from './store'
import type { Timer } from './timers'

const NOW = 1_800_000_000_000
const HOUR = 3_600_000
const timer = (id: string, endsAt = NOW + HOUR): Timer => ({ id, slug: 'bread', label: 'Bake', endsAt })

function memory(initial: string | null = null) {
  let raw = initial
  const listeners = new Set<() => void>()
  const backend: Backend = {
    read: () => raw,
    write: (r) => { raw = r },
    listen: (cb) => { listeners.add(cb); return () => listeners.delete(cb) },
  }
  return { backend, get raw() { return raw }, fire: () => listeners.forEach((l) => l()) }
}

test('unreadable saves give the empty shape', () => {
  for (const raw of [null, 'nonsense', '[]', '{"timers":5}', '"x"', 'null']) {
    assert.deepEqual(parseSave(raw, NOW), EMPTY)
  }
})

test('bad entries are dropped and good ones kept', () => {
  const save = parseSave(
    JSON.stringify({
      favourites: ['bread', 'Bad Slug', 7, 'bread', 'pie-crust'],
      notes: { bread: 'less salt', '__proto__': 'x', 'BAD': 'z', pie: 5 },
      shopping: [{ slug: 'bread', scale: 2 }, { slug: 'bread', scale: 9 }, { slug: 'pie', scale: 0.1 }, { slug: 'pie', scale: 1, version: 'quick' }, 'x'],
      ticked: ['a', 3, 'b'],
      timers: [timer('a'), { id: 1 }, { ...timer('b'), slug: 'No' }],
    }),
    NOW,
  )
  assert.deepEqual(save.favourites, ['bread', 'pie-crust'])
  assert.deepEqual(save.notes, { bread: 'less salt' })
  assert.equal(Object.getPrototypeOf(save.notes), Object.prototype)
  assert.deepEqual(save.shopping, [{ slug: 'bread', scale: 2 }, { slug: 'pie', scale: 1, version: 'quick' }])
  assert.deepEqual(save.ticked, ['a', 'b'])
  assert.deepEqual(save.timers.map((t) => t.id), ['a'])
})

test('caps and cuts', () => {
  const letter = (n: number) => String.fromCharCode(97 + n)
  const unique = Array.from({ length: 150 }, (_, i) => `r${letter(i % 26)}-x${letter(Math.floor(i / 26))}`)
  const save = parseSave(
    JSON.stringify({
      favourites: unique,
      notes: Object.fromEntries(unique.map((s) => [s, 'n'.repeat(1500)])),
      shopping: unique.map((slug) => ({ slug, scale: 1 })),
      ticked: Array.from({ length: 400 }, (_, i) => `t${i}`),
      timers: Array.from({ length: 30 }, (_, i) => timer(`t${i}`)),
    }),
    NOW,
  )
  assert.equal(save.favourites.length, 100)
  assert.equal(Object.keys(save.notes).length, 100)
  assert.equal(Object.values(save.notes)[0].length, 1000)
  assert.equal(save.shopping.length, 50)
  assert.equal(save.ticked.length, 300)
  assert.equal(save.timers.length, 20)
  // Over a cap the newest, at the end, are the ones to keep.
  assert.deepEqual([save.ticked[0], save.ticked[299]], ['t100', 't399'])
  assert.deepEqual([save.timers[0].id, save.timers[19].id], ['t10', 't29'])
})

test('over the timer cap, finished timers go first and the order is kept', () => {
  const running = Array.from({ length: 19 }, (_, i) => timer(`r${i}`))
  const timers = [running[0], timer('done1', NOW - HOUR), ...running.slice(1), timer('done2', NOW - 1000), timer('new')]
  const ids = parseSave(JSON.stringify({ timers }), NOW).timers.map((t) => t.id)
  assert.deepEqual(ids, [...running.map((t) => t.id), 'new'])
})

test('timers done over 12 hours ago are dropped, paused ones are kept', () => {
  const save = parseSave(
    JSON.stringify({
      timers: [timer('old', NOW - 13 * HOUR), timer('recent', NOW - 11 * HOUR), { ...timer('paused', NOW - 20 * HOUR), left: 5000 }],
    }),
    NOW,
  )
  assert.deepEqual(save.timers.map((t) => t.id), ['recent', 'paused'])
})

test('two stores on one backend both keep their changes', () => {
  const m = memory()
  const a = createCookbook(m.backend, () => NOW)
  const b = createCookbook(m.backend, () => NOW)
  a.snapshot()
  b.snapshot()
  a.update((s) => ({ ...s, favourites: [...s.favourites, 'bread'] }))
  b.update((s) => ({ ...s, timers: [...s.timers, timer('x')] }))
  const saved = parseSave(m.raw, NOW)
  assert.deepEqual(saved.favourites, ['bread'])
  assert.deepEqual(saved.timers.map((t) => t.id), ['x'])
})

test('snapshot is the same object until something changes, and storage events refresh it', () => {
  const m = memory()
  const a = createCookbook(m.backend, () => NOW)
  const first = a.snapshot()
  assert.equal(a.snapshot(), first)
  let calls = 0
  const off = a.subscribe(() => calls++)
  a.update((s) => ({ ...s, favourites: ['bread'] }))
  assert.equal(calls, 1)
  const second = a.snapshot()
  assert.notEqual(second, first)
  assert.equal(a.snapshot(), second)
  a.update((s) => s)
  assert.equal(calls, 1)
  assert.equal(a.snapshot(), second)
  const other = createCookbook(m.backend, () => NOW)
  other.update((s) => ({ ...s, favourites: ['bread', 'pie'] }))
  m.fire()
  assert.equal(calls, 2)
  assert.deepEqual(a.snapshot().favourites, ['bread', 'pie'])
  m.fire()
  assert.equal(calls, 2)
  off()
})

test('an update that changes nothing still passes on what another tab saved', () => {
  const m = memory()
  const a = createCookbook(m.backend, () => NOW)
  let calls = 0
  a.snapshot()
  a.subscribe(() => calls++)
  createCookbook(m.backend, () => NOW).update((s) => ({ ...s, favourites: ['bread'] }))
  a.update((s) => s) // before the storage event has arrived
  assert.equal(calls, 1)
  assert.deepEqual(a.snapshot().favourites, ['bread'])
  m.fire()
  assert.equal(calls, 1)
})

test('a page restored from the back/forward cache reads storage again, a fresh one does not', () => {
  let raw = JSON.stringify({ timers: [timer('x', Date.now() + HOUR)] })
  const page = Object.assign(new EventTarget(), { localStorage: { getItem: () => raw, setItem: () => {} } })
  const g = globalThis as { window?: unknown }
  g.window = page
  try {
    let calls = 0
    const off = cookbook.subscribe(() => calls++)
    assert.equal(cookbook.snapshot().timers.length, 1)
    raw = JSON.stringify({ timers: [] })
    page.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: false }))
    assert.equal(cookbook.snapshot().timers.length, 1)
    page.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }))
    assert.equal(cookbook.snapshot().timers.length, 0)
    assert.equal(calls, 1)
    off()
  } finally {
    delete g.window
  }
})

test('a cleared storage empties the save', () => {
  const m = memory()
  const a = createCookbook(m.backend, () => NOW)
  a.subscribe(() => {})
  a.update((s) => ({ ...s, favourites: ['bread'] }))
  m.backend.write('')
  m.fire()
  assert.deepEqual(a.snapshot(), EMPTY)
})

test('a backend that throws still works from memory', () => {
  const broken: Backend = {
    read: () => { throw new Error('blocked') },
    write: () => { throw new Error('full') },
    listen: () => () => {},
  }
  const a = createCookbook(broken, () => NOW)
  assert.deepEqual(a.snapshot(), EMPTY)
  a.update((s) => ({ ...s, favourites: ['bread'] }))
  a.update((s) => ({ ...s, ticked: ['a'] }))
  assert.deepEqual(a.snapshot().favourites, ['bread'])
  assert.deepEqual(a.snapshot().ticked, ['a'])
})

test('a write that fails later keeps this tab current', () => {
  const m = memory()
  let failing = false
  const backend: Backend = { ...m.backend, write: (r) => { if (failing) throw new Error('full'); m.backend.write(r) } }
  const a = createCookbook(backend, () => NOW)
  a.update((s) => ({ ...s, favourites: ['bread'] }))
  failing = true
  a.update((s) => ({ ...s, favourites: [...s.favourites, 'pie'] }))
  a.update((s) => ({ ...s, ticked: ['a'] }))
  assert.deepEqual(a.snapshot().favourites, ['bread', 'pie'])
  assert.deepEqual(a.snapshot().ticked, ['a'])
})

const withDish = (...shopping: CookbookSave['shopping']): CookbookSave => ({ ...EMPTY, shopping })

test('withShopping adds a dish, updates a different scale or version, and removes an identical one', () => {
  assert.deepEqual(withShopping(EMPTY, 'pie', 2).shopping, [{ slug: 'pie', scale: 2 }])
  assert.deepEqual(withShopping(withDish({ slug: 'pie', scale: 1 }), 'pie', 2).shopping, [{ slug: 'pie', scale: 2 }])
  assert.deepEqual(withShopping(withDish({ slug: 'pie', scale: 1 }), 'pie', 1, 'chipotle').shopping, [{ slug: 'pie', scale: 1, version: 'chipotle' }])
  assert.deepEqual(withShopping(withDish({ slug: 'pie', scale: 1, version: 'chipotle' }), 'pie', 1).shopping, [{ slug: 'pie', scale: 1 }])
  assert.deepEqual(withShopping(withDish({ slug: 'pie', scale: 2 }), 'pie', 2).shopping, [])
})

test('withShopping keeps the other dishes and the place of an updated one', () => {
  const save = withDish({ slug: 'a', scale: 1 }, { slug: 'pie', scale: 1 }, { slug: 'b', scale: 1 })
  assert.deepEqual(withShopping(save, 'pie', 2).shopping.map((e) => e.slug), ['a', 'pie', 'b'])
  assert.deepEqual(withShopping(save, 'new', 1).shopping.map((e) => e.slug), ['a', 'pie', 'b', 'new'])
  assert.deepEqual(withShopping({ ...save, ticked: ['x'] }, 'pie', 1).ticked, ['x'])
})

test('taking the last dish off drops the ticks with it, so it does not come back ticked', () => {
  const save = { ...withDish({ slug: 'a', scale: 1 }, { slug: 'pie', scale: 1 }), ticked: ['x'] }
  const one = withShopping(save, 'a', 1)
  assert.deepEqual(one.ticked, ['x'])
  assert.deepEqual(withShopping(one, 'pie', 1).ticked, [])
})

test('withShopping decides from the save it is given: a dish removed elsewhere is added, not toggled off', () => {
  const m = memory()
  const a = createCookbook(m.backend, () => NOW)
  const b = createCookbook(m.backend, () => NOW)
  a.update((s) => withShopping(s, 'pie', 1))
  b.snapshot()
  b.update((s) => withShopping(s, 'pie', 1)) // b saw it on the list and removes it
  assert.deepEqual(b.snapshot().shopping, [])
  a.update((s) => withShopping(s, 'pie', 1)) // a still showed "On your list": the save no longer has it, so it is added
  assert.deepEqual(a.snapshot().shopping, [{ slug: 'pie', scale: 1 }])
})

test('withFavourite adds a slug, removes it when pressed again, and keeps the rest', () => {
  const base: CookbookSave = { ...EMPTY, favourites: ['pie'], notes: { pie: 'x' }, ticked: ['t'] }
  const added = withFavourite(base, 'bread')
  assert.deepEqual(added.favourites, ['pie', 'bread'])
  assert.deepEqual(added.notes, { pie: 'x' })
  assert.deepEqual(added.ticked, ['t'])
  assert.deepEqual(withFavourite(added, 'pie').favourites, ['bread'])
})

test('withFavourite decides from the save it is given, so a favourite added in another tab is not undone', () => {
  const other: CookbookSave = { ...EMPTY, favourites: ['pie', 'bread'] }
  assert.deepEqual(withFavourite(other, 'tart').favourites, ['pie', 'bread', 'tart'])
})

test('withNote sets a note exactly as typed and keeps other recipes notes', () => {
  const base: CookbookSave = { ...EMPTY, notes: { pie: 'less sugar' } }
  const next = withNote(base, 'bread', '  <b>more</b>\n\nsalt  ')
  assert.deepEqual(next.notes, { pie: 'less sugar', bread: '  <b>more</b>\n\nsalt  ' })
  assert.deepEqual(base.notes, { pie: 'less sugar' })
})

test('withNote deletes the key for an empty or whitespace-only note, leaving other notes', () => {
  const base: CookbookSave = { ...EMPTY, notes: { pie: 'a', bread: 'b' } }
  assert.deepEqual(withNote(base, 'pie', '').notes, { bread: 'b' })
  assert.deepEqual(withNote(base, 'pie', ' \n\t ').notes, { bread: 'b' })
  assert.deepEqual(withNote(EMPTY, 'pie', '  ').notes, {})
})

test('writeFailed is true after a write throws, notifies subscribers, and clears on the next good write', () => {
  let failing = true
  const disk: { raw: string | null } = { raw: null }
  const backend: Backend = {
    read: () => disk.raw,
    write: (r) => { if (failing) throw new Error('blocked'); disk.raw = r },
    listen: () => () => {},
  }
  const book = createCookbook(backend, () => NOW)
  let calls = 0
  book.subscribe(() => { calls++ })
  assert.equal(book.writeFailed(), false)
  book.update((s) => withNote(s, 'pie', 'a'))
  assert.equal(book.writeFailed(), true)
  assert.equal(book.snapshot().notes.pie, 'a')
  assert.ok(calls >= 1)
  failing = false
  book.update((s) => withNote(s, 'pie', 'ab'))
  assert.equal(book.writeFailed(), false)
  assert.deepEqual(Object.keys(JSON.parse(disk.raw as string)).sort(), ['favourites', 'notes', 'shopping', 'ticked', 'timers'])
})
