import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createNoteDraft } from './note-draft'
import { EMPTY, withNote, type CookbookSave } from './store'

function setup() {
  let save: CookbookSave = EMPTY
  const writes: string[] = []
  const draft = createNoteDraft((text) => { writes.push(text); save = withNote(save, 'pie', text) })
  return { draft, writes, get save() { return save }, elsewhere: (text: string) => { save = withNote(save, 'pie', text) } }
}

test('nothing typed means nothing written, however often it is flushed or blurred', () => {
  const s = setup()
  s.draft.flush(); s.draft.blur(); s.draft.flush()
  assert.deepEqual(s.writes, [])
  assert.equal(s.draft.shown('saved'), 'saved')
})

test('a flush after a completed save writes nothing', () => {
  const s = setup()
  s.draft.type('one')
  s.draft.flush()
  s.draft.flush()
  assert.deepEqual(s.writes, ['one'])
})

test('a newer note from elsewhere survives a later flush and is then shown', () => {
  const s = setup()
  s.draft.type('mine')
  s.draft.flush()
  s.elsewhere('theirs')
  s.draft.flush()
  assert.equal(s.save.notes.pie, 'theirs')
  assert.equal(s.draft.shown('theirs'), 'theirs')
})

test('unsaved typing wins over a change from elsewhere, and is the text that gets written', () => {
  const s = setup()
  s.draft.type('typing')
  s.elsewhere('theirs')
  assert.equal(s.draft.shown('theirs'), 'typing')
  s.draft.flush()
  assert.equal(s.save.notes.pie, 'typing')
})

test('after a save the typed text stays as shown, even whitespace that the store drops', () => {
  const s = setup()
  s.draft.type('abc ')
  s.draft.flush()
  assert.equal(s.draft.shown('abc '), 'abc ')
  s.draft.type('   ')
  s.draft.flush()
  assert.equal(s.save.notes.pie, undefined)
  assert.equal(s.draft.shown(''), '   ')
})

test('blur saves what is unsaved and then shows the saved note', () => {
  const s = setup()
  s.draft.type('x')
  s.draft.blur()
  assert.deepEqual(s.writes, ['x'])
  assert.equal(s.draft.shown('x'), 'x')
  s.elsewhere('y')
  assert.equal(s.draft.shown('y'), 'y')
})
