import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { THEME_KEY, THEME_SCRIPT, asTheme } from './theme-choice'

/** Runs the page's script against a stand-in browser and returns what it put on <html>. */
function run(getItem: (key: string) => string | null) {
  const dataset: Record<string, string> = {}
  new Function('localStorage', 'document', THEME_SCRIPT)({ getItem }, { documentElement: { dataset } })
  return dataset.cookbook
}

test('the script applies a saved choice and nothing else', () => {
  assert.equal(run((k) => (k === THEME_KEY ? 'dark' : null)), 'dark')
  assert.equal(run(() => 'light'), 'light')
  assert.equal(run(() => null), undefined)
  assert.equal(run(() => 'purple'), undefined)
  assert.equal(run(() => { throw new Error('blocked') }), undefined)
})

test('only light and dark are choices', () => {
  assert.equal(asTheme('dark'), 'dark')
  for (const junk of [null, '', 'DARK', 1]) assert.equal(asTheme(junk), null)
})

test('the light set and both dark sets name the same colours, and the dark sets match', () => {
  const css = readFileSync('src/app/globals.css', 'utf8')
  const blocks = [...css.matchAll(/\{([^{}]*--cb-ink[^{}]*)\}/g)].map((m) => m[1].split(';').map((l) => l.trim()).filter(Boolean))
  assert.equal(blocks.length, 3)
  const [light, device, chosen] = blocks
  assert.deepEqual(device, chosen)
  const names = (b: string[]) => b.map((l) => l.split(':')[0])
  assert.deepEqual(names(light), names(device))
})
