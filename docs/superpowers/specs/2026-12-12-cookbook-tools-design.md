# Cookbook tools (design)

12 December 2026. Status: features agreed in chat, details below awaiting Ahmed's review.

## Intent

The cookbook is pleasant to read but does little to help you cook. These tools make it usable from a phone in the
kitchen, then tie it back to the room. (The phone-first reading is an assumption Ahmed has not corrected.)

## Decided by Ahmed

- **Build:** scaling, tin converter, timers, cook mode, shopping list, print view, search (including "what's in my
  fridge"), favourites, personal notes, side-table timer, cat alarm, rainy-day suggestion.
- **Not now:** the "ready by" planner and the bake log.
- **Out:** the room overlay, the MDX rewrite, ratings and "I made this" (recommended as skips, not objected to).

## Constraints

- No server state, API routes or new dependencies. Saved data stays in the browser and the Privacy Policy says so.
- Reading, units, versions, scaling and the tin converter work without JavaScript. The rest needs it.
- The recipes stay plain text written in metric. No conversion to structured ingredients.
- Georgia in the cookbook, pixel font in the room. Copy in `en.ts`, no em dashes.

## Approaches

1. **Keep text recipes and parse them (chosen).** One pure module each for scaling, times and shopping. A trial of
   the scaling and time rules on all 30 recipes gave sensible lines at ½x and 2x, and found 108 times in 102 steps.
   New recipes get the features for free. The cost is a small word list for plurals.
2. **Structured ingredients, as the archive proposed.** Cleaner to compute with, but means rewriting 379 lines and
   writing every future recipe in a fiddlier form.
3. **Structured data only where needed.** Two formats to maintain for little gain over 1.

## Behaviour

**Scaling.** ½x, 1x, 2x, 3x beside Measurements, kept in the address (`?scale=2`). It scales ingredients, "Makes",
and the few amounts in steps and notes marked `{100 g}` in `recipes.ts`. Unmarked numbers in steps never change, so
"balls of about 60 g" stays. Whole items round to halves. Scaled recipes that use the oven get a note that times and
tin size do not scale the same way.

**Tin converter.** The nine recipes that name a tin get a small form: "Your tin, in cm", with "20" or "20 x 30", and
round or square for a single number. The scale is the ratio of the areas, from a quarter to four times, assuming the
same depth. "Makes" becomes "Fills a 20 x 30 cm tin". A tin replaces the scale buttons' choice, and 1x clears it.
Anything unreadable or out of range shows a line saying so and leaves the recipe at 1x.

**Timers.** Times in steps become buttons. A bar at the bottom of every recipe page lists running timers with pause
and remove. "60 to 90 minutes" rings at 60, then offers "30 more minutes"; a single time offers 1 more minute. A
finished timer chimes, is announced to screen readers and stays until removed. Timers survive reloads and page
changes. Browsers may pause a page when the phone locks, so a late timer shows as done on return; the bar says to
keep the screen on, and cook mode does that. Finished timers are forgotten after 12 hours.

**Cook mode.** A full-screen view with one large step at a time, Back and Next (and arrow keys), the timers, and that
part's ingredients behind a button. The screen stays awake where the browser allows it. Escape closes it and it
reopens on the same step until the page is reloaded.

**Shopping list.** "Add to shopping list" on a recipe keeps its scale and version. `/recipes/shopping` adds together
matching names, joins units that cannot be added ("350 g + 2 tbsp butter"), takes the top of a range, leaves out
water, and lists amountless things under "Check you have". Tick, remove a dish, clear, or copy as text. Adding a dish
twice replaces it.

**Print.** A Print button; print styles drop the table, photos, buttons and links.

**Search.** One box on the contents page, filtered in the browser so nothing typed is sent. Commas separate terms:
"eggs, banana, butter" ranks dishes by how many they use and shows "uses 2 of 3". Without JavaScript the full
contents show as now. No time filter: only 7 recipes give a total time.

**Favourites and notes.** A favourite button and a private note (1000 characters) on each recipe. Favourites are
listed first on the contents page.

**Room.**
- *Side-table timer:* while a timer exists, a small kitchen timer stands right of the clock showing minutes left,
  then "0" when done. Clicking opens that recipe in a new tab.
- *Cat alarm:* if the room is on screen when a timer ends, the cat wakes and mews, with a toast naming the dish. At
  the desk only the mew plays. A room tab in the background stays quiet, because the recipe tab already rings.
- *Rainy day:* on rain or snow, the first window click of a visit also suggests a dish and points to the pie. It
  still changes the light as now.

## Saved data

One `localStorage` key, `room-recipes-v1`: favourites, notes, shopping entries and ticks, timers. Checked on read; bad
data falls back to empty. If storage is blocked, the tools work until the page closes.

## Left to the builder

Exact spacing and button styling (reuse `Book.tsx` styles) and the timer sprite's drawing, on the room's 2 px grid.
