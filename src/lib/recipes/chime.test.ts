import assert from 'node:assert/strict'
import { test } from 'node:test'
import { unlockChime } from './chime'

test('sound is resumed whenever it was stopped, with one audio context, and left alone once closed', async () => {
  const made: FakeContext[] = []
  class FakeContext {
    state = 'suspended'
    resumes = 0
    constructor() { made.push(this) }
    async resume() { this.resumes++; this.state = 'running' }
  }
  const g = globalThis as { window?: unknown }
  g.window = { AudioContext: FakeContext }
  try {
    await Promise.all([unlockChime(), unlockChime()]) // one tap is a pointerup and a click
    assert.equal(made.length, 1)
    for (const stopped of ['suspended', 'interrupted']) { // iOS says "interrupted" after a phone call
      made[0].state = stopped
      await unlockChime()
      assert.equal(made[0].state, 'running', stopped)
    }
    const { resumes } = made[0]
    await unlockChime()
    made[0].state = 'closed'
    await unlockChime()
    assert.equal(made[0].resumes, resumes)
    assert.equal(made.length, 1)
  } finally {
    delete g.window
  }
})
