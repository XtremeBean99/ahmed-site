import { isDone, remaining, shouldRing, type Timer } from '../recipes/timers'

/**
 * The side-table kitchen timer and the cat alarm: what to show and when to ring, as pure functions over the
 * cookbook's saved timers. The room imports only the Timer type and timers.ts, never recipes.ts.
 */

const MINUTE = 60_000
const HOUR = 60 * MINUTE

/** The dish: a saved timer's label reads "Dish, Section, Step n" (see stepLabel on the recipe page). */
export const dishOf = (label: string): string => label.split(', ')[0]

/** The digits on the timer's face, two characters wide: whole minutes (rounded up) to 99, then hours to 9h, else 99. */
export function faceText(t: Timer, now: number): string {
  if (isDone(t, now)) return '0'
  const ms = remaining(t, now)
  const minutes = Math.ceil(ms / MINUTE)
  if (minutes <= 99) return String(minutes)
  const hours = Math.ceil(ms / HOUR)
  return hours <= 9 ? `${hours}h` : '99'
}

/**
 * The timer to put on the table: one that is done, else the next running one to end, else (everything is
 * paused) the paused one with least left. Null when there are none.
 */
export function pickShown(timers: readonly Timer[], now: number): Timer | null {
  let done: Timer | null = null
  let running: Timer | null = null
  let paused: Timer | null = null
  for (const t of timers) {
    if (t.left !== undefined) {
      if (!paused || t.left < (paused.left as number)) paused = t
    } else if (isDone(t, now)) {
      if (!done || t.endsAt > done.endsAt) done = t
    } else if (!running || t.endsAt < running.endsAt) {
      running = t
    }
  }
  return done ?? running ?? paused
}

/** When the soonest running timer ends, so the room can wake up then; null when nothing is counting down. */
export function nextEnding(timers: readonly Timer[], now: number): number | null {
  let next: number | null = null
  for (const t of timers) {
    if (t.left === undefined && t.endsAt > now && (next === null || t.endsAt < next)) next = t.endsAt
  }
  return next
}

/** One end of one timer. "One more minute" moves endsAt, so the same timer ending again is a new key. */
export const ringKey = (t: Timer): string => `${t.id}@${t.endsAt}`

/**
 * Which ended timers to announce now, and what has been dealt with. Every done timer goes into `seen`, rung or
 * not, so each end is announced at most once however often this is called (storage events, re-renders, moving
 * between room and desk).
 *
 * `visibleSince` is when the room tab last came into view and has stayed there (null while it is hidden). Only
 * a timer whose end is at or after it can ring: one that ended while the tab was hidden, frozen or in the
 * back/forward cache stays quiet on return, because the recipe tab rang for it. The caller restarts it on
 * every visibilitychange to visible and every pageshow, since a frozen page may never see the hidden event.
 * Ends older than the ring window and paused timers never ring either. Pass back the returned `seen`; it holds
 * only timers that still exist and are done.
 */
export function decideRings(
  timers: readonly Timer[],
  now: number,
  seen: ReadonlySet<string>,
  opts: { visibleSince: number | null },
): { ring: Timer[]; seen: Set<string> } {
  const nextSeen = new Set<string>()
  const ring: Timer[] = []
  const { visibleSince } = opts
  for (const t of timers) {
    if (!isDone(t, now)) continue
    const key = ringKey(t)
    nextSeen.add(key)
    if (!seen.has(key) && visibleSince !== null && t.endsAt >= visibleSince && shouldRing(t, now)) ring.push(t)
  }
  return { ring, seen: nextSeen }
}
