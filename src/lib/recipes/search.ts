/**
 * Finds dishes by name or by what is in them. The index is built on the server
 * from the recipes (type-only import: this file ships to the browser, and the
 * recipes themselves are 64 KB), and the search runs in the browser.
 */
import { singularOf } from './scale'
import type { Recipe } from './recipes'

/** `words`: one ingredient per line, lower-case and accent-free, without amounts or units. */
export interface SearchEntry { slug: string; title: string; words: string }
export interface SearchHit { slug: string; title: string; matched: number; of: number }

const MAX_QUERY = 200
const MAX_TERMS = 12

const UNITS = new Set('kg g ml l litre litres tsp tbsp cup cups oz cm mm x'.split(' '))
const FILLER = new Set('a an of to and or the'.split(' '))

/** Lower case, no accents, words only. A typed query keeps what is in brackets; an ingredient line drops it. */
function wordsOf(text: string, keepBrackets = false): string[] {
  const plain = text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  return (keepBrackets ? plain : plain.replace(/\([^)]*\)/g, ' ')).split(/[^a-z0-9]+/).filter(Boolean)
}

const isAmount = (w: string) => /^\d+$/.test(w)

function ingredientWords(line: string): string {
  return wordsOf(line)
    .filter((w) => !isAmount(w) && !UNITS.has(w) && !FILLER.has(w))
    .join(' ')
}

export function searchIndex(recipes: Recipe[]): SearchEntry[] {
  return recipes.map((r) => {
    const lines = new Set<string>()
    const add = (item: string) => {
      const line = ingredientWords(item)
      if (line) lines.add(line)
    }
    const items = r.sections.flatMap((s) => s.groups.flatMap((g) => g.items))
    items.forEach(add)
    // A swap changes what goes in the dish, so it can be found by it.
    if (r.swap) for (const [from, to] of Object.entries(r.swap.replace)) if (items.includes(from)) add(to)
    return { slug: r.slug, title: r.title, words: [...lines].join('\n') }
  })
}

/** One form for a word, singular or plural: "eggs", "berries", "tomatoes", "leaves" all land on their singular. */
function canon(word: string): string {
  const known = singularOf(word)
  if (known !== word || word.length <= 3) return known
  if (/[^aeiou]ies$/.test(word)) return `${word.slice(0, -3)}y`
  if (/(oes|ches|shes|sses|xes)$/.test(word)) return word.slice(0, -2)
  if (/[^su]s$/.test(word)) return word.slice(0, -1)
  return word
}

/** Every typed word starts a word of the line, in order. */
function lineHas(line: string[], term: string[]): boolean {
  let at = 0
  for (const word of term) {
    while (at < line.length && !line[at].startsWith(word)) at++
    if (at === line.length) return false
    at++
  }
  return true
}

function parse(query: string): string[][] {
  const seen = new Set<string>()
  const terms: string[][] = []
  for (const part of query.slice(0, MAX_QUERY).split(',')) {
    const words = wordsOf(part, true).filter((w) => !FILLER.has(w)).map(canon)
    const key = words.join(' ')
    if (words.length === 0 || seen.has(key)) continue
    seen.add(key)
    terms.push(words)
    if (terms.length === MAX_TERMS) break
  }
  return terms
}

export function search(index: SearchEntry[], query: string): SearchHit[] {
  const terms = parse(query)
  if (terms.length === 0) return []
  const scored: { hit: SearchHit; titled: number; order: number }[] = []
  index.forEach((entry, order) => {
    const lines = entry.words.split('\n').map((l) => l.split(' ').map(canon))
    const title = wordsOf(entry.title).map(canon)
    let matched = 0
    let titled = 0
    for (const term of terms) {
      const inTitle = lineHas(title, term)
      if (inTitle) titled++
      if (inTitle || lines.some((l) => lineHas(l, term))) matched++
    }
    if (matched > 0) scored.push({ hit: { slug: entry.slug, title: entry.title, matched, of: terms.length }, titled, order })
  })
  scored.sort((a, b) => b.hit.matched - a.hit.matched || b.titled - a.titled || a.order - b.order)
  return scored.map((s) => s.hit)
}
