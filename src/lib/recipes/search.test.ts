import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RECIPES } from './recipes'
import { search, searchIndex, type SearchEntry } from './search'

const index = searchIndex(RECIPES.filter((r) => r.sections.length > 0))
const slugs = (q: string, idx = index) => search(idx, q).map((h) => h.slug)
const fake = (slug: string, title: string, ...lines: string[]): SearchEntry => ({ slug, title, words: lines.join('\n') })

test('a dish name puts the dishes called that first', () => {
  const hits = slugs('pie')
  assert.ok(hits.length >= 3)
  assert.deepEqual(hits.slice(0, 3).sort(), ['berry-lattice-pie', 'chicken-pot-pie', 'pecan-pie'])
})

test('several ingredients rank dishes by how many they use', () => {
  const hits = search(index, 'eggs, banana, butter')
  assert.equal(hits[0].slug, 'banana-bread')
  assert.equal(hits[0].matched, 3)
  assert.equal(hits[0].of, 3)
  for (let i = 1; i < hits.length; i++) assert.ok(hits[i - 1].matched >= hits[i].matched)
})

test('plural and singular find the same dishes', () => {
  assert.deepEqual(slugs('egg'), slugs('eggs'))
  assert.deepEqual(slugs('tomato'), slugs('tomatoes'))
  assert.deepEqual(slugs('chilli'), slugs('chillies'))
  assert.ok(slugs('egg').length > 3)
})

test('an empty, blank or unknown query finds nothing', () => {
  assert.deepEqual(slugs(''), [])
  assert.deepEqual(slugs(' , '), [])
  assert.deepEqual(slugs('zzz'), [])
})

test('the query is plain text, never a pattern', () => {
  for (const q of ['.*', '(', '[a-', '\\', 'a|b', '^$', '+?', '{1,'])
    assert.doesNotThrow(() => search(index, q), q)
  assert.deepEqual(slugs('.*'), [])
})

test('an ingredient swap counts', () => {
  assert.ok(slugs('chipotle').includes('chilli-con-carne'))
})

test('words match from their start, not from the middle', () => {
  const idx = [fake('g', 'Graham pie', 'graham crackers'), fake('h', 'Ham roll', 'ham', 'bread')]
  assert.deepEqual(slugs('ham', idx), ['h'])
  assert.deepEqual(slugs('rice', [fake('r', 'Rice', 'rice')]), ['r'])
  assert.deepEqual(slugs('cracker', idx), ['g'])
})

test('a phrase matches its words in order within one ingredient', () => {
  const idx = [
    fake('a', 'A', 'light brown sugar', 'flour'),
    fake('b', 'B', 'brown rice', 'caster sugar'),
    fake('c', 'C', 'sugar brown'),
  ]
  assert.deepEqual(slugs('brown sugar', idx), ['a'])
})

test('accents do not matter, either way', () => {
  assert.ok(slugs('puree').includes('mango-lemon-tarts'))
  assert.ok(slugs('purée').includes('mango-lemon-tarts'))
})

test('the same term twice counts once', () => {
  const hits = search(index, 'egg, eggs, EGG')
  assert.equal(hits[0].of, 1)
  assert.equal(hits[0].matched, 1)
})

test('case and spacing are forgiven', () => {
  assert.deepEqual(slugs('  BANANA  '), slugs('banana'))
})

test('ties go to title matches, then book order', () => {
  const idx = [fake('x', 'Plain', 'apple'), fake('y', 'Apple cake', 'flour', 'apple'), fake('z', 'Other', 'apple')]
  assert.deepEqual(slugs('apple', idx), ['y', 'x', 'z'])
})

test('a huge query is cut down, not a problem', () => {
  const long = Array.from({ length: 500 }, (_, i) => `term${i}`).join(', ')
  const hits = search(index, `${long}, egg`)
  assert.ok(hits.every((h) => h.of <= 12))
  assert.doesNotThrow(() => search(index, 'a'.repeat(100000)))
})

test('the index holds words only, and stays small', () => {
  for (const e of index) {
    assert.ok(!/\d/.test(e.words), `${e.slug} keeps an amount`)
    assert.ok(!/\b(tbsp|tsp|ml)\b/.test(e.words), `${e.slug} keeps a unit`)
    assert.equal(e.words, e.words.toLowerCase())
    const lines = e.words.split('\n')
    assert.equal(new Set(lines).size, lines.length, `${e.slug} repeats a line`)
  }
  assert.ok(JSON.stringify(index).length < 20000)
})

test('brackets in a query are just separators', () => {
  assert.deepEqual(slugs('(eggs)'), slugs('eggs'))
  assert.deepEqual(slugs('[banana], (butter)').slice(0, 1), ['banana-bread'])
  assert.ok(slugs('(eggs)').length > 3)
})

test('singular and plural are one word, whichever way round', () => {
  for (const [one, many, line] of [
    ['tomato', 'tomatoes', 'tomatoes'], ['tomatoes', 'tomato', 'tomato'],
    ['berry', 'berries', 'berries'], ['berries', 'berry', 'berry'],
    ['leaf', 'leaves', 'basil leaves'], ['leaves', 'leaf', 'bay leaf'],
    ['egg', 'eggs', 'egg'], ['eggs', 'egg', 'eggs'],
  ]) {
    const idx = [fake('a', 'A', line)]
    assert.deepEqual(slugs(one, idx), ['a'], `${one} vs ${line}`)
    assert.deepEqual(search(idx, `${one}, ${many}`).map((h) => h.of), [1], `${one}, ${many} count once`)
  }
})
