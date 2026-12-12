import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import sizes from './photo-sizes.json'
import { RECIPES, isComplete, photoSrc, recipeBySlug, recipeJsonLd } from './recipes'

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
  assert.ok(!isComplete({ ...r, sections: [{ ...r.sections[0], steps: [] }] }))
  assert.ok(!isComplete({ ...r, sections: [] }))
})
