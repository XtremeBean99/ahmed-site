import assert from 'node:assert/strict'
import { test } from 'node:test'
import { parseTin, tinName, tinScale, type Tin } from './tins'

const rect = (width: number, length: number): Tin => ({ shape: 'rect', width, length })
const round = (across: number): Tin => ({ shape: 'round', across })

test('a pair is a rectangle, a lone number follows the shape', () => {
  assert.deepEqual(parseTin('20 x 30', undefined), rect(20, 30))
  assert.deepEqual(parseTin('20x30', undefined), rect(20, 30))
  assert.deepEqual(parseTin(' 20 X 30 ', 'round'), rect(20, 30))
  assert.deepEqual(parseTin('20', 'round'), round(20))
  assert.deepEqual(parseTin('20', 'square'), rect(20, 20))
  assert.deepEqual(parseTin('20', undefined), rect(20, 20))
  assert.deepEqual(parseTin('22.5', 'round'), round(22.5))
})

test('nonsense is no tin', () => {
  for (const bad of ['20x', '', '0', '7', '61', 'abc', '20x30x40', '20 x 61', '-20', '1e1']) assert.equal(parseTin(bad, undefined), null, bad)
  assert.equal(parseTin(['20', '30'], undefined), null)
  assert.equal(parseTin(undefined, undefined), null)
  assert.equal(parseTin('8', 'round')?.shape, 'round')
  assert.equal(parseTin('60', 'round')?.shape, 'round')
})

test('the scale is the ratio of the floors', () => {
  assert.equal(tinScale(round(18), round(23)), 1.63)
  assert.equal(tinScale(rect(20, 20), rect(23, 33)), 1.9)
  assert.equal(tinScale(rect(23, 23), rect(8, 8)), null)
  assert.equal(tinScale(rect(10, 10), rect(30, 30)), null)
  assert.equal(tinScale(rect(20, 20), rect(20, 20)), 1)
  assert.equal(tinScale(round(23), rect(20, 20)), 0.96)
})

test('tins are named in plain words', () => {
  assert.equal(tinName(rect(20, 30)), '20 x 30 cm')
  assert.equal(tinName(round(20)), 'round 20 cm')
})
