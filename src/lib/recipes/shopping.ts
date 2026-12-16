/**
 * Adds the ingredient lines of the chosen dishes into one shopping list. It reads
 * the recipes' own text (metric, at the scale and version that were saved) and writes
 * the totals back in the visitor's units, so no recipe needs a second, structured form.
 */
import { recipeBySlug, viewRecipe } from './recipes'
import { agree, amountText, singularOf } from './scale'
import type { CookbookSave, ShoppingEntry } from './store'
import { NUMBER, convertText, toNumber, type UnitSystem } from './units'

/**
 * `key` is the normalised name: the same thing in two dishes has one key. `tick` is what a tick is saved as:
 * the group, the key and the metric total, so it lapses when the amount changes but not when the units do.
 */
export interface ShoppingRow { key: string; text: string; tick: string }
export interface ShoppingList { buy: ShoppingRow[]; check: ShoppingRow[] }

export interface Part {
  kind: 'buy' | 'check' | 'water'
  key: string
  /** The name as the recipe wrote it, without the descriptors. */
  name: string
  /** g and ml (kilos and litres folded in), tsp, tbsp, a container such as "jar", or '' for a count. */
  amount?: { n: number; unit: string }
}

/** How a thing is prepared or how it looks, not what it is: never part of the name. */
const DESCRIPTORS = new Set(
  ('softened cold warm lukewarm melted fresh very small large whole ripe steamed instant dry ' +
    'grated chopped diced minced sliced cubed mashed thick separated peeled crumbled finely coarsely roughly thickly').split(' '),
)
// "tinned" and "canned" are kept on purpose: tinned crushed tomato is not a tomato.
const WATER_WORDS = new Set(['water', 'ice', 'boiling', 'hot'])
const CONTAINERS = /^(jar|can|tin|slice|packet|bag|tub)s?(?![a-z])(?: of)? ?/i
const PINCH = /^(?:(?:small|large) )?(?:pinch(?:es)?|handful|splash)(?: of)? ?/i
/** Shared last words: "dark or milk chocolate" is dark chocolate, "cream or full cream milk" is cream. */
const SHARED_HEAD = /(flour|chocolate)$/
/** Names that are one product written two ways. Whole-name match, after descriptors and plurals. */
const ALIASES: Record<string, string> = {
  flour: 'plain flour',
  vanilla: 'vanilla extract',
  'fine salt': 'salt',
  'sea salt flake': 'flaky sea salt',
  'flaky salt': 'flaky sea salt',
  'light brown sugar': 'brown sugar',
  'strong coffee': 'strong black coffee',
  pepper: 'black pepper',
  oregano: 'dried oregano',
  'crushed ginger and garlic': 'ginger garlic paste',
  'mango flesh': 'mango',
}

/** "200 g sour cherry purée, made above" */
const FROM_ABOVE = /, (?:made|saved) above$/

const AMOUNT = new RegExp(`^(${NUMBER})(?: to (${NUMBER}))?(?: ?(kg|g|ml|litres?|tsp|tbsp)(?![A-Za-z]))? ?(.*)$`)

function singularKey(word: string): string {
  const known = singularOf(word)
  if (known !== word) return known
  if (word === 'halves') return 'half'
  if (/[^aeiou]ies$/.test(word)) return `${word.slice(0, -3)}y`
  if (/oes$/.test(word)) return word.slice(0, -2)
  if (/s$/.test(word) && !/(ss|us|is)$/.test(word)) return word.slice(0, -1)
  return word
}

/** The name of one thing: cut at the first "in", "to", "for"; descriptors dropped; "or" settled. */
function nameOf(raw: string): { key: string; name: string } | 'water' | null {
  let text = raw.split(/ (?:in|to|for|plus|if) /)[0].trim()
  const alternatives = text.split(/ or /)
  if (alternatives.length > 1) {
    const first = alternatives[0]
    const last = alternatives[alternatives.length - 1]
    // "bread or plain flour": plain flour is what everyone has, and it is offered. "dark or milk chocolate": dark.
    if (!first.includes(' ') && /^plain /i.test(last)) text = last
    else if (!first.includes(' ') && last.includes(' ') && SHARED_HEAD.test(last)) text = `${first} ${last.split(' ').pop()}`
    else text = first
  }
  const words = text.split(/\s+/).filter((w) => w && !DESCRIPTORS.has(w.toLowerCase()))
  if (words.length === 0) return null
  const lower = words.map((w) => w.toLowerCase().replace('canned', 'tinned'))
  if (lower[lower.length - 1] === 'water' && lower.every((w) => WATER_WORDS.has(w) || DESCRIPTORS.has(w))) return 'water'

  // "basil leaves" and "basil" are one thing to buy, but a bay leaf is not a bay.
  if (lower.length > 1 && /^leaf|leaves$/.test(lower[lower.length - 1]) && lower[lower.length - 2] !== 'bay') {
    lower.pop()
    // The name as written keeps its "leaves"; only the key forgets them.
  }
  lower[lower.length - 1] = singularKey(lower[lower.length - 1])
  let key = lower.join(' ')
  let name = words.join(' ')
  const alias = ALIASES[key]
  if (alias) key = name = alias
  return { key, name }
}

