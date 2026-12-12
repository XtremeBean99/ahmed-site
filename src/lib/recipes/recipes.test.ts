import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import sizes from './photo-sizes.json'
import { RECIPES, isComplete, isWritten, photoSrc, recipeBySlug, recipeHref, recipeJsonLd, stepText, viewRecipe } from './recipes'

test('slugs are unique and url-safe', () => {
  assert.equal(new Set(RECIPES.map((r) => r.slug)).size, RECIPES.length)
  for (const r of RECIPES) assert.match(r.slug, /^[a-z]+(-[a-z]+)*$/)
  assert.equal(recipeBySlug('nope'), undefined)
})

test('every photo on disk is used, and every photo used is on disk', () => {
  const used = RECIPES.flatMap((r) => r.photos.map((p) => `${r.slug}/${p.name}`))
  assert.deepEqual([...used].sort(), Object.keys(sizes).sort())
  for (const r of RECIPES) for (const p of r.photos) {
    assert.ok(p.alt)
    for (const thumb of [false, true]) assert.ok(existsSync('public' + photoSrc(r, p, thumb)), photoSrc(r, p, thumb))
  }
})

test('published photos carry no EXIF or XMP (the originals hold GPS coordinates)', () => {
  for (const r of RECIPES) for (const p of r.photos) for (const thumb of [false, true]) {
    const file = readFileSync('public' + photoSrc(r, p, thumb))
    // Walk the RIFF chunks: 12-byte header, then fourcc + little-endian size + padded data.
    for (let at = 12; at + 8 <= file.length;) {
      const id = file.toString('latin1', at, at + 4)
      assert.ok(id !== 'EXIF' && id !== 'XMP ', `${photoSrc(r, p, thumb)} has ${id}`)
      const size = file.readUInt32LE(at + 4)
      at += 8 + size + (size % 2)
    }
  }
})

test('a dish has photos or a recipe, and no em dashes', () => {
  for (const r of RECIPES) assert.ok(r.photos.length || r.sections.length, r.slug)
  assert.ok(!JSON.stringify(RECIPES).includes('—'))
})

test('structured data lists every ingredient and step', () => {
  const r = recipeBySlug('mango-lemon-tarts')!
  assert.ok(isComplete(r))
  const ld = recipeJsonLd(r, 'https://example.com') as { recipeIngredient: string[]; recipeInstructions: unknown[] }
  assert.equal(ld.recipeIngredient.length, r.sections.flatMap((s) => s.groups.flatMap((g) => g.items)).length)
  assert.equal(ld.recipeInstructions.length, r.sections.flatMap((s) => s.steps).length)
  for (const step of ld.recipeInstructions as { text: unknown }[]) assert.equal(typeof step.text, 'string')
  assert.ok(!isComplete({ ...r, sections: [{ ...r.sections[0], steps: [] }] }))
  assert.ok(!isComplete({ ...r, sections: [] }))
})

const steps = (slug: string, swapped = false) =>
  viewRecipe(recipeBySlug(slug)!, { units: 'metric', swapped }).sections.flatMap((s) => s.steps.map(stepText))
const items = (slug: string, swapped = false) =>
  viewRecipe(recipeBySlug(slug)!, { units: 'metric', swapped }).sections.flatMap((s) => s.groups.flatMap((g) => g.items))

test('every photo has a description short enough for the back of its print', () => {
  for (const r of RECIPES) for (const p of r.photos) {
    assert.ok(p.about, `${r.slug}/${p.name}`)
    assert.ok(p.about.length <= 100, `${r.slug}/${p.name}: ${p.about.length}`)
  }
})

test('a step or ingredients list only points at a photo of its own dish', () => {
  for (const r of RECIPES) for (const s of r.sections) {
    const used = [s.photo, ...s.steps.map((step) => (typeof step === 'string' ? undefined : step.photo))]
    for (const name of used) if (name) assert.ok(r.photos.some((p) => p.name === name), `${r.slug}: ${name}`)
  }
})

test('a swap only replaces lines the recipe really has', () => {
  for (const r of RECIPES) {
    if (!r.swap) continue
    const all = r.sections.flatMap((s) => [...s.groups.flatMap((g) => g.items), ...s.steps.map(stepText)])
    for (const from of Object.keys(r.swap.replace)) assert.ok(all.includes(from), `${r.slug}: ${from}`)
  }
})

test('chilli con carne can swap the cayenne for chipotles', () => {
  assert.ok(items('chilli-con-carne').some((i) => i.includes('cayenne')))
  assert.ok(!items('chilli-con-carne', true).some((i) => i.includes('cayenne')))
  assert.ok(items('chilli-con-carne', true).some((i) => i.includes('chipotle')))
  assert.ok(steps('chilli-con-carne', true).some((s) => s.includes('chipotle')))
})

