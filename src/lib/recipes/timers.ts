import type { StepTime } from './times'

/** Times are wall-clock milliseconds, so a timer survives a locked phone. `left` is set while paused. */
export interface Timer { id: string; slug: string; label: string; endsAt: number; left?: number; extra?: number }

const MINUTE = 60_000

export function startTimer(t: { slug: string; label: string; time: StepTime }, now: number, id: string): Timer {
  const timer: Timer = { id, slug: t.slug, label: t.label, endsAt: now + t.time.seconds * 1000 }
  if (t.time.extra) timer.extra = t.time.extra * 1000
  return timer
}

export function pauseTimer(t: Timer, now: number): Timer {
  if (t.left !== undefined) return t
  return { ...t, left: remaining(t, now) }
}

export function resumeTimer(t: Timer, now: number): Timer {
  if (t.left === undefined) return t
  const { left, ...rest } = t
  return { ...rest, endsAt: now + left }
}

/** Runs the timer on, from now, by the range's extra or else a minute. */
export function addMore(t: Timer, now: number): Timer {
  const next: Timer = { ...t, endsAt: now + (t.extra ?? MINUTE) }
  delete next.left
  delete next.extra
  return next
}

export const remaining = (t: Timer, now: number) => t.left ?? Math.max(0, t.endsAt - now)

export const isDone = (t: Timer, now: number) => t.left === undefined && now >= t.endsAt

/** True while some timer is still counting down; with none, the clock has no reason to tick. */
export const anyCounting = (timers: Timer[], now: number) => timers.some((t) => t.left === undefined && now < t.endsAt)

export function clock(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}

/** Browsers wake a hidden tab only about once a minute, so the window is longer than that; later than it, stay quiet. */
const RING_WINDOW = 90_000

export const shouldRing = (t: Timer, now: number) => isDone(t, now) && now - t.endsAt <= RING_WINDOW
