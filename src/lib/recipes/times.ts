import { NUMBER, toNumber } from './units'

/** A cooking time found in a step. `extra` is how much longer the high end of a range runs. */
export interface StepTime { text: string; seconds: number; extra?: number }

const TIME = new RegExp(
  String.raw`\b(?:another )?(${NUMBER}|another|an?)(?: (?:to|or) (${NUMBER}))? (minute|hour)s?\b(?: or (two))?`,
  'g',
)

const amount = (word: string) => (/^an?(other)?$/.test(word) ? 1 : toNumber(word))

/** Cuts a step into plain text and times; joining the pieces gives the input back. */
export function splitTimes(text: string): (string | StepTime)[] {
  const parts: (string | StepTime)[] = []
  let last = 0
  for (const m of text.matchAll(TIME)) {
    const unit = m[3] === 'hour' ? 3600 : 60
    const low = amount(m[1]) * unit
    const high = m[2] ? toNumber(m[2]) * unit : m[4] ? low + unit : low
    const found: StepTime = { text: m[0], seconds: Math.round(low) }
    if (high > low) found.extra = Math.round(high - low)
    if (m.index > last) parts.push(text.slice(last, m.index))
    parts.push(found)
    last = m.index + m[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}
