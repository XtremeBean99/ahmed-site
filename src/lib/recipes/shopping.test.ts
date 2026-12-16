import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RECIPES, viewRecipe } from './recipes'
import { ingredientParts, liveTicks, shoppingList, shoppingText, withTick } from './shopping'
import { EMPTY, parseSave, withShopping, type CookbookSave } from './store'

const add = (...slugs: string[]) => slugs.map((slug) => ({ slug, scale: 1 }))
const ALL = RECIPES.filter((r) => r.sections.length > 0).map((r) => ({ slug: r.slug, scale: 1 }))
const row = (slugs: string[], key: string, scale = 1) => {
  const list = shoppingList(slugs.map((slug) => ({ slug, scale })), 'metric')
  const rows = [...list.buy, ...list.check].filter((r) => r.key === key)
  assert.ok(rows.length <= 1, `${key} twice`)
  return rows[0]?.text
}

test('the same thing from two dishes is one row, added together', () => {
  assert.equal(row(['brownies', 'hot-cross-buns'], 'unsalted butter'), '240 g unsalted butter')
  assert.equal(row(['brownies', 'hot-cross-buns'], 'egg'), '5 eggs')
  assert.equal(row(['chai-cinnamon-rolls'], 'unsalted butter'), '330 g unsalted butter')
})

test('an egg and an egg yolk are bought separately', () => {
  assert.equal(row(['chai-cinnamon-rolls'], 'egg'), '1 egg')
  assert.equal(row(['chai-cinnamon-rolls'], 'egg yolk'), '1 egg yolk')
  // 47 g of whisked egg is "about 1 egg"; the whole eggs of the curd come on top.
  assert.equal(row(['mango-lemon-tarts'], 'egg'), '3 eggs')
})

test('units that cannot be added are joined', () => {
  assert.equal(row(['brownies', 'marry-me-gnocchi'], 'unsalted butter'), '170 g + 2 tbsp unsalted butter')
})

test('a range takes its top, and the scale in force is used', () => {
  assert.match(row(['focaccia'], 'rosemary')!, /^3 tbsp rosemary/)
  assert.equal(row(['afghan-chicken-curry'], 'mozzarella'), '4 tbsp mozzarella')
  assert.equal(row(['brownies'], 'unsalted butter', 2), '340 g unsalted butter')
})

test('amounts that pass a kilo or a litre are written in kilos and litres', () => {
  assert.equal(row(['chicken-chukani', 'chicken-pot-pie'], 'chicken breast'), '1.5 kg chicken breast')
  assert.equal(row(['lasagna'], 'full cream milk'), '1 litre full cream milk')
})

test('water is left out, but stock or water is stock', () => {
  const everything = shoppingList(ALL, 'metric')
  for (const r of [...everything.buy, ...everything.check]) assert.ok(r.key !== 'water' && !/ water$/.test(r.key) || /stock/.test(r.key), r.key)
  assert.equal(row(['sticky-date-pudding'], 'water'), undefined)
  assert.equal(row(['shakshuka'], 'vegetable stock'), '125 ml vegetable stock')
})

test('things with no amount go under check, and so does a pinch', () => {
  const list = shoppingList(add('lasagna', 'afghan-chicken-curry', 'mango-lemon-tarts'), 'metric')
  assert.ok(list.check.some((r) => r.key === 'salt'))
  assert.ok(list.check.some((r) => r.key === 'black pepper'))
  assert.ok(list.check.some((r) => r.key === 'flaky sea salt'), 'a pinch of flaky salt is a check')
  assert.ok(!list.buy.some((r) => r.key === 'flaky sea salt'))
  assert.ok(list.check.every((r) => !/\d/.test(r.text)))
})

test('the chipotle version lists chipotles and no cayenne', () => {
  const swapped = shoppingList([{ slug: 'chilli-con-carne', scale: 1, version: 'chipotle' }], 'metric')
  const keys = [...swapped.buy, ...swapped.check].map((r) => r.key)
  assert.ok(keys.some((k) => k.startsWith('chipotle')))
  assert.ok(!keys.some((k) => k.includes('cayenne')))
  const plain = shoppingList(add('chilli-con-carne'), 'metric')
  assert.ok([...plain.buy, ...plain.check].some((r) => r.key === 'cayenne pepper'))
  assert.ok(![...plain.buy, ...plain.check].some((r) => r.key.startsWith('chipotle')))
})

