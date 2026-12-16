# The cookbook

## What is built (v38, 13 December 2026)

A simpler version than the draft below: real pages only, no room overlay and no MDX. v36 was all server components;
v37 added the comments and v38 the cooking tools (see "Cooking tools"), both as small client components.

| Piece | Where |
|---|---|
| Contents and photo album | `src/app/recipes/page.tsx` |
| One dish | `src/app/recipes/[slug]/page.tsx` |
| The book (tabletop, spread, taped prints, tickable ingredients) | `src/components/recipes/Book.tsx`, server components |
| Recipes and JSON-LD | `src/lib/recipes/recipes.ts`, tested by `npm run test:recipes` |
| US cups and imperial | `src/lib/recipes/units.ts` (tested), picked with `?units=us` or `?units=imperial` |
| Cooking tools | `src/lib/recipes/*` and `src/components/recipes/*`, see "Cooking tools" below |
| Shopping list | `/recipes/shopping` (`src/app/recipes/shopping/page.tsx`), no index, no sitemap entry |
| Full size photos | the corner button on a print opens a `popover`; no JavaScript |
| Comments | `Comments.tsx`, `src/app/api/recipe-comments/`, `src/services/recipe-comments.ts`, tested by `comments.test.ts` |
| Forum | `Forum.tsx`, beside the contents from 1280px up and under them below that: the newest 20 comments across every recipe (`listLatestComments`, reused for 30 seconds per server instance), read only, each linking to `#comments` on its recipe |
| Light and dark | `ThemeToggle.tsx`, `theme-choice.ts` (tested), the `--cb-*` colours in `globals.css`. Follows the device until the visitor picks, which is saved in `room-recipes-theme-v1`. A script in `recipes/layout.tsx` applies it before the first paint. Paper always prints light. New colours go in all three variable blocks, never as hex in a component |
| Chrome copy | `recipes` in `en.ts` |
| Way in | the Recipes icon in Room's `deskShortcuts` (new tab, like Catan), and the hot pie on the room's windowsill |

- **Photos.** Originals live in `recipies/<slug>/` (git-ignored: 350 MB, and they carry GPS coordinates). Saved pages
  and screenshots are in `<slug>/source/`, the zips in `_zips/`. A photo with other people in it is cropped, with
  the untouched original kept in `source/`. `npm run recipe-photos` writes stripped webp copies
  to `public/recipes/` and their sizes to `photo-sizes.json`. A test fails if a shipped photo has EXIF or XMP, or
  if a photo is unused or missing.
- **Adding a dish:** make `recipies/<slug>/`, add photos, run `npm run recipe-photos`, add an entry to `recipes.ts`,
  then check the points below.
  - **Braces mark amounts in steps and notes that should scale:** `Melt the {100 g} butter`, `{10 to 12 rolls}`,
    `{3 g (1 tsp)}`. Ingredient lines and "makes" scale without marks. Numbers in steps without braces never change,
    so times, temperatures and sizes ("180°C", "a 23 cm dish", "balls of about 60 g") stay. Put the brackets inside the
    braces, as in `{125 ml (1/2 cup)}`. `stepText()` strips the braces for the page, the timers and JSON-LD, so they never show.
    A `swap.replace` key for a braced line must include its braces.
  - **`tin`** (optional) is the tin the recipe was written for: `{ shape: 'round', across: 18 }` or
    `{ shape: 'rect', width: 13, length: 26 }`, in cm. It adds the "Your tin" form on that recipe, which scales by
    the ratio of the areas (a quarter to four times, same depth). Give it to any recipe that names a tin; ten do.
  - **Times in the method become timer buttons by themselves** (`times.ts`: "10 minutes", "1 to 2 hours", "an hour",
    "30 to 40 minutes"). Nothing to mark. A range rings at the low end, then offers the difference as "more".
    Write times as words and digits the way the other steps do, or no button appears.
  - **A title must not contain ", "** (comma and space). A saved timer's label is "Dish, Section, Step n", and the
    room cuts it at the first ", " to name the dish without importing `recipes.ts`. A test fails if a title has one.
  - **The shopping list reads the ingredient lines** (`shopping.ts`). It merges by name, so a new ingredient written
    another way than an existing one ("light brown sugar" against "brown sugar") shows twice. Look at
    `/recipes/shopping` with the dish added, and extend `ALIASES` (names that are one product) or `DESCRIPTORS`
    (words that describe a thing, not name it) if two rows should be one or a row has a stray word. `shopping.test.ts` runs
    every dish through the parser, so a line it cannot read at all fails there; a merge that is merely missed does not.
  - **End a line with `, made above` or `, saved above`** when an ingredient comes from an earlier part of the same dish
    (the cherry purée and juice in the cherry tarts), or the shopping list tells people to buy it.
  - **Oven temperatures are for a fan oven.** The page says so by itself on any recipe that gives one (`needsFanNote`),
    unless a step already says "°C fan".
  - **`related`** names dishes that share most of this one, each with a line saying how (the mango and cherry tarts). The
    page shows it as a note with a link. A test checks that the other dish links back.
  - **`rainy.ts` copies five titles** (slug and title) for the room's rainy-day line, because the room must not
    load `recipes.ts`. `rainy.test.ts` checks them against `RECIPES`; rename or remove one of those dishes and
    the test tells you to update the copy.
  - **`optional: true`** on a section keeps its ingredients off the shopping list, and the page says so. Use it for
    extras and for alternatives (the two pizza sauces), or the list adds up things nobody makes together.
