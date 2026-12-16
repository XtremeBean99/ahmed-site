import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RECIPES, recipeBySlug, recipeJsonLd, stepText, viewRecipe } from './recipes'
import { asScale, scaleMarked, scaleText, needsFanNote, usesOven } from './scale'
import type { UnitSystem } from './units'

const CASES: [string, number, string][] = [
  ['500 g plain flour', 2, '1000 g plain flour'],
  ['220 g (1 cup, packed) brown sugar', 2, '440 g (2 cups, packed) brown sugar'],
  ['1 egg and 1 egg yolk', 2, '2 eggs and 2 egg yolks'],
  ['2 eggs', 0.5, '1 egg'],
  ['1 fresh mango, finely diced', 2, '2 fresh mangoes, finely diced'],
  ['2 bay leaves', 0.5, '1 bay leaf'],
  ['1 loaf, 8 serves', 2, '2 loaves, 16 serves'],
  ['125 to 375 ml (1/2 to 1 1/2 cups) water', 2, '250 to 750 ml (1 to 3 cups) water'],
  ['1 litre milk', 0.5, '500 ml milk'],
  ['1 kg beef mince', 0.5, '500 g beef mince'],
  ['1.5 g agar-agar powder', 0.5, '0.8 g agar-agar powder'],
  ['170 g butter, melted and cooled for 5 minutes', 2, '340 g butter, melted and cooled for 5 minutes'],
  ['400 g 00 or plain flour, plus more for dusting', 2, '800 g 00 or plain flour, plus more for dusting'],
  ['12 mini tarts, about 7 cm', 0.5, '6 mini tarts, about 7 cm'],
  ['About 60 ml ice water', 2, 'About 120 ml ice water'],
  ['A pinch of salt', 3, 'A pinch of salt'],
]

for (const [line, scale, expected] of CASES) {
  test(`scales "${line}" by ${scale}`, () => assert.equal(scaleText(line, scale), expected))
}

test('scale 1 leaves every line in the cookbook as written', () => {
  for (const r of RECIPES) {
    for (const s of r.sections) for (const g of s.groups) for (const item of g.items) assert.equal(scaleText(item, 1), item)
    if (r.makes) assert.equal(scaleText(r.makes, 1), r.makes)
  }
})

test('a tiny spoon amount never rounds to nothing', () => {
  assert.equal(scaleText('1/8 tsp ground cloves', 0.25), '1/16 tsp ground cloves')
})

test('only braced amounts in a step scale, and the braces always go', () => {
  assert.equal(scaleMarked('Melt the {100 g} butter for 5 minutes.', 2), 'Melt the 200 g butter for 5 minutes.')
  assert.equal(scaleMarked('Melt the {100 g} butter for 5 minutes.', 1), 'Melt the 100 g butter for 5 minutes.')
})

test('a scale from the address is a number from 0.25 to 4, else 1', () => {
  assert.equal(asScale('2'), 2)
  assert.equal(asScale('0.5'), 0.5)
  for (const bad of ['abc', '0', '999', ['2', '3'], undefined, '', '-2', '0x2']) assert.equal(asScale(bad), 1)
})

test('bracketed cup amounts scale with the metric ones', () => {
  const r = viewRecipe(recipeBySlug('banana-bread')!, { units: 'us', swapped: false, scale: 2 })
  const items = r.sections.flatMap((s) => s.groups.flatMap((g) => g.items))
  assert.ok(items.includes('2 cups (packed) brown sugar'), items.join(' | '))
})

test('no viewed recipe or structured data holds a brace, at any scale or unit', () => {
  const systems: UnitSystem[] = ['metric', 'us', 'imperial']
  for (const r of RECIPES) for (const scale of [1, 0.5, 2, 3]) for (const units of systems) {
    for (const swapped of [false, true]) {
      const v = viewRecipe(r, { units, swapped, scale })
      const texts = [v.makes ?? '', ...(v.notes ?? []), ...v.sections.flatMap((s) => [...s.groups.flatMap((g) => g.items), ...s.steps.map((st) => (typeof st === 'string' ? st : st.text)), ...(s.notes ?? [])])]
      assert.ok(texts.every((x) => !/[{}]/.test(x)), `${r.slug} ${scale} ${units}`)
      const ld = recipeJsonLd(v, 'https://example.com') as { recipeInstructions: { text: string }[] }
      assert.ok(ld.recipeInstructions.every((x) => !/[{}]/.test(x.text)), `${r.slug} ld`)
    }
  }
})

test('a size in a step is not scaled', () => {
  const r = viewRecipe(recipeBySlug('choc-chip-cookies')!, { units: 'metric', swapped: false, scale: 2 })
  assert.ok(r.sections.some((s) => s.steps.some((st) => stepText(st).includes('about 60 g'))))
})

test('only recipes with a bake or oven step use the oven', () => {
  assert.equal(usesOven(recipeBySlug('banana-bread')!), true)
  assert.equal(usesOven(recipeBySlug('mango-lassi')!), false)
})

test('a noun is plural only when the printed amount is over 1', () => {
  assert.equal(scaleText('1 egg', 1.1), '1 egg')
  assert.equal(scaleText('1 cup flour', 1.03), '1 cup flour')
  assert.equal(scaleText('1 egg and 1 egg yolk', 1.1), '1 egg and 1 egg yolk')
  assert.equal(scaleText('1 egg', 1.3), '1 1/2 eggs')
  assert.equal(scaleText('1 litre milk', 1.001), '1 litre milk')
  assert.equal(scaleText('1 litre milk', 1.5), '1.5 litres milk')
})

test('every braced amount in the recipe data scales, and none is lost', () => {
  let braced = 0
  const check = (text: string, slug: string) => {
    if (!text.includes('{')) return
    braced += (text.match(/\{/g) ?? []).length
    const view = (scale: number) => scaleMarked(text, scale)
    assert.notEqual(view(2), view(1), `${slug}: ${text}`)
  }
  for (const r of RECIPES) {
    for (const n of r.notes ?? []) check(n, r.slug)
    for (const s of r.sections) {
      for (const st of s.steps) check(typeof st === 'string' ? st : st.text, r.slug)
      for (const n of s.notes ?? []) check(n, r.slug)
    }
  }
  assert.equal(braced, 38)
})

test('oven recipes get the fan note, unless they say fan themselves', () => {
  for (const slug of ['banana-bread', 'chai-cinnamon-rolls', 'marry-me-gnocchi', 'pizza']) assert.equal(needsFanNote(recipeBySlug(slug)!), true, slug)
  for (const slug of ['mango-lemon-tarts', 'cherry-almond-tarts', 'shami-kebab', 'tiramisu']) assert.equal(needsFanNote(recipeBySlug(slug)!), false, slug)
})

test('braced amounts reach the page at 2x', () => {
  const steps = (slug: string, units: UnitSystem) =>
    viewRecipe(recipeBySlug(slug)!, { units, swapped: false, scale: 2 }).sections.flatMap((s) => s.steps.map(stepText))
  assert.ok(steps('chai-cinnamon-rolls', 'metric').some((t) => t.includes('20 to 24 rolls')))
  assert.ok(steps('chilli-con-carne', 'metric').some((t) => t.includes('250 ml')))
  assert.ok(steps('chilli-con-carne', 'us').some((t) => t.includes('1 cup')))
})