test('an unknown slug, or a photo-only dish, adds nothing', () => {
  assert.deepEqual(shoppingList(add('nope'), 'metric'), { buy: [], check: [] })
  assert.deepEqual(shoppingList([], 'metric'), { buy: [], check: [] })
})

test('things that are bought separately stay separate', () => {
  const list = shoppingList(ALL, 'metric')
  const keys = new Set([...list.buy, ...list.check].map((r) => r.key))
  const apart = [
    ['caster sugar', 'brown sugar', 'icing sugar'],
    ['plain flour', 'bread flour', 'wholemeal flour'],
    ['egg', 'egg yolk', 'egg white'],
    ['black pepper', 'cayenne pepper'],
    ['tinned crushed tomato', 'tomato', 'cherry tomato'],
    ['unsalted butter', 'peanut butter', 'block cream cheese', 'sour cream', 'thickened cream', 'full cream milk'],
    ['chicken stock', 'beef stock', 'vegetable stock', 'beef stock cube'],
    ['salt', 'flaky sea salt', 'sea salt'],
  ]
  for (const group of apart) for (const k of group) assert.ok(keys.has(k), `missing ${k}`)
  assert.equal(row(['sandwich-bread'], 'bread flour'), '220 g bread flour')
  assert.equal(row(['sandwich-bread'], 'wholemeal flour'), '200 g wholemeal flour')
  assert.equal(row(['chilli-con-carne'], 'tinned crushed tomato'), '800 g tinned crushed tomato')
})

test('the same product written two ways is one row', () => {
  assert.equal(row(['chai-cinnamon-rolls', 'sandwich-bread', 'pizza'], 'yeast'), '24 g yeast')
  assert.equal(row(['chai-cinnamon-rolls', 'protein-pancakes'], 'vanilla extract'), '3 tsp vanilla extract')
})

test('rows are sorted by name, keys are lower case and unique', () => {
  const list = shoppingList(ALL, 'metric')
  for (const rows of [list.buy, list.check]) {
    const keys = rows.map((r) => r.key)
    assert.deepEqual(keys, [...keys].sort((a, b) => a.localeCompare(b)))
    assert.equal(new Set(keys).size, keys.length)
    for (const k of keys) assert.equal(k, k.toLowerCase())
  }
})

test('in US units nothing is left in grams', () => {
  const list = shoppingList(ALL, 'us')
  assert.ok(list.buy.length > 50)
  for (const r of list.buy) assert.ok(!/(^|\s)(g|kg|ml|litres?)(\s|$)/.test(r.text), r.text)
})

test('spoons from a converted weight join the spoons already counted', () => {
  for (const units of ['us', 'imperial'] as const) {
    for (const r of shoppingList(ALL, units).buy) {
      assert.ok(!/tsp.*tsp|tbsp.*tbsp/.test(r.text), r.text)
    }
  }
  assert.equal(row(['brownies', 'banana-bread', 'chai-cinnamon-rolls'], 'vanilla extract'), '5 tsp vanilla extract')
})

test('US butter is a cup measure', () => {
  const list = shoppingList(add('brownies', 'marry-me-gnocchi'), 'us')
  assert.equal(list.buy.find((r) => r.key === 'unsalted butter')?.text, '3/4 cup + 2 tbsp unsalted butter')
})

const keysOf = (slug: string, scale: number, version?: string) => {
  const list = shoppingList([{ slug, scale, ...(version ? { version } : {}) }], 'metric')
  return [...list.buy.map((r) => `buy:${r.key}`), ...list.check.map((r) => `check:${r.key}`)].sort()
}

test('every ingredient line of every recipe is bought, checked or water, at any scale', () => {
  for (const recipe of RECIPES) {
    for (const swapped of recipe.swap ? [false, true] : [false]) {
      for (const scale of [1, 0.25, 0.5, 1.48, 1.5, 4]) {
        const lines = viewRecipe(recipe, { units: 'metric', swapped, scale }).sections.flatMap((s) => s.groups.flatMap((g) => g.items))
        for (const line of lines) assert.ok(ingredientParts(line).length > 0, `${recipe.slug} x${scale}: ${line}`)
      }
    }
  }
})

test('scaling never adds or loses a row', () => {
  for (const recipe of RECIPES.filter((r) => r.sections.length > 0)) {
    for (const version of recipe.swap ? [undefined, recipe.swap.id] : [undefined]) {
      const base = keysOf(recipe.slug, 1, version)
      for (const scale of [0.25, 0.5, 1.48, 1.5, 4]) assert.deepEqual(keysOf(recipe.slug, scale, version), base, `${recipe.slug} ${version ?? ''} x${scale}`)
    }
  }
})