/** An amountless line: "Salt and pepper" is two things, and a trailing "sliced" or "to serve" is not one. */
function checkParts(line: string): Part[] {
  const parts: Part[] = []
  line.split(/,\s*/).forEach((segment, i) => {
    const text = segment.replace(/^and /i, '')
    if (i > 0 && (/^(?:to|for|in|if|plus|optional)\b/i.test(text) || /^\w{3,}ed\b/i.test(text))) return
    for (const one of text.replace(/^an? /i, '').replace(PINCH, '').split(/ and /)) {
      const found = nameOf(one)
      if (found && found !== 'water') parts.push({ kind: 'check', key: found.key, name: lowerFirst(found.name) })
      else if (found) parts.push({ kind: 'water', key: 'water', name: 'water' })
    }
  })
  return parts
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1)

function amountPart(segment: string): Part[] {
  const m = AMOUNT.exec(segment.replace(/^about /i, ''))
  if (!m) return checkParts(segment)
  const [, a, b, spoken, restText] = m
  let n = toNumber(b ?? a)
  let unit = spoken ?? ''
  if (unit === 'kg') [n, unit] = [n * 1000, 'g']
  else if (/^litre/.test(unit)) [n, unit] = [n * 1000, 'ml']

  let rest = restText.split(',')[0]
  if (!unit && PINCH.test(rest)) return checkParts(restText)
  if (!unit) {
    rest = rest.replace(/^(?:(?:thick|thin|small|large) )+/i, '')
    const container = CONTAINERS.exec(rest)
    if (container) [unit, rest] = [container[1].toLowerCase(), rest.slice(container[0].length)]
  }
  const found = nameOf(rest)
  if (!found) return []
  if (found === 'water') return [{ kind: 'water', key: 'water', name: 'water' }]
  return [{ kind: 'buy', key: found.key, name: found.name, amount: { n, unit } }]
}

/** What one ingredient line asks you to buy, check you have, or ignore (water). */
export function ingredientParts(line: string): Part[] {
  // Made or kept from an earlier part of the same dish, whose own ingredients are already on the list.
  if (FROM_ABOVE.test(line)) return [{ kind: 'water', key: 'from above', name: 'from above' }]
  // "47 g whisked egg (about 1 egg)": the bracket says how many to count, in whatever fraction scaling wrote.
  const counted = new RegExp(`^\\S+ g (.+?) \\(about (${NUMBER}) ([a-z]+)\\)`).exec(line)
  const lastWord = counted?.[1].split(' ').pop() ?? ''
  const text = counted && singularOf(lastWord) === singularOf(counted[3]) ? `${counted[2]} ${counted[3]}` : line
  const clean = text.replace(/\s*\([^()]*\)/g, '').trim()
  // A number straight after the "and" means another thing; "salt and pepper" does not split here.
  return clean.split(/ (?:and|beaten with) (?=\d)/).flatMap((segment) => (/^(?:about )?\d/i.test(segment) ? amountPart(segment) : checkParts(segment)))
}

const ORDER = ['g', 'ml', 'tsp', 'tbsp']

interface Total { name: string; amounts: Map<string, number> }

function piece(unit: string, n: number): string {
  if (unit === 'g') return n >= 1000 ? `${amountText(n / 1000, 'kg')} kg` : `${amountText(n, 'g')} g`
  if (unit === 'ml') {
    if (n < 1000) return `${amountText(n, 'ml')} ml`
    const litres = amountText(n / 1000, 'litre')
    return `${litres} ${toNumber(litres) > 1 ? 'litres' : 'litre'}`
  }
  const shown = amountText(n, unit)
  if (unit === 'tsp' || unit === 'tbsp') return `${shown} ${unit}`
  if (!unit) return shown
  const many = toNumber(shown) > 1
  const word = agree(unit, many)
  return `${shown} ${many && word === unit ? `${unit}s` : word}`
}

