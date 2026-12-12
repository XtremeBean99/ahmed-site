import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { RECIPES } from './recipes'
import { RAINY_DAY, rainyPick } from './rainy'

test('every rainy-day dish is a real recipe with the same title', () => {
  assert.equal(RAINY_DAY.length, 5)
  for (const d of RAINY_DAY) {
    const r = RECIPES.find((x) => x.slug === d.slug)
    assert.ok(r, `no recipe ${d.slug}`)
    assert.equal(r.title, d.title)
  }
})

test('rainyPick gives a valid entry for any count', () => {
  for (const n of [0, 1, 7, 1000, -3, 2.5, -0.5, NaN, Infinity, -Infinity, Number.MAX_SAFE_INTEGER * 4]) {
    const p = rainyPick(n)
    assert.ok(RAINY_DAY.includes(p), `bad pick for ${n}`)
  }
})

test('rainyPick is stable for a visit and changes between visits', () => {
  assert.equal(rainyPick(7), rainyPick(7))
  const seen = new Set(Array.from({ length: 5 }, (_, i) => rainyPick(i).slug))
  assert.equal(seen.size, 5)
})

test('rainy.ts does not pull in the recipe data (the room imports it)', () => {
  const src = readFileSync(new URL('./rainy.ts', import.meta.url), 'utf8')
  assert.doesNotMatch(src, /from\s+['"][^'"]*recipes['"]/)
  assert.doesNotMatch(src, /import\s+['"]/)
})
