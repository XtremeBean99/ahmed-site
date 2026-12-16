/**
 * Scales the amounts in the cookbook's text. Like units.ts it is text in, text out:
 * ingredient lines are scaled whole, while a method step marks the amounts that
 * belong to the recipe with {braces} ("Melt the {100 g} butter for 5 minutes"),
 * so times, temperatures and sizes are never touched.
 */
import { NUMBER, mixed, toNumber } from './units'
import type { Recipe } from './recipes'

export const SCALES = [0.5, 1, 2, 3] as const

/** A scale from the address: 0.25 to 4, anything else is the recipe as written. */
export function asScale(value: unknown): number {
  if (typeof value !== 'string' || !/^\d+(\.\d+)?$/.test(value)) return 1
  const n = Number(value)
  return n >= 0.25 && n <= 4 ? n : 1
}

const PLURALS: Record<string, string> = {
  loaf: 'loaves', leaf: 'leaves', tomato: 'tomatoes', mango: 'mangoes', pinch: 'pinches', chilli: 'chillies', glass: 'glasses',
}
for (const w of 'egg yolk onion capsicum carrot banana clove stick slice jar cube bag tray tub serve pizza'.split(' ')) PLURALS[w] = `${w}s`
const SINGULARS = Object.fromEntries(Object.entries(PLURALS).map(([one, many]) => [many, one]))

/** "eggs" -> "egg" for the words the cookbook counts; any other word comes back as it is. */
export const singularOf = (word: string): string => SINGULARS[word] ?? word

/** Words that end the noun phrase an amount counts: "1 egg and 1 egg yolk" has two. */
const STOPS = /^(of|in|with|and|or|beaten)$/

const AMOUNT = new RegExp(
  `(?<![\\w./])(${NUMBER})(?:( to | x )(${NUMBER}))?(?![\\d/]|\\.\\d)` +
    '(?:( ?(?:kg|g|ml|litres?|tsp|tbsp|cups?|oz))(?![A-Za-z])|( ?(?:cm|mm|°C|minutes?|hours?))(?![A-Za-z]))?' +
    '([^,;()\\d]*)',
  'g',
)

const round = (x: number, step: number) => Math.round(x / step) * step
const trim = (x: number, places: number) => String(+x.toFixed(places))

/** An amount as the cookbook prints it: grams in 5s from 100, spoons and counts in kitchen fractions. */
export function amountText(x: number, unit: string): string {
  if (unit === 'g' || unit === 'ml') return trim(round(x, x < 10 ? 0.1 : x < 100 ? 1 : 5), 1)
  if (unit === 'kg' || unit.startsWith('litre')) return trim(round(x, 0.05), 2)
  if (unit) return mixed(Math.max(x, 1 / 16))
  return mixed(x < 1 ? x : round(x, 0.5))
}

/** The last countable noun before the first stop word takes the number's form. */
export function agree(words: string, plural: boolean): string {
  const parts = words.split(/(\W+)/)
  const stop = parts.findIndex((w) => STOPS.test(w))
  for (let i = (stop < 0 ? parts.length : stop) - 1; i >= 0; i--) {
    const w = parts[i]
    const next = plural ? PLURALS[w] : SINGULARS[w]
    if (next) parts[i] = next
    if (next || (plural ? SINGULARS[w] : PLURALS[w])) break
  }
  return parts.join('')
}

/** Every amount in an ingredient or "makes" line. */
export function scaleText(text: string, scale: number): string {
  if (scale === 1) return text
  return text.replace(AMOUNT, (match: string, a: string, join: string | undefined, b: string | undefined, unitText: string | undefined, other: string | undefined, rest: string) => {
    if (other || /^0\d/.test(a)) return match
    let unit = unitText?.trim() ?? ''
    let factor = scale
    const top = toNumber(b ?? a) * scale
    // A 500 g bag is a better thing to read than 0.5 kg.
    if (unit === 'kg' && top < 1) [unit, factor] = ['g', factor * 1000]
    else if (/^litre/.test(unit) && top < 1) [unit, factor] = ['ml', factor * 1000]
    const write = (n: string) => amountText(toNumber(n) * factor, unit)
    // Plural follows the number as printed: 1.1 eggs rounds to "1", which is singular.
    const plural = toNumber(write(b ?? a)) > 1
    if (/^cup/.test(unit)) unit = plural ? 'cups' : 'cup'
    else if (/^litre/.test(unit)) unit = plural ? 'litres' : 'litre'
    const words = unit ? rest : agree(rest, plural)
    return `${write(a)}${join ?? ''}${b ? write(b) : ''}${unit ? ` ${unit}` : ''}${words}`
  })
}

/** A method step or note: only the {braced} amounts scale, and the braces always go. */
export function scaleMarked(text: string, scale: number): string {
  return text.replace(/\{([^{}]*)\}/g, (_, inner: string) => scaleText(inner, scale))
}

/** Gives an oven temperature without saying it is for a fan oven, as every one in the book is, so the page says it. */
export function needsFanNote(r: Recipe): boolean {
  const steps = r.sections.flatMap((s) => s.steps.map((step) => (typeof step === 'string' ? step : step.text)))
  return steps.some((s) => /\b(bake|oven|roast)\b/i.test(s) && s.includes('°C')) && !steps.some((s) => /°C fan\b/.test(s))
}

/** A bake or an oven step: scaled, such a recipe gets the note about times and tins. The tin form goes by `tin` instead. */
export function usesOven(r: Recipe): boolean {
  return r.sections.some((s) => s.steps.some((step) => /\b(bake|oven)\b/i.test(typeof step === 'string' ? step : step.text)))
}
