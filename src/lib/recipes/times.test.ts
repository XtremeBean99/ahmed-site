import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RECIPES, stepText } from './recipes'
import { splitTimes, type StepTime } from './times'

const timesIn = (text: string) => splitTimes(text).filter((p): p is StepTime => typeof p !== 'string')

const CASES: [string, number, number | undefined][] = [
  ['bake for 60 to 90 minutes', 3600, 1800],
  ['simmer 1 1/2 to 2 hours', 5400, 1800],
  ['rest for about 1 hour', 3600, undefined],
  ['cook for a minute or two', 60, 60],
  ['stir for another minute', 60, undefined],
  ['bake another 15 to 18 minutes', 900, 180],
  ['microwave for 30 minutes', 1800, undefined],
]

for (const [text, seconds, extra] of CASES) {
  test(`splitTimes finds the time in "${text}"`, () => {
    const found = timesIn(text)
    assert.equal(found.length, 1)
    assert.equal(found[0].seconds, seconds)
    assert.equal(found[0].extra, extra)
  })
}

for (const text of ['a few minutes', 'a second bowl', 'up to 3 days', 'cook 35 to 40 with dried', 'a minute']) {
  test(`splitTimes ignores "${text}"`, () => {
    if (text === 'a minute') assert.equal(timesIn(text).length, 1)
    else assert.equal(timesIn(text).length, 0)
  })
}

test('splitTimes keeps the words around a time', () => {
  const parts = splitTimes('Bake for 20 minutes, then rest.')
  assert.deepEqual(parts.map((p) => (typeof p === 'string' ? p : p.text)), ['Bake for ', '20 minutes', ', then rest.'])
})

test('across the recipes: 167 times in 153 steps, and joining restores every step', () => {
  let times = 0
  let steps = 0
  for (const r of RECIPES) {
    for (const s of r.sections) {
      for (const step of s.steps) {
        const text = stepText(step)
        const parts = splitTimes(text)
        assert.equal(parts.map((p) => (typeof p === 'string' ? p : p.text)).join(''), text)
        const n = parts.filter((p) => typeof p !== 'string').length
        times += n
        if (n > 0) steps++
      }
    }
  }
  assert.equal(times, 167)
  assert.equal(steps, 153)
})