function rowText(total: Total, units: UnitSystem): string {
  const amounts = new Map(total.amounts)
  // Grams and millilitres written in another system; a result in spoons joins the spoons already counted.
  const converted: string[] = []
  if (units !== 'metric') {
    for (const unit of ['g', 'ml']) {
      const n = amounts.get(unit)
      if (n === undefined) continue
      // The name decides how much a cup of it weighs, so convert with it and take it off again. It has to be
      // the name as written: units.ts knows "blueberries", not "blueberry".
      const text = convertText(`${piece(unit, n)} ${total.name}`, units)
      if (!text.endsWith(` ${total.name}`)) continue
      const written = text.slice(0, -total.name.length - 1)
      const spoons = new RegExp(`^(${NUMBER}) (tsp|tbsp)$`).exec(written)
      amounts.delete(unit)
      if (spoons) amounts.set(spoons[2], (amounts.get(spoons[2]) ?? 0) + toNumber(spoons[1]))
      else converted.push(written)
    }
  }
  const rank = (u: string) => (ORDER.includes(u) ? ORDER.indexOf(u) : u === '' ? 99 : ORDER.length)
  const pieces = [...amounts].sort(([a], [b]) => rank(a) - rank(b)).map(([unit, n]) => piece(unit, n))
  // A count comes last, so the name follows it and takes its number.
  const name = amounts.has('') ? agree(total.name, toNumber(amountText(amounts.get('')!, '')) > 1) : total.name
  return `${[...converted, ...pieces].join(' + ')} ${name}`
}

const tickFor = (group: 'buy' | 'check', key: string, amounts: [string, number][] = []) =>
  `${group}:${key}:${amounts.map(([unit, n]) => `${+n.toFixed(2)}${unit}`).sort().join('+')}`

export function shoppingList(entries: ShoppingEntry[], units: UnitSystem): ShoppingList {
  const buy = new Map<string, Total>()
  const check = new Map<string, string>()
  for (const entry of entries) {
    const recipe = recipeBySlug(entry.slug)
    if (!recipe) continue
    const swapped = !!recipe.swap && recipe.swap.id === entry.version
    const view = viewRecipe(recipe, { units: 'metric', swapped, scale: entry.scale })
    for (const section of view.sections) {
      if (section.optional) continue
      for (const group of section.groups) {
        for (const line of group.items) {
          for (const part of ingredientParts(line)) {
            if (part.kind === 'water') continue
            if (part.kind === 'check' || !part.amount) {
              if (!check.has(part.key)) check.set(part.key, part.name)
              continue
            }
            const total = buy.get(part.key) ?? { name: part.name, amounts: new Map<string, number>() }
            total.amounts.set(part.amount.unit, (total.amounts.get(part.amount.unit) ?? 0) + part.amount.n)
            buy.set(part.key, total)
          }
        }
      }
    }
  }
  const byKey = (a: ShoppingRow, b: ShoppingRow) => a.key.localeCompare(b.key)
  return {
    buy: [...buy].map(([key, total]) => ({ key, text: rowText(total, units), tick: tickFor('buy', key, [...total.amounts]) })).sort(byKey),
    check: [...check].map(([key, text]) => ({ key, text, tick: tickFor('check', key) })).sort(byKey),
  }
}

/** The ticks that still match a row of these dishes. */
export function liveTicks(ticked: string[], shopping: ShoppingEntry[]): string[] {
  const { buy, check } = shoppingList(shopping, 'metric')
  const rows = new Set([...buy, ...check].map((r) => r.tick))
  return ticked.filter((t) => rows.has(t))
}

/** Ticks a row, or unticks it, and drops ticks that match no row any more. */
export function withTick(save: CookbookSave, tick: string): CookbookSave {
  const ticked = save.ticked.includes(tick) ? save.ticked.filter((t) => t !== tick) : [...save.ticked, tick]
  return { ...save, ticked: liveTicks(ticked, save.shopping) }
}

/** The list as plain text, to paste into a message or a notes app. */
export function shoppingText(list: ShoppingList, checkHeading: string): string {
  const parts = [list.buy.map((r) => r.text).join('\n'), list.check.length ? [checkHeading, ...list.check.map((r) => r.text)].join('\n') : '']
  return parts.filter(Boolean).join('\n\n')
}