- A dish without `sections` is a photo page, listed under Coming soon (noindex, not in the sitemap). An ingredients-only section has
  `steps: []` and the page says the method is to come; only complete recipes get JSON-LD.
- A dish with no particular source is credited `General method.`
- Other people's recipes: credit them, write the method in our own words, never ship their photos. Most of the first
  30 were written up in December 2026 from a published source and adjusted to match the owner's photo, so they are not
  a record of exactly what was cooked. The same goes for the v37 additions: kabuli palao, profiteroles, apple pie,
  kung pao chicken, naan, the shami kebab (only photos were saved), and the optional banana and brownie pizza extras.
- **Say which kind:** unsalted butter, full cream milk, caster or brown sugar, plain or bread flour, neutral or olive oil,
  brown or red onion, large eggs, fine salt. A test fails on a bare "butter", "milk", "sugar", "flour", "oil" or "onion".
- **Amounts** are written metric. A cup or ounce figure in brackets after a metric one, `220 g (1 cup, packed)`, is what the
  US view shows (metric hides it); everything else is calculated from the densities in `units.ts`. Write any cup measure
  as `grams (cups)` so the metric view has something to show.
- **Photos in steps:** a step can be `{ text, photo }`, and a section's `photo` sits under its ingredients. `about` is the text on the back of a print; `alt` describes the picture.
- **Optional extras** (banana on the pancakes, a brownie pizza from the cookie dough) are sections titled
  `Optional: ...` inside the dish, not dishes of their own.
- **Versions:** a recipe's `swap` replaces whole ingredient or step lines (chilli's chipotle), picked with `?version=`.
- Ingredient ticks and turned prints are plain checkboxes, and units, version, scale and tin live in the address, so
  reading a dish stores nothing. What the cooking tools keep is in "Saved data" below, and the Privacy Policy lists it.
- **Stars and photos** are optional on a comment. The average (`ratings.ts`) counts the stored comments that gave stars, and
  shows by the title and above the comments. A photo is shrunk in the browser (`shrink-photo.ts`), sent as a data URL,
  then decoded and redrawn as webp on the server (`src/services/recipe-photos.ts`, `sharp`), so location data never gets
  stored and the visitor's own bytes are never served. At most 200 KB each, newest 300 kept, 20 an hour per visitor with
  no exempt names. Served by `/api/recipe-comments/photo?id=`, cached for 5 minutes. Deleting a comment deletes its photo.
- **Comments** show as soon as they are posted, and each is emailed to the owner (`src/services/owner-email.ts`). A name (32) and a message (500), newest 200
  kept per recipe. To remove one, list them for the ids, then delete with the guestbook admin key (PowerShell):

  ```powershell
  Invoke-RestMethod "https://ahmedyhussain.com/api/recipe-comments?recipe=pizza" | Select-Object -ExpandProperty comments
  ```

  ```powershell
  Invoke-RestMethod -Method Delete -Headers @{ 'X-Admin-Key' = $env:GUESTBOOK_ADMIN_KEY } "https://ahmedyhussain.com/api/recipe-comments?recipe=pizza&id=PASTE-ID"
  ```
