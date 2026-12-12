import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import sizes from './photo-sizes.json'
import { RECIPES, isComplete, photoSrc, recipeBySlug, recipeHref, recipeJsonLd, stepText, viewRecipe } from './recipes'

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

test('a step only points at a photo of its own dish', () => {
  for (const r of RECIPES) for (const s of r.sections) for (const step of s.steps) {
    if (typeof step !== 'string') assert.ok(r.photos.some((p) => p.name === step.photo), `${r.slug}: ${step.photo}`)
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

test('links carry the chosen units and version', () => {
  assert.equal(recipeHref(), '/recipes')
  assert.equal(recipeHref('pizza', { units: 'metric' }), '/recipes/pizza')
  assert.equal(recipeHref('', { units: 'us' }), '/recipes?units=us')
  assert.equal(recipeHref('chilli-con-carne', { units: 'us', version: 'chipotle' }), '/recipes/chilli-con-carne?units=us&version=chipotle')
})
