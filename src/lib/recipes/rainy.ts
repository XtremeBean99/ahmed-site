// The room's rainy-day dishes. A small copy of slug and title on purpose: the room must not load recipes.ts
// (64 KB), so rainy.test.ts checks these against RECIPES instead.

export interface RainyDish {
  slug: string
  title: string
}

export const RAINY_DAY: RainyDish[] = [
  { slug: 'chilli-con-carne', title: 'Chilli con carne' },
  { slug: 'lasagna', title: 'Lasagna' },
  { slug: 'chicken-pot-pie', title: 'Chicken pot pie' },
  { slug: 'french-onion-chuck-roast', title: 'French onion chuck roast' },
  { slug: 'sticky-date-pudding', title: 'Sticky date pudding' },
]

/** One dish per visit, stepping through the list as the visit count grows. Any number gives a valid entry. */
export function rainyPick(visitCount: number): RainyDish {
  const n = Number.isFinite(visitCount) ? Math.floor(visitCount) : 0
  const len = RAINY_DAY.length
  return RAINY_DAY[((n % len) + len) % len]
}