- The cookbook is set in Georgia, not the room's pixel font, which was hard to read at these sizes.

## Cooking tools (v38)

Design: `docs/superpowers/specs/2026-12-12-cookbook-tools-design.md`. Everything is browser-side; no server state, API
routes or dependencies were added. Units, version, scale and the tin form work without JavaScript (they are links and
a plain GET form, and the page renders on the server); the rest needs it and says so, or is simply not there.

| Tool | Where |
|---|---|
| Scale (1/2x, 1x, 2x, 3x) and tin converter | `?scale=` and `?tin=20x30&shape=round\|square`; `scale.ts`, `tins.ts`, handled in `[slug]/page.tsx`. A single number is the recipe's own shape (rectangular counts as square) unless `shape` says otherwise. A tin wins over `?scale=`; anything unreadable is the plain 1x recipe, with a line saying so for a tin. With either in force, a recipe with an oven step or a tin shows a note that times and tin sizes are for the recipe as written |
| Timers | `times.ts` finds times, `timers.ts` is the state (timestamps, not intervals, so a locked phone shows done on return), `TimedText` makes the buttons, `TimerBar` (in `recipes/layout.tsx`) lists them and holds the `aria-live` region and the alarm, `chime.ts` is a synthesized chime. While timers exist every tap or key press resumes the audio if something stopped it. `useNow` ticks only while a timer counts, and re-reads the clock when the timers change or the page comes back |
| Cook mode | `CookMode.tsx`: a modal dialog, one step at a time, arrow keys, the step's ingredients, wake lock where the browser has it, page scroll locked behind it |
| Shopping list | `ShoppingButton` on a dish, `ShoppingList` and `shopping.ts` on `/recipes/shopping`; amounts add up, units that cannot are joined ("350 g + 2 tbsp butter"), ranges take the top, water is left out, amountless things go under "Check you have"; copy as text |
| Print | `PrintButton` and the `@media print` block in `globals.css`; anything marked `no-print` is dropped |
| Search | `ContentsSearch` on the contents page; `search.ts` builds the index on the server and runs in the browser, so nothing typed is sent. Commas separate ingredients and rank by how many a dish uses |
| Favourites and notes | `FavouriteButton`, `FavouriteList` (listed first on the contents page), `RecipeNote` and `note-draft.ts` (the 1000-character cap is in `store.ts`; says so when a write failed) |
| Room | `RoomTimer`, `use-kitchen-timers.ts`, `kitchen-timer.ts`, `rainy.ts`: see "Room features" in `docs/room.md` |

**Saved data.** One `localStorage` key, `room-recipes-v1` (`store.ts`): `favourites` (slugs), `notes` (slug to text),
`shopping` (slug, scale, optional version), `ticked` (shopping rows ticked) and `timers`.
A tick is saved as the group, the normalised name and the metric total (`buy:butter:170g`, `check:salt:`), so it
lapses when the amount to buy changes, survives a change of units, and a row to buy never shares one with a row to
check. The list page drops ticks that match no row whenever it writes; taking the last dish off drops them all.
Every read is checked and whatever is wrong is dropped (slug pattern, caps on every list, timers older than 12 hours
forgotten), never thrown. Over a cap the newest ticks and timers are kept, and finished timers go before running ones. Writes go through `update()`, which re-reads storage first and applies the change to what
is there now, so two tabs changing different things do not overwrite each other. Other tabs hear of a change through
the `storage` event, which is how the room sees a timer started in the cookbook. A page restored by Back reads storage
again on `pageshow`, before its late `storage` event, so a timer removed meanwhile does not ring. With storage blocked
or full the tools still work until the page closes, and the note box, a line by the shopping button (once the dish is
on the list) and a line in the timer bar say what will be lost (`useSaveFailed()`). `useCookbook()` returns an empty
save on the server and for hydration, then the real one. The Privacy Policy (`legal.privacy`, s6p3) lists all of it.

**Client components must not import `Book.tsx` or `recipes.ts`.** `recipes.ts` is about 64 KB of text and `Book.tsx`
imports it, so a client component that touches either ships every recipe to the browser. Client code takes its
colours from `theme.ts`, takes what it needs from the pure modules (`scale`, `times`, `timers`, `store`, `search`,
`rainy`), and gets recipe text as props or, for search, as an index built on the server. `import type` from
`recipes.ts` is fine (it is erased). The one exception is `ShoppingList.tsx`, which needs the recipes to total the
list and lives on a page of its own. The room goes further: `src/components/room/*` imports only `use-cookbook.ts`
(and through it `store.ts`), `timers.ts` and `rainy.ts` from the cookbook.

