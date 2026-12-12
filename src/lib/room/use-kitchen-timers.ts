'use client'

import { useEffect, useRef } from 'react'
import { cookbook } from '../recipes/store'
import type { Timer } from '../recipes/timers'
import { decideRings, nextEnding } from './kitchen-timer'

/** setTimeout holds delays in 32 bits; a timer cannot be more than a day or so out, but never overflow. */
const MAX_DELAY = 2 ** 31 - 1

/**
 * Calls `onDone` once for each cookbook timer that ends while the room is on screen (decideRings holds the
 * rules). It renders nothing and re-renders nothing: it wakes on a change to the saved timers (this tab's or
 * another's, through the store), when the tab comes back to the front, and with a timeout to the next ending.
 * With no timer counting down there is no timeout at all.
 *
 * Keep this above the room's desk-view return, so it survives the move between views and the mew still plays
 * at the desk.
 */
export function useKitchenTimers(onDone: (t: Timer) => void): void {
  const latest = useRef(onDone)
  useEffect(() => {
    latest.current = onDone
  })

  useEffect(() => {
    let seen = new Set<string>()
    // Since when the room has been continuously in view; null while hidden. Restarted on every return.
    let visibleSince: number | null = document.visibilityState === 'visible' ? Date.now() : null
    let wake: number | undefined

    const check = () => {
      window.clearTimeout(wake)
      const now = Date.now()
      const timers = cookbook.snapshot().timers
      // Checked again at the moment of ringing: a timeout can fire in a tab that has just been hidden.
      const inView = document.visibilityState === 'visible'
      const result = decideRings(timers, now, seen, { visibleSince: inView ? visibleSince : null })
      seen = result.seen
      for (const t of result.ring) latest.current(t)
      const next = nextEnding(timers, now)
      // A little after the end, so the timer is done by then.
      if (next !== null) wake = window.setTimeout(check, Math.min(MAX_DELAY, next - now + 50))
    }

    // A frozen or cached page may never run the hidden event, so a return always starts a fresh visible spell.
    const onVisibility = () => {
      visibleSince = document.visibilityState === 'visible' ? Date.now() : null
      check()
    }
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted && document.visibilityState === 'visible') onVisibility()
    }

    check()
    const stop = cookbook.subscribe(check)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.clearTimeout(wake)
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [])
}
