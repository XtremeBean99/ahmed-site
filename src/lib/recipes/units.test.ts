import assert from 'node:assert/strict'
import { test } from 'node:test'
import { RECIPES, stepText, viewRecipe } from './recipes'
import { convertText, type UnitSystem } from './units'

const cases: [input: string, metric: string, us: string, imperial: string][] = [
  ['500 g plain flour', '500 g plain flour', '4 cups plain flour', '17 1/2 oz plain flour'],
  ['250 ml lukewarm milk', '250 ml lukewarm milk', '1 cup lukewarm milk', '9 fl oz lukewarm milk'],
  ['60 g sugar', '60 g sugar', '5 tbsp sugar', '2 oz sugar'],
  ['100 g butter, to brown', '100 g butter, to brown', '7 tbsp butter, to brown', '3 1/2 oz butter, to brown'],
  ['7 g instant dry yeast', '7 g instant dry yeast', '2 1/4 tsp instant dry yeast', '2 1/4 tsp instant dry yeast'],
  ['1.4 kg beef chuck roast', '1.4 kg beef chuck roast', '3 lb beef chuck roast', '3 lb beef chuck roast'],
  ['800 g tinned crushed tomato', '800 g tinned crushed tomato', '28 oz tinned crushed tomato', '28 oz tinned crushed tomato'],
  ['1 litre milk', '1 litre milk', '4 1/4 cups milk', '35 fl oz milk'],
  ['90 to 120 ml water', '90 to 120 ml water', '1/3 to 1/2 cup water', '3 1/4 to 4 1/4 fl oz water'],
  // A cup or ounce figure the recipe already gives wins over a calculated one.
  ['220 g (1 cup, packed) brown sugar', '220 g brown sugar', '1 cup (packed) brown sugar', '7 3/4 oz brown sugar'],
  ['450 g (16 oz) cottage cheese', '450 g cottage cheese', '16 oz cottage cheese', '16 oz cottage cheese'],
  ['3 g (1 tsp) powdered gelatine', '3 g (1 tsp) powdered gelatine', '1 tsp powdered gelatine', '1 tsp powdered gelatine'],
  // Oven temperatures go to the usual dial settings.
  ['Bake at 180°C for 25 minutes.', 'Bake at 180°C for 25 minutes.', 'Bake at 350°F for 25 minutes.', 'Bake at 350°F for 25 minutes.'],
  ['Bake at 160°C fan (175°C conventional).', 'Bake at 160°C fan (175°C conventional).', 'Bake at 325°F fan (350°F conventional).', 'Bake at 325°F fan (350°F conventional).'],
  ['about 240 to 250°C', 'about 240 to 250°C', 'about 475°F', 'about 475°F'],
  ['it reaches 82°C', 'it reaches 82°C', 'it reaches 180°F', 'it reaches 180°F'],
  ['a 13 x 26 cm (2 litre) loaf tin', 'a 13 x 26 cm (2 litre) loaf tin', 'a 5 x 10 in (8 1/2 cups) loaf tin', 'a 5 x 10 in (70 1/2 fl oz) loaf tin'],
  ['Roll to 3 mm thick.', 'Roll to 3 mm thick.', 'Roll to 1/8 in thick.', 'Roll to 1/8 in thick.'],
  ['dough sits 2 to 3 cm above', 'dough sits 2 to 3 cm above', 'dough sits 3/4 to 1 1/4 in above', 'dough sits 3/4 to 1 1/4 in above'],
  // "a" and "an" follow the new number.
  ['line an 18 cm springform tin', 'line an 18 cm springform tin', 'line a 7 in springform tin', 'line a 7 in springform tin'],
  ['line a 20 cm square tin', 'line a 20 cm square tin', 'line an 8 in square tin', 'line an 8 in square tin'],
  // Nothing to convert.
  ['1 to 2 tsp cayenne pepper, to taste', '1 to 2 tsp cayenne pepper, to taste', '1 to 2 tsp cayenne pepper, to taste', '1 to 2 tsp cayenne pepper, to taste'],
  ['400 g 00 or plain flour', '400 g 00 or plain flour', '3 1/4 cups 00 or plain flour', '14 oz 00 or plain flour'],
]

for (const [input, metric, us, imperial] of cases) {
  test(`converts "${input}"`, () => {
    assert.equal(convertText(input, 'metric'), metric)
    assert.equal(convertText(input, 'us'), us)
    assert.equal(convertText(input, 'imperial'), imperial)
  })
}

/** Every line a visitor can read on a recipe page, in one unit system. */
function lines(units: UnitSystem): string[] {
  return RECIPES.flatMap((recipe) =>
    [false, true].flatMap((swapped) => {
      const r = viewRecipe(recipe, { units, swapped })
      return [
        r.makes ?? '',
        ...(r.notes ?? []),
        ...r.sections.flatMap((s) => [...s.groups.flatMap((g) => g.items), ...s.steps.map(stepText), ...(s.notes ?? [])]),
      ]
    }),
  )
}

test('no metric unit is left in the US or imperial views', () => {
  for (const units of ['us', 'imperial'] as const) {
    for (const line of lines(units)) assert.doesNotMatch(line, /\d\s*(g|kg|ml|cm|mm|litres?)\b|°C/, `${units}: ${line}`)
  }
})

test('no cup measure is left in the metric view', () => {
  for (const line of lines('metric')) assert.doesNotMatch(line, /\bcups?\b/, line)
})

test('no amount rounds away to nothing', () => {
  for (const units of ['us', 'imperial'] as const) {
    for (const line of lines(units)) assert.doesNotMatch(line, /(^|\s)0\s+(tsp|tbsp|cups?|oz|lb|in|fl oz)\b|NaN|undefined/, `${units}: ${line}`)
  }
})
