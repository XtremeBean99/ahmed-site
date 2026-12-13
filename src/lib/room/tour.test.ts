import assert from 'node:assert/strict'
import { test } from 'node:test'
import { en } from '@/lib/i18n/dictionaries/en'
import { SIDE_TABLE_RECT } from './objects'
import { TOUR_STEP_IDS, tourTarget } from './tour'

const cat = { x: 900, y: 500 } as Parameters<typeof tourTarget>[1]

test('the tour shows the pie and ends at the guestbook', () => {
  assert.ok(TOUR_STEP_IDS.includes('pie'))
  assert.equal(TOUR_STEP_IDS.at(-1), 'guestbook')
  const last = tourTarget('guestbook', cat)!
  assert.ok(last.x <= SIDE_TABLE_RECT.x && last.x + last.w >= SIDE_TABLE_RECT.x + SIDE_TABLE_RECT.w)
})

test('every step but the welcome points at something, and all have copy', () => {
  for (const id of TOUR_STEP_IDS) {
    assert.equal(tourTarget(id, cat) === null, id === 'welcome', id)
    assert.ok(en.room.tour.steps[id].title && en.room.tour.steps[id].body, id)
  }
})