test('a bracketed egg count is read at any scale', () => {
  const one = (line: string) => ingredientParts(line).map((p) => `${p.kind}:${p.key}:${p.amount ? `${p.amount.n}${p.amount.unit}` : ''}`)
  assert.deepEqual(one('12 g whisked egg (about 1/4 egg)'), ['buy:egg:0.25'])
  assert.deepEqual(one('71 g whisked egg (about 1 1/2 eggs)'), ['buy:egg:1.5'])
  assert.deepEqual(one('47 g whisked egg (about 1 egg)'), ['buy:egg:1'])
  assert.equal(row(['mango-lemon-tarts'], 'egg', 1.5), '4 1/2 eggs')
})

test('line by line: what is dropped and what is split', () => {
  const one = (line: string) => ingredientParts(line).map((p) => `${p.kind}:${p.key}:${p.amount ? `${p.amount.n}${p.amount.unit}` : ''}`)
  assert.deepEqual(one('1 egg and 1 egg yolk'), ['buy:egg:1', 'buy:egg yolk:1'])
  assert.deepEqual(one('170 g butter, sliced'), ['buy:butter:170g'])
  assert.deepEqual(one('60 g egg whites'), ['buy:egg white:60g'])
  assert.deepEqual(one('1 egg beaten with 1 tbsp milk'), ['buy:egg:1', 'buy:milk:1tbsp'])
  assert.deepEqual(one('350 g water, warm'), ['water:water:'])
  assert.deepEqual(one('250 ml boiling water'), ['water:water:'])
  assert.deepEqual(one('About 60 ml ice water'), ['water:water:'])
  assert.deepEqual(one('Salt and pepper'), ['check:salt:', 'check:black pepper:'])
  assert.deepEqual(one('Sour cream, cheese and coriander'), ['check:sour cream:', 'check:cheese:', 'check:coriander:'])
  assert.deepEqual(one('Salami, sliced'), ['check:salami:'])
  assert.deepEqual(one('A small pinch of salt'), ['check:salt:'])
  assert.deepEqual(one('2 to 3 tbsp rosemary leaves'), ['buy:rosemary:3tbsp'])
  assert.deepEqual(one('1 jar chipotle peppers in adobo sauce, chopped, sauce and all'), ['buy:chipotle pepper:1jar'])
  assert.deepEqual(one('800 g tinned crushed tomato'), ['buy:tinned crushed tomato:800g'])
  assert.deepEqual(one('440 g bread or plain flour'), ['buy:plain flour:440g'])
  assert.deepEqual(one('1 kg beef chuck roast'), ['buy:beef chuck roast:1000g'])
})

test('optional extras and alternatives stay off the list', () => {
  const keys = (slug: string) => {
    const list = shoppingList(add(slug), 'metric')
    return [...list.buy, ...list.check].map((r) => r.key)
  }
  for (const [slug, extra] of [['protein-pancakes', /banana/], ['choc-chip-cookies', /nutella|brownie|sprinkle/i], ['pizza', /tomato|garlic|oregano/]] as const) {
    assert.ok(!keys(slug).some((k) => extra.test(k)), slug)
  }
  assert.ok(keys('pizza').includes('pizza sauce'))
  // Whoever titles a section "Optional: ..." means it.
  for (const r of RECIPES) for (const s of r.sections) if (s.title?.startsWith('Optional')) assert.ok(s.optional, r.slug)
})

test('the berry pie lists its berries as one thing to buy', () => {
  const list = shoppingList(add('berry-lattice-pie'), 'metric')
  assert.equal(list.buy.find((r) => /berr/.test(r.key))?.text, '800 g mixed berries')
  assert.deepEqual(list.check, [])
})

test('a part made from another part of the dish is not bought again', () => {
  const list = shoppingList(add('cherry-almond-tarts'), 'metric')
  const keys = [...list.buy, ...list.check].map((r) => r.key)
  assert.ok(!keys.some((k) => /purée|cherry juice|from above/.test(k)), keys.join())
  assert.equal(list.buy.find((r) => /sour cherry/.test(r.key))?.text, '1 jar pitted sour cherries')
  assert.equal(list.buy.find((r) => r.key === 'sweet cherry')?.text, '350 g sweet cherries')
})

