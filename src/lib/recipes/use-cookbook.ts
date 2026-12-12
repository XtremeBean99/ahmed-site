'use client'

import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from 'react'
import { cookbook, EMPTY, type CookbookSave } from './store'
import { anyCounting, type Timer } from './timers'

/** The saved cookbook data. EMPTY on the server and for hydration, then the real thing. */
export function useCookbook(): CookbookSave {
  return useSyncExternalStore(cookbook.subscribe, cookbook.snapshot, () => EMPTY)
}

/** True while saving is failing, so a change will be lost when the page closes. False on the server. */
export function useSaveFailed(): boolean {
  return useSyncExternalStore(cookbook.subscribe, cookbook.writeFailed, () => false)
}

const never = () => () => {}

/** False on the server and for hydration, then true: for what only works, or only makes sense, in the browser. */
export function useMounted(): boolean {
  return useSyncExternalStore(never, () => true, () => false)
}

/**
 * The current time in ms, ticking only while one of `timers` counts down. It is also read again when the timers
 * change and when the page comes back into view or out of the back/forward cache, so a timer that ended
 * meanwhile shows as done. The server (and hydration) value is 0, which no timer is shown against.
 */
export function useNow(timers: Timer[]): number {
  const [now, setNow] = useState(0)

  // Before painting, or a new timer would show against the old time for a frame.
  useLayoutEffect(() => setNow(Date.now()), [timers])

  useEffect(() => {
    const read = () => setNow(Date.now())
    document.addEventListener('visibilitychange', read)
    window.addEventListener('pageshow', read)
    return () => {
      document.removeEventListener('visibilitychange', read)
      window.removeEventListener('pageshow', read)
    }
  }, [])

  const counting = now > 0 && anyCounting(timers, now)
  useEffect(() => {
    if (!counting) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [counting])

  return now
}
