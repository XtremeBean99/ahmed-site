# Cookbook Tools Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let people scale, time, cook from, shop for, search and annotate the recipes, with three tie-ins to the room.

**Architecture:** Pure, tested modules in `src/lib/recipes/` read the existing recipe text. Scale and tin live in the
address and render on the server. Everything saved goes through one browser store that tabs share through `storage`
events, which is how the room sees a timer started in the cookbook.

**Tech Stack:** Next.js 15, React 19 (`useSyncExternalStore`), Tailwind, `node:test` via `tsx`, sharp (sprite only).

**Spec:** `docs/superpowers/specs/2026-12-12-cookbook-tools-design.md`

## Global Constraints

- No new dependencies, API routes or server state.
- Units, version, scale and tin work without JavaScript.
- One storage key, `room-recipes-v1`. Room prefs and other keys are untouched.
- `src/components/room/*` must not import `recipes.ts` (64 KB); the room uses only `store.ts`, `timers.ts`, `rainy.ts`.
- Visitor copy in `en.ts` (`recipes` or `room`), no em dashes. Tap targets at least 38 px, inputs 16 px text.
- Reduced motion through `@/lib/use-reduced-motion`; it never disables timers or the wake lock.
- Do not commit or push (owner's rule). Each task ends at its checks instead.

## Review Focus

1. A scaled recipe read in US cups: bracketed figures must scale too, not show the original cup amount (Task 1).
2. A phone locked past the end of a timer: it shows done on return, never a negative time (Task 3).
3. Two cookbook tabs changing different things: neither overwrites the other (Task 3).
4. Nonsense in the address (`scale=abc`, `0`, `999`, repeated keys, `tin=20x`): the plain 1x recipe (Task 2).
5. Corrupt or blocked storage: pages still work, with an empty or temporary list (Task 3).

## Phases

Tasks 1 to 7 are the cooking set, 8 and 9 finding and keeping, 10 and 11 the room, 12 the wrap-up. The work can stop
and ship after task 7 or 9, if task 12 is then run for what exists.

## Files

| File | Job |
|---|---|
| `src/lib/recipes/scale.ts`, `tins.ts`, `times.ts`, `timers.ts`, `shopping.ts`, `search.ts`, `rainy.ts` | Pure logic, each with a `.test.ts` |
| `src/lib/recipes/store.ts`, `use-cookbook.ts` | Saved data, and its React hook |
| `src/lib/recipes/chime.ts` | Synthesized alarm sound |
| `src/components/recipes/*.tsx` | `TimerBar`, `TimedText`, `CookMode`, `ShoppingButton`, `ShoppingList`, `PrintButton`, `ContentsSearch`, `FavouriteButton`, `FavouriteList`, `RecipeNote` (client components) |
| `src/app/recipes/layout.tsx`, `src/app/recipes/shopping/page.tsx` | Timer bar on every recipe page; the list page |
| `src/components/room/RoomTimer.tsx`, `src/lib/room/use-kitchen-timers.ts`, `scripts/draw-timer.mjs` | Room tie-ins |

---

### Task 1: Scaling engine

**Files:** Create `src/lib/recipes/scale.ts`, `scale.test.ts`. Modify `recipes.ts`, `units.ts`, `recipes.test.ts`.

**Interfaces (produces):**

```ts
export const SCALES = [0.5, 1, 2, 3] as const
export function asScale(value: unknown): number            // 0.25 to 4, else 1
export function scaleText(text: string, scale: number): string   // every amount in an ingredient or "makes" line
export function scaleMarked(text: string, scale: number): string // only amounts inside {braces}; always drops the braces
export function usesOven(r: Recipe): boolean               // a step matches /\b(bake|oven)\b/i
// recipes.ts: scale is optional and defaults to 1
viewRecipe(r, { units, swapped, scale }: { units: UnitSystem; swapped: boolean; scale?: number }): Recipe
// units.ts: now exported
export const NUMBER: string; export function toNumber(text: string): number; export function mixed(x: number): string
```

- [ ] **Step 1: Set up.** `npm ci` (this worktree has no `node_modules`), then `npm run test:recipes` passes.
- [ ] **Step 2: Write the failing tests** (`scaleText(line, scale)` equals):

```ts
['500 g plain flour', 2, '1000 g plain flour'],
['220 g (1 cup, packed) brown sugar', 2, '440 g (2 cups, packed) brown sugar'],
['1 egg and 1 egg yolk', 2, '2 eggs and 2 egg yolks'],
['2 eggs', 0.5, '1 egg'],
['1 fresh mango, finely diced', 2, '2 fresh mangoes, finely diced'],
['2 bay leaves', 0.5, '1 bay leaf'],
['1 loaf, 8 serves', 2, '2 loaves, 16 serves'],
['125 to 375 ml (1/2 to 1 1/2 cups) water', 2, '250 to 750 ml (1 to 3 cups) water'],
['1 litre milk', 0.5, '500 ml milk'],
['1 kg beef mince', 0.5, '500 g beef mince'],
['1.5 g agar-agar powder', 0.5, '0.8 g agar-agar powder'],
['170 g butter, melted and cooled for 5 minutes', 2, '340 g butter, melted and cooled for 5 minutes'],
['400 g 00 or plain flour, plus more for dusting', 2, '800 g 00 or plain flour, plus more for dusting'],
['12 mini tarts, about 7 cm', 0.5, '6 mini tarts, about 7 cm'],
['About 60 ml ice water', 2, 'About 120 ml ice water'],
['A pinch of salt', 3, 'A pinch of salt'],
```

  Also: scale 1 returns every line in `RECIPES` unchanged. `scaleMarked('Melt the {100 g} butter for 5 minutes.', 2)`
  is `'Melt the 200 g butter for 5 minutes.'`. `asScale`: `'2'` 2, `'0.5'` 0.5, `'abc'`, `'0'`, `'999'`, `['2','3']`
  and `undefined` all 1. Through `viewRecipe` at 2x in US units, banana bread's sugar is `2 cups (packed) brown sugar`.
  No viewed recipe or JSON-LD, at any scale, contains `{` or `}`. The cookie step still says `about 60 g` at 2x.
- [ ] **Step 3:** `npm run test:recipes` fails: module not found.
- [ ] **Step 4: Implement.** One regex: a number, optional ` to ` or ` x ` and a second number, optional unit
  (`kg g ml litre(s) tsp tbsp cup(s) oz`), then the words up to the next digit, comma, semicolon or bracket. Leave the
  match alone for `00`, or before `cm`, `mm`, `°C`, `minute(s)`, `hour(s)`. Rounding, at any scale but 1:
  - g and ml: to 0.1 under 10, to 1 under 100, to 5 above. Under 1 kg or 1 litre becomes g or ml.
  - spoons, cups, oz: `mixed()`, at least 1/16. Never convert teaspoons to tablespoons (an Australian tablespoon is 4).
  - no unit: nearest half, or `mixed()` under 1. Then make the last known noun before `of`, `in`, `with`, `and`, `or`
    or `beaten` agree: plural when the (top) amount is over 1. Word list: egg, yolk, onion, capsicum, carrot, banana,
    clove, stick, slice, jar, cube, bag, tray, tub, serve, pizza, loaf/loaves, leaf/leaves, tomato, mango, pinch,
    chilli/chillies, glass.
  - `viewRecipe`: swap the line, then scale, then `convertText`. Items and `makes` use `scaleText`; steps and notes use
    `scaleMarked`. `stepText` strips braces, which also keeps them out of the JSON-LD.
- [ ] **Step 5: Mark the amounts in `recipes.ts`.**
  - Steps: chai rolls `{100 g}` and `{10 to 12 rolls}`; focaccia `{2 tbsp}`; hot cross buns `{14 to 16}`; chilli
    `{125 ml (1/2 cup)}` and `{375 ml (1 1/2 cups)}`; chukani `{2 tbsp}`; shakshuka `{4}` dents; tarts `{12}` rings;
    coffee dessert `{200 ml}`; berry pie `{70 g (1/2 cup)}`.
  - Tart notes: `{40 g}`, `{10 g}`, `{3 g (1 tsp)}`, `{15 g}`, `{8 g}`.
  - Other notes: sandwich bread `{420 g}`, gnocchi `{500 g}`. No other note holds an ingredient amount.
- [ ] **Step 6:** `npm run test:recipes` and `npm run type-check` pass.

### Task 2: Scale and tin controls

**Files:** Create `src/lib/recipes/tins.ts`, `tins.test.ts`. Modify `recipes.ts` (`tin` field, `recipeHref`),
`src/app/recipes/[slug]/page.tsx`, `en.ts`, `recipes.test.ts`.

**Interfaces:** consumes `asScale`, `SCALES`, `usesOven`, `viewRecipe`. Produces:

```ts
export type Tin = { shape: 'round'; across: number } | { shape: 'rect'; width: number; length: number } // cm
export function parseTin(size: unknown, shape: unknown): Tin | null // each side 8 to 60
export function tinScale(from: Tin, to: Tin): number | null        // area ratio, 2 decimals; null outside 0.25 to 4
export function tinName(t: Tin): string                             // '20 x 30 cm', 'round 20 cm'
// recipes.ts
interface Recipe { tin?: Tin }
recipeHref(slug, { units, version, scale }) // scale left out when 1
```

- [ ] **Step 1: Write the failing tests.** `parseTin('20 x 30', undefined)` and `'20x30'` give rect 20, 30;
  `('20','round')` round 20; `('20','square')` and `('20', undefined)` rect 20, 20; `('22.5','round')` works; `'20x'`,
  `''`, `'0'`, `'7'`, `'61'`, `'abc'`, `['20','30']` give null. `tinScale` round 18 to round 23 is 1.63; square 20 to
  23 x 33 is 1.9; square 23 to square 8 is null. `recipeHref('pizza', { scale: 2 })` is `/recipes/pizza?scale=2` and
  `scale: 1` adds nothing. Nine recipes have a `tin`, and its sizes appear in one of that recipe's steps.
- [ ] **Step 2:** `npm run test:recipes` fails. **Step 3: Implement.** Tins: banana-bread 13 x 26, sandwich-bread
  23 x 13, lasagna 33 x 22, brownies 23 square, protein-cheesecake round 18, tiramisu 23 x 33, pecan-pie round 23,
  berry-lattice-pie round 23, date-peanut-bars 20 square.
- [ ] **Step 4: Page.**
  - A `Choice` labelled "Amounts" with ½x, 1x, 2x, 3x. The units and version links keep the scale or tin in force.
  - For recipes with a `tin`, a `<details>` holding a GET form: text input `tin` (`inputMode="text"`, since phones'
    decimal pads have no x), select `shape` (round, square), hidden `units` and `version`, a submit button, and the
    recipe's own tin in words. Open when `tin` is in the query.
  - A valid tin sets the scale and changes the "Makes" fact to "Fills a {tin} tin"; no scale button is current. An
    invalid one shows the error line and uses 1x.
  - A `Note` when the scale is not 1 and `usesOven`. JSON-LD keeps using the original recipe.
- [ ] **Step 5:** Tests, type-check and lint pass. With JavaScript off, `/recipes/brownies?tin=20&shape=round` shows
  scaled amounts (scale 0.59), and 1x restores them.

### Task 3: Times, timers and the store

**Files:** Create `times.ts`, `timers.ts`, `store.ts`, `use-cookbook.ts` in `src/lib/recipes/`, with tests for the
first three. Modify `en.ts` (Privacy Policy).

**Interfaces (produces):**

```ts
// times.ts
export interface StepTime { text: string; seconds: number; extra?: number } // extra: from the low end to the high end
export function splitTimes(text: string): (string | StepTime)[]             // rejoining the text gives the input
// timers.ts (times in ms)
export interface Timer { id: string; slug: string; label: string; endsAt: number; left?: number; extra?: number } // left: paused
export function startTimer(t: { slug: string; label: string; time: StepTime }, now: number, id: string): Timer
export function pauseTimer(t: Timer, now: number): Timer
export function resumeTimer(t: Timer, now: number): Timer
export function addMore(t: Timer, now: number): Timer    // extra, or 1 minute, from now; then drops extra
export function remaining(t: Timer, now: number): number // never below 0
export function isDone(t: Timer, now: number): boolean   // a paused timer is never done
export function clock(ms: number): string                // '4:05', '1:30:00'; rounds up to the second
export function shouldRing(t: Timer, now: number): boolean // done, and by no more than 60 s
// store.ts
export interface ShoppingEntry { slug: string; scale: number; version?: string }
export interface CookbookSave { favourites: string[]; notes: Record<string, string>; shopping: ShoppingEntry[]; ticked: string[]; timers: Timer[] }
export const SAVE_KEY = 'room-recipes-v1'
export const EMPTY: CookbookSave
export function parseSave(raw: string | null, now: number): CookbookSave
export interface Backend { read(): string | null; write(raw: string): void; listen(changed: () => void): () => void }
export function createCookbook(backend: Backend, now?: () => number): {
  snapshot(): CookbookSave              // same object until something changes
  update(change: (save: CookbookSave) => CookbookSave): void // re-reads storage first
  subscribe(listener: () => void): () => void
}
export const cookbook: ReturnType<typeof createCookbook> // localStorage and the storage event; safe to import on the server
// use-cookbook.ts
export function useCookbook(): CookbookSave // EMPTY on the server and first client render
export function useNow(active: boolean): number // ticks every 250 ms while active, and on visibilitychange
```

- [ ] **Step 1: Write the failing tests.**
  - `splitTimes`: "60 to 90 minutes" 3600 + 1800; "1 1/2 to 2 hours" 5400 + 1800; "about 1 hour" 3600; "a minute or
    two" 60 + 60; "another minute" 60; "another 15 to 18 minutes" 900 + 180. "a few minutes", "a second bowl", "up to 3
    days" and "35 to 40 with dried" give none. Over all original recipes: 108 times in 102 steps, and joining always
    restores the text.
  - Timers: pause at 4:00 left, resume ten minutes later, 4:00 left. Read an hour after the end: `remaining` 0, `isDone`
    true, `shouldRing` false. `addMore` on a "60 to 90" timer gives 30 minutes from now, then 1 minute next time.
  - `parseSave`: `null`, `'nonsense'`, `'[]'` and `'{"timers":5}'` give `EMPTY`'s shape. Bad entries are dropped and
    good ones kept. Slugs must match `/^[a-z]+(-[a-z]+)*$/`, scale is 0.25 to 4, notes cut at 1000 characters. Caps:
    100 favourites, 100 notes, 50 shopping entries, 300 ticks, 20 timers. Timers done over 12 hours ago are dropped.
  - Store: two stores on one shared backend, one adds a favourite and the other a timer, both end up saved. A backend
    whose `read` and `write` throw still updates its own `snapshot()`.
- [ ] **Step 2:** Tests fail. **Step 3: Implement.** Time regex, using `NUMBER` from `units.ts`:
  `\b(NUMBER|another|an?)(?: (?:to|or) (NUMBER))? (minute|hour)s?\b(?: or (two))?`
- [ ] **Step 4: Privacy Policy.** Add "recipe timers, shopping lists, favourite recipes and recipe notes" to the list
  in `s6p3` and set the date to the day of the change.
- [ ] **Step 5:** `npm run test:recipes`, type-check and lint pass.

### Task 4: Timers on the page

**Files:** Create `chime.ts`, `TimedText.tsx`, `TimerBar.tsx`, `src/app/recipes/layout.tsx`. Modify the recipe page,
`en.ts`.

**Interfaces (produces):** `<TimedText text slug label />` renders a step with its times as buttons;
`<TimerBar />` (no props, the visible list); `<TimerAlarm />` (exported from `TimerBar.tsx`, mounted once in the layout);
`unlockChime(): void` and `playChime(): void`.

- [ ] **Step 1: Build.**
  - Starting a timer calls `unlockChime()` inside the tap (phones need that), then adds the timer. Label: the recipe
    title, section title if any, and step number. The id comes from `crypto.randomUUID()`, with a `Date.now()` fallback
    (it is missing over plain http on a phone).
  - `TimerAlarm` rings each timer once per page when `shouldRing`, vibrates where supported, and announces "{label} is
    done" in an `aria-live="assertive"` region. Wrap `children` and `<TimerAlarm />` in the layout, followed by
    `<TimerBar />`.
  - `TimerBar` is fixed to the bottom, above the safe area, and renders nothing when empty. Rows: label (a link to the
    recipe), `clock()`, pause or resume, remove; when done, "Done" and the more-time button. Over 2 timers it scrolls.
    Pad the page so the bar never covers the last line. One line says to keep the screen on.
  - Chime: three rising triangle notes, repeated three times, Web Audio, no file.
- [ ] **Step 2: Check in the browser** at 375 and 1280 px. Use a page with "for 1 minute" (`/recipes/shakshuka`): it
  counts down, rings once, and offers 1 more. Start one, reload, go to another recipe: still running. Pause and remove
  work from the keyboard. No hydration or CSP errors in the console.
- [ ] **Step 3:** Type-check and lint pass.

### Task 5: Cook mode

**Files:** Create `CookMode.tsx`. Modify the recipe page, `en.ts`.

**Interfaces:** consumes `TimedText`, `TimerBar`. Produces `<CookMode slug title steps />` with
`steps: { section?: string; number: number; text: string; label: string; ingredients: string[] }[]`, built on the
server from the already scaled and converted recipe.

- [ ] **Step 1: Build.** A "Cook" button, shown only when `isComplete(recipe)`, opens a native `<dialog>` with
  `showModal()` (focus trap and Escape built in), full viewport on paper colour. Step text 24 px, 30 px from 768 px.
  "Step 3 of 15", section title, Back and Next at least 56 px tall, arrow keys (not while an input has focus), and an
  Ingredients `<details>`. The last step's Next reads "Finish" and closes. Moving focuses the new step's heading so it
  is read out. Render `<TimerBar />` inside the dialog too, as the dialog covers the page's own bar.
- [ ] **Step 2: Wake lock.** Request `navigator.wakeLock` on open and again on `visibilitychange` to visible; release
  on close. Failure or no support is silent.
- [ ] **Step 3: Check** at 375 and 1280 px: the 29-step tarts show section names, a timer started here appears on the
  page after closing, Escape returns focus to the Cook button, and the wake lock is requested.
- [ ] **Step 4:** Type-check and lint pass.

### Task 6: Shopping list

**Files:** Create `shopping.ts`, `shopping.test.ts`, `ShoppingButton.tsx`, `ShoppingList.tsx`,
`src/app/recipes/shopping/page.tsx`. Modify the recipe and contents pages (a top link to the list), `en.ts`,
`recipes.test.ts`.

**Interfaces (produces):**

```ts
export interface ShoppingRow { key: string; text: string } // key: normalised name, used for ticks
export function shoppingList(entries: ShoppingEntry[], units: UnitSystem): { buy: ShoppingRow[]; check: ShoppingRow[] }
export function shoppingText(list: { buy: ShoppingRow[]; check: ShoppingRow[] }, checkHeading: string): string
```

- [ ] **Step 1: Write the failing tests** (real recipes, metric):
  - Brownies and hot cross buns at 1x: one butter row, `240 g butter`, and one `5 eggs`.
  - Chai rolls at 1x: butter is `330 g` (100 + 150 + 80), and `1 egg and 1 egg yolk` gives an egg row and a yolk row.
  - Brownies and gnocchi: butter reads `170 g + 2 tbsp butter`.
  - Ranges take the top: focaccia's rosemary is 3 tbsp. No row is only water. "Salt to taste" goes under `check`.
  - Brownies at 2x: 340 g butter. Chilli with version `chipotle` lists chipotles and no cayenne.
  - An unknown slug is skipped. In US units no row contains ` g `. Every ingredient line of every recipe lands in
    `buy` or `check`, or is water.
  - No recipe's slug is `shopping`.
- [ ] **Step 2:** Tests fail. **Step 3: Implement.** Work in metric through `viewRecipe`, and convert each amount at
  the end. Drop bracketed text and everything after the first comma. Split on ` and ` only before a number. Normalise
  names: lower case, singular, without leading descriptors (softened, cold, warm, lukewarm, melted, fresh, very, small,
  large, whole, ripe, unsalted, instant, dry, canned, tinned). Add g with kg and ml with litres; keep tsp, tbsp and
  counts apart, joined with ` + `. Sort by name.
- [ ] **Step 4: UI.** The button toggles to "On your list" when that slug is there, and reads "Update" if its scale or
  version differs. The page has `robots: noindex`, the book's look, chosen dishes with their scale and a remove button,
  ticks (saved), Clear (empties dishes and ticks), and Copy, which says "Copied" or, if the clipboard is refused, selects
  the text. Units follow `?units=`.
- [ ] **Step 5:** Tests, type-check and lint pass. In the browser: add two dishes, tick one item, reload, still ticked.

### Task 7: Print

**Files:** Create `PrintButton.tsx`. Modify `globals.css`, `Book.tsx`, the recipe and shopping pages, `en.ts`.

- [ ] **Step 1: Build.** A button calling `window.print()`. Under `@media print`: white background, black text; hide
  navigation, side drawer, choices, forms, buttons, prints, timer bar and note editor through one `no-print` class; keep
  ingredients beside the method; `break-inside: avoid` on steps and ingredient lines; time buttons print as plain text.
- [ ] **Step 2: Check** with print media emulated: brownies fit one A4 page, the tarts break cleanly, and the scale in
  force is printed as a line ("Amounts: 2x").
- [ ] **Step 3:** Type-check and lint pass.

### Task 8: Search

**Files:** Create `search.ts`, `search.test.ts`, `ContentsSearch.tsx`. Modify the contents page, `en.ts`.

**Interfaces (produces):**

```ts
export interface SearchEntry { slug: string; title: string; words: string } // lower-case ingredients, descriptors kept
export interface SearchHit { slug: string; title: string; matched: number; of: number }
export function searchIndex(recipes: Recipe[]): SearchEntry[]
export function search(index: SearchEntry[], query: string): SearchHit[]
```

- [ ] **Step 1: Write the failing tests.** `'pie'` puts pie titles first. `'eggs, banana, butter'` puts banana bread
  first with 3 of 3. `'egg'` and `'eggs'` give the same hits. `''`, `' , '` and `'zzz'` give none. `'.*'` does not throw
  and gives none. Swap ingredients count: `'chipotle'` finds the chilli.
- [ ] **Step 2:** Tests fail. **Step 3: Implement.** Terms split on commas, matched from the start of a word, tolerant
  of plurals. Order: terms matched, then title matches, then book order. Build the index on the server, pass it as a prop.
- [ ] **Step 4: UI.** A labelled search input above the contents. Results replace the contents list while there is a
  query; a polite live region gives the count; "uses 2 of 3" shows only for two or more terms. Nothing goes into the
  address or over the network. Without JavaScript the input is not shown.
- [ ] **Step 5:** Tests, type-check, lint pass. Typing in the browser makes no request.

### Task 9: Favourites and notes

**Files:** Create `FavouriteButton.tsx`, `FavouriteList.tsx`, `RecipeNote.tsx`. Modify both pages, `en.ts`.

- [ ] **Step 1: Build.** The button uses `aria-pressed`. `FavouriteList` takes `{ slug, title }[]`, sits above the
  chapters and renders nothing when empty. The note is a labelled textarea, `maxLength` 1000, saved 400 ms after typing
  stops and on blur and `pagehide`, with "Saved in this browser only" beneath. Emptying it deletes the key.
- [ ] **Step 2: Check.** Type a note and close the tab at once: it is there on return. A note containing `<b>` shows as
  typed. Favouriting in one tab updates the contents page in another.
- [ ] **Step 3:** Type-check and lint pass.

### Task 10: Side-table timer and cat alarm

**Files:** Create `scripts/draw-timer.mjs`, `RoomTimer.tsx`, `src/lib/room/use-kitchen-timers.ts`. Modify
`objects.ts`, `generate-lighting.mjs` (`FILES`), `Room.tsx`, `RoomCat.tsx`, `en.ts`.

**Interfaces:** consumes `cookbook`, `useCookbook`, `useNow`, `isDone`, `shouldRing`, `remaining`. Produces:

```ts
export const TIMER_RECT = { x: 746, y: 414, w: 36, h: 36 } as const // objects.ts; right of the clock, on the table top
useKitchenTimers(onDone: (t: Timer) => void): { shown: Timer | null; now: number } // shown: a done timer, else the next to end
// RoomCat gains: alarm: number   each increase wakes it without the discovery or toast
```

- [ ] **Step 1: Sprite.** Follow `draw-pie.mjs`: `kitchen-timer-1..3.png` (rest, then the highlight grown 1 and 2 px),
  a small red timer with a dark blank face. Add to `FILES`, run `npm run lighting`, and confirm with `git status` that
  no other sprite changed.
- [ ] **Step 2: Build.** `RoomTimer` uses `RoomObject` and draws whole minutes left, rounded up, as an ungraded green
  digit layer like the clock's. The label and tooltip carry the dish and `clock()` time. A click opens
  `/recipes/<slug>` with `window.open(..., '_blank', 'noopener,noreferrer')`. It renders only while a timer exists.
- [ ] **Step 3: Alarm.** `onDone` fires once per timer, only if `shouldRing` and the document is visible. Room plays
  `mew`, shows the toast for 4 s and raises `alarm`; a cat that is off eating is left alone. The hook stays above the
  desk-view return, so the mew also plays at the desk.
- [ ] **Step 4: Check** in two tabs: start shakshuka's 1-minute timer, watch the room in all four `?light=` states, see
  the cat wake. The clock, drawer, guestbook book and iPod still take their own clicks. Repeat with reduced motion and
  on the 375 px room.
- [ ] **Step 5:** `npm run test:room`, type-check and lint pass.

### Task 11: Rainy-day suggestion

**Files:** Create `src/lib/recipes/rainy.ts`, `rainy.test.ts`. Modify `RoomWindow.tsx` (`onWeather?: (w: Weather) => void`),
`Room.tsx`, `en.ts`.

**Interfaces (produces):** `RAINY_DAY: { slug: string; title: string }[]` and
`rainyPick(visitCount: number): { slug: string; title: string }`.

- [ ] **Step 1: Write the failing test.** Each entry's slug and title match `RECIPES`; `rainyPick` gives a valid entry
  for 0, 7 and 1000.
- [ ] **Step 2: Implement.** The dishes: chilli-con-carne, lasagna, chicken-pot-pie, french-onion-chuck-roast,
  sticky-date-pudding. On rain or snow, the first window click of the visit also toasts for 4 s, for example "Wet out
  there. Lasagna weather. The pie on the sill has the recipe." Separate rain and snow lines. Clear skies: no change.
- [ ] **Step 3:** Tests, type-check, lint pass. Check with `/?weather=rain`, `snow` and `clear`: the toast
  shows once, and the light still cycles on every click.

### Task 12: Docs and final check

**Files:** Modify `docs/recipes.md`, `docs/room.md`, `docs/history.md`, `CLAUDE.md`, `src/lib/room/changelog.ts`.

- [ ] **Step 1: Docs.** `recipes.md`: the new modules, the `{100 g}` mark and `tin` field under "Adding a dish", and
  corrections to the lines saying there are no client components and nothing is stored; mark what was built in the
  archived design and that the planner and bake log were deferred. `CLAUDE.md`: `room-recipes-v1` in constraint 2, the
  current version. `room.md`: the timer, alarm and window line. A `history.md` entry.
- [ ] **Step 2: Full check.** `npm run test:recipes`, `test:room`, `type-check`, `lint` and `build` pass. Under
  `npx next start`, walk one recipe end to end at 375 px: scale to 2x, switch to US cups, cook, start a timer, add to the
  list, print preview. Console clean. With storage blocked the same walk works.
- [ ] **Step 3:** Report to Ahmed, including that a real phone's lock screen and wake lock were not tested. Do not commit.