test('the text to copy lists what to buy, then what to check', () => {
  const text = shoppingText({ buy: [{ key: 'a', text: '1 a', tick: '' }, { key: 'b', text: '2 b', tick: '' }], check: [{ key: 'c', text: 'c', tick: 'check:c:' }] }, 'Check you have')
  assert.equal(text, '1 a\n2 b\n\nCheck you have\nc')
  assert.equal(shoppingText({ buy: [], check: [{ key: 'c', text: 'c', tick: 'check:c:' }] }, 'Check you have'), 'Check you have\nc')
  assert.equal(shoppingText({ buy: [], check: [] }, 'Check you have'), '')
})

test('US amounts are worked out from the name as written, plural and all', () => {
  const us = (slug: string, key: string) => shoppingList(add(slug), 'us').buy.find((r) => r.key === key)?.text
  assert.equal(us('protein-cheesecake', 'vanilla extract'), '1 1/2 tsp vanilla extract')
  const cups = (key: RegExp) => shoppingList(ALL, 'us').buy.filter((r) => key.test(r.key)).map((r) => r.text)
  for (const key of [/^blueberry$/, /^raisin$/, /date$/, /chocolate chip$/]) {
    const texts = cups(key)
    assert.ok(texts.length > 0, `${key} is on the list`)
    for (const text of texts) assert.match(text, /\b(cups?|tbsp)\b/, text)
  }
})

const tickOf = (save: Pick<CookbookSave, 'shopping'>, key: string, group: 'buy' | 'check' = 'buy', units: 'metric' | 'us' | 'imperial' = 'metric') =>
  shoppingList(save.shopping, units)[group].find((r) => r.key === key)!.tick

test('a tick is for one amount: it lapses when the total changes and survives a change of units', () => {
  const one = withShopping(EMPTY, 'brownies', 1)
  const tick = tickOf(one, 'unsalted butter')
  assert.equal(tickOf(one, 'unsalted butter', 'buy', 'us'), tick)
  assert.equal(tickOf(one, 'unsalted butter', 'buy', 'imperial'), tick)
  const more = withShopping(one, 'lasagna', 3)
  assert.notEqual(tickOf(more, 'unsalted butter'), tick)
  assert.notEqual(tickOf(withShopping(one, 'brownies', 2), 'unsalted butter'), tick)
  // Units that cannot be added count too: the gnocchi only adds spoons of butter.
  assert.notEqual(tickOf(withShopping(one, 'marry-me-gnocchi', 1), 'unsalted butter'), tick)
  // The order the dishes were added in does not matter.
  assert.equal(tickOf(withShopping(withShopping(EMPTY, 'lasagna', 3), 'brownies', 1), 'unsalted butter'), tickOf(more, 'unsalted butter'))
})

test('a thing to buy and the same thing to check have their own ticks', () => {
  const save = { ...EMPTY, shopping: ALL }
  const list = shoppingList(save.shopping, 'metric')
  const both = list.buy.filter((r) => list.check.some((c) => c.key === r.key))
  assert.ok(both.length > 0)
  const ticks = [...list.buy, ...list.check].map((r) => r.tick)
  assert.equal(new Set(ticks).size, ticks.length)
})

test('ticking toggles one row and drops ticks that match no row', () => {
  const save: CookbookSave = { ...withShopping(EMPTY, 'brownies', 1), ticked: ['butter', 'buy:gone:5g'] }
  const tick = tickOf(save, 'unsalted butter')
  const on = withTick(save, tick)
  assert.deepEqual(on.ticked, [tick])
  assert.deepEqual(withTick(on, tick).ticked, [])
  // The total moved in another tab while this row was on screen: the old row cannot be ticked any more.
  assert.deepEqual(withTick(withShopping(on, 'lasagna', 3), tick).ticked, [])
  assert.deepEqual(liveTicks([tick, 'nope'], on.shopping), [tick])
})

test('every tick of the longest possible list survives a save', () => {
  const shopping = ALL.map((e) => ({ ...e, scale: 3.97 }))
  const list = shoppingList(shopping, 'metric')
  const ticked = [...list.buy, ...list.check].map((r) => r.tick)
  const save = parseSave(JSON.stringify({ ...EMPTY, shopping, ticked }), 0)
  assert.equal(save.shopping.length, ALL.length)
  assert.deepEqual(save.ticked, ticked)
})
