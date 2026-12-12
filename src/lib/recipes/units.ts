/**
 * Turns the cookbook's metric amounts into US cups or ounces. Text in, text out:
 * the recipes stay written the way they were cooked, and a figure a recipe
 * already gives in brackets, "(1 cup, packed)", wins over a calculated one.
 */
export type UnitSystem = 'metric' | 'us' | 'imperial'

export const UNIT_SYSTEMS: UnitSystem[] = ['metric', 'us', 'imperial']

export function asUnits(value: unknown): UnitSystem {
  return UNIT_SYSTEMS.find((u) => u === value) ?? 'metric'
}

/**
 * Grams in one US cup. The first match wins, so longer names come before the
 * words inside them. Anything not listed, or listed as 0, is measured by weight.
 */
const CUP_GRAMS: [RegExp, number][] = [
  [/peanut butter/, 258],
  [/cream cheese|mascarpone/, 0],
  [/chocolate chips/, 170],
  [/chocolate/, 0],
  [/\bbutter\b/, 227],
  [/icing sugar/, 120],
  [/brown sugar/, 220],
  [/\bsugar\b/, 200],
  [/cornflour/, 128],
  [/almond meal/, 96],
  [/\bflour\b/, 125],
  [/yoghurt|sour cream/, 245],
  [/honey|syrup/, 340],
  [/\boats\b/, 90],
  [/cocoa/, 85],
  [/parmesan/, 100],
  [/mozzarella|gruyere|cheddar/, 112],
  [/\bdates\b/, 150],
  [/peanuts/, 145],
  [/pecan|walnut/, 105],
  [/blueberries/, 150],
  [/raspberries|blackberries/, 130],
  [/purée|passata|pizza sauce/, 250],
  [/sun-dried/, 110],
  [/\bpeas\b/, 135],
  [/raisins|currants/, 150],
  [/\brice\b/, 185],
  [/\bwater\b|juice/, 240],
]

/** Grams in one teaspoon, for the things nobody would weigh out in ounces. */
const SPOON_GRAMS: [RegExp, number][] = [
  [/yeast/, 3.1],
  [/\bsalt\b/, 6],
  [/agar/, 2.5],
  [/gelatine/, 3],
  [/baking powder|bicarb/, 4.5],
  [/vanilla extract/, 4.7],
]

export const NUMBER = String.raw`(?:\d+ \d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)`
const AMOUNT = new RegExp(
  `(${NUMBER})(?:( to | x )(${NUMBER}))? ?(kg|g|ml|litres?|cm|mm|°C)(?![A-Za-z])( \\([^()]*\\b(?:cups?|oz|tsp)\\b[^()]*\\))?`,
  'g',
)

export function toNumber(text: string): number {
  return text.split(' ').reduce((sum, part) => {
    const [top, bottom] = part.split('/')
    return sum + Number(top) / Number(bottom ?? 1)
  }, 0)
}

const round = (x: number, step: number) => Math.round(x / step) * step

const FRACTIONS: [number, string][] = [
  [0, ''], [1 / 16, '1/16'], [1 / 8, '1/8'], [1 / 4, '1/4'], [1 / 3, '1/3'], [1 / 2, '1/2'], [2 / 3, '2/3'], [3 / 4, '3/4'], [1, ''],
]

function nearest(x: number, among: number[]): number {
  return among.reduce((best, f) => (Math.abs(f - x) < Math.abs(best - x) ? f : best))
}

/** 1.5 -> "1 1/2", for a value already rounded to a kitchen fraction. */
export function mixed(x: number): string {
  let whole = Math.floor(x + 1e-9)
  const rest = nearest(x - whole, FRACTIONS.map(([f]) => f))
  if (rest === 1) whole += 1
  const fraction = FRACTIONS.find(([f]) => f === rest)![1]
  return [whole || '', fraction].filter(Boolean).join(' ') || '0'
}

interface Measure { value: string; unit: string }

const measure = (x: number, unit: string): Measure => ({ value: mixed(x), unit })
const cupRound = (x: number) => Math.floor(x) + nearest(x - Math.floor(x), [0, 1 / 4, 1 / 3, 1 / 2, 2 / 3, 3 / 4, 1])
const cupMeasure = (x: number) => measure(cupRound(x), cupRound(x) > 1 ? 'cups' : 'cup')
const tbspMeasure = (x: number) => measure(round(x, x < 4 ? 0.5 : 1), 'tbsp')