## The original design (draft, 26 November 2026)

Mostly built since v38 (scaling, timers, cook mode, shopping list, search, favourites, notes, the side-table timer, the
window tie-in); the "ready by" planner and the bake log were left out. Still not built: the shelf object, the room overlay, the
terminal shopping file, the calendar and tour tie-ins, discoveries, filters by diet or tag and ratings. The plan below
is the draft as written, so where it disagrees with the section above, the section above is right. This replaces roadmap item 21 in `docs/history.md` ("Blog in the room:
notebook object opens an MDX-backed `/blog`") with a recipe book that is also the blog: each recipe carries the
story behind it.

## Goals

1. A recipe book you can **cook from**: scale servings, switch units, tick ingredients, run timers, keep the screen
   awake.
2. A blog people can **find**: real, crawlable pages with Recipe structured data, so search shows stars, time and
   a photo.
3. It belongs to **the room**: opened from a pixel cookbook on the shelf, drawn in the room palette, tied into the
   room's objects (clock, calendar, window, cat, terminal).

Non-goals for v1: accounts, comments, user-submitted recipes, nutrition data, a CMS.

## The core decision: two layers, one set of components

The room is a single page and the conventional pages 308 to `/`, but a recipe blog needs URLs a crawler can read
and a screen big enough to cook from (the monitor is 536x308). So:

| Layer | Where | What |
|---|---|---|
| Room overlay | `/` | The cookbook on the desk shelf opens a full-viewport book overlay, like `RoomReader`. |
| Real pages | `/recipes`, `/recipes/[slug]` | Server-rendered pages dressed as the same book (paper, brown chrome, pixel headings), with JSON-LD and a "Back to the room" link. |

Both render the same `src/components/recipes/*` components. While the overlay is open the address bar follows it
with `replaceState` to `/recipes/<slug>` (as `?app=` does for desk apps), so any shared link is a real page.
Opening a `/recipes/...` link lands on the page itself, not the room: fast, readable, indexable. The page's
"Back to the room" goes to `/?cookbook=<slug>`, which opens the room with the overlay on that recipe.

Not a desk app: the monitor is too small to cook from, and the cookbook is a physical object on the shelf, like
the books.

## Content format

Recipes are static assets (constraint 5 in CLAUDE.md): one file per recipe in `content/recipes/<slug>.mdx`,
compiled at build time. No service, no database.

```mdx
---
title: Mum's chicken biryani
slug: chicken-biryani
summary: Layered rice, slow-cooked chicken, fried onions. The Eid table centrepiece.
series: mums-recipes            # one of SERIES in src/lib/recipes/series.ts
tags: [rice, chicken, eid, one-pot]
diet: [halal]                   # halal | vegetarian | vegan | gluten-free | dairy-free
servings: 6
time: { prep: 30, cook: 75, rest: 10 }   # minutes
difficulty: 3                   # 1..5
cover: /recipes/chicken-biryani/cover.jpg
published: 2026-12-01
occasions: [eid-al-adha]        # optional, for the calendar tie-in
weather: [rain, snow]           # optional, for the window tie-in
ingredients:
  - group: Chicken marinade
    items:
      - { qty: 1, unit: kg, item: chicken thighs, note: bone-in }
      - { qty: 250, unit: g, item: plain yoghurt }
      - { qty: 1.5, unit: tsp, item: salt }
      - { item: salt and pepper, toTaste: true }
  - group: Rice
    items:
      - { qty: 3, unit: cup, item: basmati rice, note: soaked 30 min }
---

My mum made this every Eid... (the story, plain MDX)

## Method

1. Mix the marinade and coat the chicken. Rest {timer:30m "Marinate"}.
2. Parboil the rice until 70% done, about {timer:6m}.
3. Layer, seal, and cook on low {timer:45m "Dum"}.
```

Rules:
- Amounts are numbers, never strings, so they scale. `unit` comes from a fixed set (`g kg ml l tsp tbsp cup oz
  lb piece pinch clove`); unknown units fail the build.
- `{timer:Nm "label"}` / `{timer:1h30m}` in a step becomes a tap-to-start timer. Parsed by the engine, not regex in
  components.
- Step text may name an ingredient in `[[double brackets]]`; the page shows its scaled amount on hover/tap.
- The frontmatter is validated with Zod at build time (`src/lib/recipes/schema.ts`), so a typo breaks the build,
  not the page.
- Images live in `public/recipes/<slug>/`, served as plain `<img>` (photos can use `next/image`; pixel art never does).

Tooling: add `@next/mdx` (or `next-mdx-remote/rsc` if we want frontmatter without a loader; decide when building)
plus a tiny remark plugin for `{timer:...}` and `[[...]]`. Nothing runs client-side to parse content.

## The engine: `src/lib/recipes/` (pure, tested)

Like the game engines: no React, `node:test` suites, `npm run test:recipes`.

| Module | Does |
|---|---|
| `schema.ts` | Zod schema for frontmatter; the `Recipe` type. |
| `scale.ts` | Scale every amount by servings; round to sensible kitchen values (1/4, 1/3, 1/2 tsp; whole eggs and cloves). |
| `units.ts` | Metric/imperial conversion with per-ingredient density for cups to grams where we know it (flour, sugar, rice), else keep cups. |
| `format.ts` | `1.5 -> 1 1/2`, `0.333 -> 1/3`, plural units. |
| `timers.ts` | Parse `{timer:...}`; a timer state machine (idle, running, paused, done) driven by timestamps, not intervals, so it survives tab sleep. |
| `shopping.ts` | Merge lists across recipes: same item and compatible units add up; export as plain text. |
| `search.ts` | Filter by series, tag, diet, max time; "what's in my fridge" ranking by ingredient overlap. |
| `jsonld.ts` | Build the schema.org `Recipe` object (ISO 8601 durations, `recipeIngredient` strings, `recipeInstructions` HowToSteps). |

## Pages and routes

```
src/app/recipes/page.tsx            index: contents page, filters, series, random
src/app/recipes/[slug]/page.tsx     one recipe; generateStaticParams over content/
src/app/recipes/[slug]/opengraph-image.tsx   optional later: pixel-framed cover card
src/components/recipes/             Cookbook, RecipeSpread, IngredientList, Method, CookMode, Timer, ShoppingList
```

- Every page renders per request because the root layout calls `connection()` (the CSP nonce). That is fine for a
  handful of MDX files; if it ever matters, cache the compiled content in a module-level map.
- `sitemap.ts` gains `/recipes` and one entry per recipe (`lastModified` from `published`/`updated`).
- JSON-LD through the existing `JsonLd.tsx` (already escaped against `</script>`).
- `robots.ts` keeps blocking AI crawlers; normal search engines are unaffected.
- The middleware matcher already covers `/recipes/*` (no file extension), so pages get the nonce.

## UI

Palette and type follow the room (constraint 6) and the e-reader: chrome `#3d2e1e` / `#5a4430` / `#e8d5b0`, paper
`#faf8f5` / `#fffef5`, pixel font for headings, buttons and labels, Georgia for story and method text (long text
in the pixel font is tiring).

**Contents page (index).** A book's contents: series as chapters (e.g. Mum's recipes, The Eid table, Student
budget, Recreations), each recipe a dotted-leader line with its time. Filters as pixel tabs: time (under 30, under
60), diet, tag. A "Surprise me" button (random recipe). A search box with a fridge mode (type what you have).