test('the owner\'s corrections', () => {
  const rolls = recipeBySlug('chai-cinnamon-rolls')!
  assert.equal(rolls.photos[0].name, 'baked-no-icing')
  assert.ok(!rolls.notes!.some((n) => n.includes('spice ratio')))
  assert.ok(!items('berry-muffins').some((i) => i.includes('sour cream')))
  assert.ok(!steps('berry-muffins').some((s) => s.includes('sour cream')))
  assert.ok(steps('banana-bread').some((s) => s.includes('golden brown')))
  assert.ok(steps('french-onion-chuck-roast')[0].startsWith('Optional: microwave'))
  assert.ok(recipeBySlug('french-onion-chuck-roast')!.notes!.some((n) => n.includes('osso bucco')))
  for (const slug of ['chai-cinnamon-rolls', 'pizza', 'sandwich-bread', 'focaccia', 'hot-cross-buns', 'fresh-pasta', 'marry-me-gnocchi']) {
    assert.ok(recipeBySlug(slug)!.notes?.some((n) => n.includes('00')), slug)
  }
  for (const r of RECIPES) assert.ok(!r.credit?.text.includes('in my words'), r.slug)
})

const written = (slug: string) => JSON.stringify(recipeBySlug(slug))

test('the changes of December 2026', () => {
  assert.ok(items('french-onion-chuck-roast').some((i) => i.includes('tomato paste')))
  assert.ok(items('french-onion-chuck-roast').some((i) => i.includes('Dijon')))
  assert.ok(recipeBySlug('choc-chip-cookies')!.notes?.some((n) => n.includes('cocoa solids')))

  assert.ok(items('protein-cheesecake').some((i) => i.includes('Biscoff')))
  assert.ok(!items('protein-cheesecake').some((i) => /egg/.test(i)))
  assert.ok(!steps('protein-cheesecake').some((s) => /bake at|heat the oven/i.test(s)))

  const pizza = recipeBySlug('pizza')!
  assert.deepEqual(pizza.sections.map((s) => s.title), ['Dough', 'Easy tomato sauce', 'Slow-cooked tomato sauce', 'Topping and baking'])
  assert.ok(pizza.notes?.some((n) => /topping/i.test(n)))

  assert.ok(written('kung-pao-chicken').includes('Sichuan peppercorns'))
  assert.ok(written('kung-pao-chicken').includes('peanut butter'))
  assert.equal(items('naan').length, 3)
  assert.ok(items('apple-pie').some((i) => i.includes('Granny Smith')))
  assert.ok(steps('apple-pie').some((s) => /simmer/i.test(s) && s.includes('cinnamon stick') && s.includes('lemon juice')))
  assert.ok(items('berry-lattice-pie').some((i) => i.includes('mulberries')))

  for (const slug of ['kabuli-palao', 'profiteroles', 'apple-pie', 'naan', 'kung-pao-chicken']) {
    assert.ok(isComplete(recipeBySlug(slug)!), slug)
  }
})

test('banana pancakes and the cookie pizza are optional extras, not dishes of their own', () => {
  assert.equal(recipeBySlug('banana-pancakes'), undefined)
  assert.equal(recipeBySlug('cookie-dough-brownie-pizza'), undefined)
  for (const [slug, ingredient] of [['protein-pancakes', 'banana'], ['choc-chip-cookies', 'Nutella']]) {
    const extra = recipeBySlug(slug)!.sections[1]
    assert.match(extra.title!, /^Optional: /)
    assert.ok(extra.groups.some((g) => g.items.some((i) => i.includes(ingredient))), slug)
  }
})

test('the cheesecake base is just Biscoff', () => {
  assert.deepEqual(recipeBySlug('protein-cheesecake')!.sections[0].groups[0].items, ['200 g Biscoff biscuits'])
  assert.ok(!steps('protein-cheesecake').some((s) => /butter/i.test(s)))
})

test('the tiramisu ingredients photo sits under the ingredients, not on a step', () => {
  const [section] = recipeBySlug('tiramisu')!.sections
  assert.equal(section.photo, 'ingredients')
  assert.ok(!section.steps.some((s) => typeof s !== 'string' && s.photo === 'ingredients'))
})

test('dishes not written down yet come last, after every recipe', () => {
  assert.deepEqual(RECIPES.filter((r) => !isWritten(r)).map((r) => r.slug), ['vegetable-pasta', 'fried-chicken'])
  assert.deepEqual(RECIPES.slice(-2).map((r) => r.slug), ['vegetable-pasta', 'fried-chicken'])
})

test('links carry the chosen units and version', () => {
  assert.equal(recipeHref(), '/recipes')
  assert.equal(recipeHref('pizza', { units: 'metric' }), '/recipes/pizza')
  assert.equal(recipeHref('', { units: 'us' }), '/recipes?units=us')
  assert.equal(recipeHref('chilli-con-carne', { units: 'us', version: 'chipotle' }), '/recipes/chilli-con-carne?units=us&version=chipotle')
})