function spoons(tsp: number): Measure {
  if (tsp >= 3) return measure(round(tsp / 3, 0.25), 'tbsp')
  return measure(round(tsp, tsp < 0.2 ? 0.125 : 0.25), 'tsp')
}

function volume(ml: number, units: UnitSystem): Measure {
  if (ml < 15) return spoons(ml / 4.93)
  if (units === 'imperial') {
    const oz = ml / 28.41
    return measure(round(oz, oz < 8 ? 0.25 : 0.5), 'fl oz')
  }
  return ml < 55 ? tbspMeasure(ml / 14.79) : cupMeasure(ml / 236.6)
}

function weight(grams: number, name: string, units: UnitSystem): Measure {
  const spoon = SPOON_GRAMS.find(([re]) => re.test(name))?.[1]
  if (spoon) return spoons(grams / spoon)
  const cup = CUP_GRAMS.find(([re]) => re.test(name))?.[1]
  if (cup && grams < 15) return spoons(grams / (cup / 48))
  if (cup && units === 'us') {
    const cups = grams / cup
    const close = Math.abs(cupRound(cups) - cups) / cups <= 0.08
    return cups >= 0.5 || (cups >= 0.23 && close) ? cupMeasure(cups) : tbspMeasure(cups * 16)
  }
  const oz = grams / 28.35
  if (oz >= 32) return measure(round(oz / 16, 0.25), 'lb')
  return measure(round(oz, oz < 8 ? 0.25 : 0.5), 'oz')
}

function fahrenheit(celsius: number): Measure {
  // Ovens go up in 25s; food and water temperatures are read off a thermometer.
  return { value: String(round((celsius * 9) / 5 + 32, celsius >= 120 ? 25 : 5)), unit: '°F' }
}

function inches(value: number): Measure {
  return measure(round(value, value >= 4 ? 1 : value >= 0.25 ? 0.25 : 0.0625), 'in')
}

function convert(amount: number, unit: string, name: string, units: UnitSystem): Measure {
  if (unit === '°C') return fahrenheit(amount)
  if (unit === 'cm') return inches(amount / 2.54)
  if (unit === 'mm') return inches(amount / 25.4)
  if (unit === 'ml') return volume(amount, units)
  if (unit.startsWith('litre')) return volume(amount * 1000, units)
  return weight(unit === 'kg' ? amount * 1000 : amount, name, units)
}

const written = (m: Measure) => (m.unit === '°F' ? `${m.value}°F` : `${m.value} ${m.unit}`)

/** "240 to 250°C" can land on one dial setting; "1/3 cup to 1/2 cup" shares its unit. */
function range(a: Measure, b: Measure, join: string): string {
  if (join === ' x ') return `${a.value} x ${written(b)}`
  if (a.value === b.value && a.unit === b.unit) return written(a)
  const same = a.unit === b.unit || a.unit === b.unit.replace(/s$/, '')
  return `${same ? a.value : written(a)}${join}${written(b)}`
}

/** "an 18 cm tin" is "a 7 in tin": the article follows the new number. */
const fixArticles = (text: string) =>
  text.replace(/\b([Aa])n? (\d+)/g, (_, a: string, n: string) => `${a}${/^(8\d*|11|18)$/.test(n) ? 'n' : ''} ${n}`)

export function convertText(text: string, units: UnitSystem): string {
  const converted = text.replace(AMOUNT, (match: string, a: string, join: string | undefined, b: string | undefined, unit: string, alt: string | undefined, at: number) => {
    const given = alt?.slice(2, -1)
    if (units === 'metric') return given && /\b(cups?|oz)\b/.test(given) ? match.slice(0, -alt!.length) : match
    if (given && (units === 'us' || !/\bcups?\b/.test(given))) {
      const [quantity, ...how] = given.split(', ')
      return how.length ? `${quantity} (${how.join(', ')})` : quantity
    }
    // The words straight after the amount say what is being measured.
    const name = text.slice(at + match.length).split(/[,.;:(]| (?:and|into|to|over|in|until) /)[0].toLowerCase()
    const first = convert(toNumber(a), unit, name, units)
    return join ? range(first, convert(toNumber(b!), unit, name, units), join) : written(first)
  })
  return units === 'metric' ? converted : fixArticles(converted)
}