**Recipe spread.** Desktop: two pages. Left: cover photo, title, story. Right: the card (servings stepper, units
toggle, times, difficulty pips), ingredients with checkboxes, the method. "Jump to recipe" at the top on phones,
where the spread stacks into one column with the card first.

**Cook mode.** A button on the card. Full viewport, one step per screen, large serif text (24 px+), the step's
ingredients with scaled amounts under it, its timers as big buttons. Swipe, arrow keys or tap halves to move.
Screen Wake Lock while open (allowed: our `Permissions-Policy` only blocks camera, microphone and geolocation; fail
silently where unsupported). Escape or the close button leaves. Running timers keep going outside cook mode and
show in a small dock.

**Phones.** Same contract as the desk apps where it applies: pointer events only, 38 px tap targets, text at least
12 px, inputs 16 px on coarse pointers, hover only for `pointerType === 'mouse'`.

**Accessibility.** Ingredient checkboxes are real checkboxes; timers announce "done" through an `aria-live`
region as well as sound; reduced motion (via `@/lib/use-reduced-motion`) turns off page turns and steam, never
timers or wake lock.

## Persistence (browser only)

One key, `room-recipes-v1`, added to the list in CLAUDE.md constraint 2:

```ts
{
  favourites: string[]                       // slugs
  notes: Record<string, string>              // slug -> personal note, max 1000 chars
  checked: Record<string, string[]>          // slug -> ticked ingredient ids (cleared after 12 h)
  servings: Record<string, number>           // last servings per recipe
  units: 'metric' | 'imperial'
  shopping: { slug: string; servings: number }[]
  timers: { id: string; label: string; endsAt: number; pausedLeft?: number }[]
}
```

Validated on read (bad data resets to defaults, like the game saves). No server state in v1.

## Room tie-ins

| Tie-in | How |
|---|---|
| Cookbook on the desk shelf | New `DESK_SHELF_SPRITES` entry, `kind: 'cookbook'`, drawn by `scripts/draw-desk-shelf-items.mjs` with rest + two highlight frames. Click opens the overlay on the contents page and looks down. Needs a free gap on the shelf (right of `breakout`, or swap with a book). |
| Room view | Optional: the same book visible on the room's shelf sprite, so the tour can point at it. Needs a lighting regrade (`npm run lighting`). |
| Kitchen timer on the side table | While any timer runs, a small pixel timer sits on the side table counting down; it rings with a synthesized tone when done. Emissive, never graded (like the LED clock). |
| Shopping list in the terminal | "Send to desktop" writes `~/Desktop/shopping-list.txt` into the terminal VFS (`room-terminal-fs-v1`, see `src/lib/terminal/seed.ts`), so it appears as an icon on the pixel desktop and `download` saves it. Needs a small exported helper for writing a file outside the shell. |
| Calendar | Occasion dots link to a recipe with a matching `occasions` id. Eid and Ramadan move each year (lunar), but `OCCASIONS` are fixed-date, so this needs a small table of dates for the coming years, or start with fixed-date occasions only. |
| Window weather | On rain or snow (`/api/weather`), a click on the window can add "Rainy day? Try ..." from recipes tagged with that `weather`. |
| The cat | Wakes and watches while a recipe tagged `fish` or `chicken` is open. |
| Discoveries | `cookbook` (first open), `cooked` (finish a cook mode). `DISCOVERY_IDS` goes to 36. |
| Tour | One step pointing at the shelf. |
| Music | Optional: a "Cooking" playlist the cook mode can start. |
| Changelog | Entry in `src/lib/room/changelog.ts`. |

## Copy

All chrome strings in `en.ts` under a new `recipes` section (contents headings, buttons, timer labels, empty
states). No em dashes in visitor-facing copy. Recipe text itself lives in the MDX files, not the dictionary.

## Later (needs a server route)

"I made this" counts and star ratings would be the first new input route since feature requests: it copies the
pattern exactly (CSRF, rate limit, honeypot, Zod, stripping), stores in Redis behind
`src/services/recipes.ts` (`recipes:made:<slug>` counters; ratings as counts per star, no names or IPs), and
fails soft without Upstash. Aggregate ratings then feed `aggregateRating` in the JSON-LD.

## Phases

1. **Core.** Content format and schema, the engine with tests, `/recipes` and `/recipes/[slug]` with the scaler,
   units, checkboxes, JSON-LD and sitemap. Three sample recipes for the owner to rewrite.
2. **Room.** Cookbook shelf sprite, the overlay, address-bar sync, `?cookbook=`, `cookbook` discovery.
3. **Cooking.** Cook mode with timers and wake lock, favourites, notes, shopping list (including the terminal file).
4. **Tie-ins.** Side-table timer, calendar, window, cat, tour step, `cooked` discovery.
5. **Social.** "I made this" and ratings (server route).

## Open questions for the owner

- The series list and what to call each one.
- The first real recipes to write (three for launch).
- Where the cookbook sits on the shelf, and whether it also shows in the room view.
- Photos for every recipe, pixel-art covers, or both (a pixel cover could be generated from the photo).
- Whether cook mode should start music.
