'use client'

import { useEffect, useRef } from 'react'
import { DARK } from '@/components/recipes/theme'
import { useT } from '@/lib/i18n/client'
import { playChime, unlockChime } from '@/lib/recipes/chime'
import { cookbook } from '@/lib/recipes/store'
import { addMore, clock, isDone, pauseTimer, remaining, resumeTimer, shouldRing, type Timer } from '@/lib/recipes/timers'
import { useCookbook, useNow, useSaveFailed } from '@/lib/recipes/use-cookbook'

const BUTTON =
  'inline-flex min-h-[38px] min-w-[38px] items-center justify-center border-2 px-3 text-[15px] font-bold hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f6da9c]'

const change = (id: string, fn: (t: Timer, now: number) => Timer) =>
  cookbook.update((save) => ({ ...save, timers: save.timers.map((t) => (t.id === id ? fn(t, Date.now()) : t)) }))

/** The same finish, even after addMore, never rings twice: the id alone would silence a restarted timer. */
const ringKey = (t: Timer) => `${t.id}:${t.endsAt}`

/**
 * Sound and vibration, mounted once in the layout (so two bars never ring twice).
 * Only a timer that ended within the last 90 seconds rings; a page opened later just shows it done.
 */
export function TimerAlarm() {
  const { timers } = useCookbook()
  const now = useNow(timers)
  const rung = useRef(new Set<string>())
  const any = timers.length > 0

  // Browsers keep sound locked until a tap, and a call or another app can stop it again later: so every tap
  // or key press while timers exist makes sure it is running. With no timers no audio is ever set up.
  useEffect(() => {
    if (!any) return
    const events = ['pointerup', 'click', 'keydown'] as const
    const unlock = () => void unlockChime()
    events.forEach((e) => document.addEventListener(e, unlock, true))
    return () => events.forEach((e) => document.removeEventListener(e, unlock, true))
  }, [any])

  useEffect(() => {
    if (!now) return
    let ring = false
    for (const t of timers) {
      const key = ringKey(t)
      if (shouldRing(t, now) && !rung.current.has(key)) {
        rung.current.add(key)
        ring = true
      }
    }
    if (!ring) return
    playChime()
    try {
      // Before any tap Chrome refuses and logs an error, so only try once the page has been used.
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([300, 150, 300, 150, 300])
    } catch {
      // Vibration is a nicety.
    }
  }, [timers, now])

  return null
}

/**
 * The running timers, fixed to the bottom of the page. Always renders its announcement region,
 * even with no timers: a region that appears together with its text is not announced, and
 * an open modal makes the rest of the page inert, so each bar speaks for itself.
 */
export function TimerBar({ inline = false }: { inline?: boolean }) {
  const t = useT().recipes
  const { timers } = useCookbook()
  const now = useNow(timers)
  const blocked = useSaveFailed()
  const bar = useRef<HTMLDivElement>(null)
  const ready = now > 0 && timers.length > 0

  // Tell the page how tall the bar is, so its last line stays clear of it.
  useEffect(() => {
    const el = bar.current
    // An inline bar (inside the cook dialog) sits in the flow and leaves the page's variable to the page's bar.
    if (!el || inline) return
    const set = () => document.documentElement.style.setProperty('--timer-bar', `${el.offsetHeight}px`)
    set()
    const observer = new ResizeObserver(set)
    observer.observe(el)
    return () => {
      observer.disconnect()
      document.documentElement.style.removeProperty('--timer-bar')
    }
  }, [ready, inline])

  const finished = ready ? timers.filter((x) => shouldRing(x, now)) : []

  return (
    <>
      <div aria-live="assertive" aria-atomic="false" className="sr-only">
        {finished.map((x) => <p key={`${x.id}:${x.endsAt}`}>{t.timers.isDone.replace('{label}', x.label)}</p>)}
      </div>
      {ready && (
        <div
          ref={bar}
          role="region"
          aria-label={t.timers.heading}
          className={`no-print ${inline ? 'shrink-0' : 'fixed inset-x-0 bottom-0 z-20'} border-t-4 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]`}
          style={{ ...DARK, fontFamily: 'Georgia, "Times New Roman", serif', ...(inline ? {} : { boxShadow: '0 -4px 0 rgba(20,10,4,0.3)' }) }}
        >
          <ul className="mx-auto max-h-[132px] max-w-[1120px] space-y-1 overflow-y-auto overscroll-contain">
            {timers.map((x) => {
              const done = isDone(x, now)
              const more = x.extra ? Math.round(x.extra / 60_000) : 1
              return (
                <li key={x.id} className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <a href={`/recipes/${x.slug}`} className="min-w-0 flex-1 basis-[140px] truncate py-2 text-[15px] underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#f6da9c]">
                    {x.label}
                  </a>
                  <span className={`text-[20px] font-bold tabular-nums ${done ? 'text-[#f6da9c]' : ''}`} style={x.left !== undefined ? { opacity: 0.7 } : undefined}>
                    {done ? t.timers.done : clock(remaining(x, now))}
                  </span>
                  {done ? (
                    <button type="button" className={BUTTON} style={DARK} aria-label={`${more === 1 ? t.timers.moreOne : t.timers.moreMany.replace('{n}', String(more))}: ${x.label}`} onClick={() => change(x.id, addMore)}>
                      {more === 1 ? t.timers.moreOne : t.timers.moreMany.replace('{n}', String(more))}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={BUTTON}
                      style={DARK}
                      aria-label={`${x.left === undefined ? t.timers.pause : t.timers.resume}: ${x.label}`}
                      onClick={() => change(x.id, x.left === undefined ? pauseTimer : resumeTimer)}
                    >
                      {x.left === undefined ? t.timers.pause : t.timers.resume}
                    </button>
                  )}
                  <button
                    type="button"
                    className={BUTTON}
                    style={DARK}
                    aria-label={`${t.timers.remove}: ${x.label}`}
                    onClick={() => cookbook.update((save) => ({ ...save, timers: save.timers.filter((y) => y.id !== x.id) }))}
                  >
                    {t.timers.remove}
                  </button>
                </li>
              )
            })}
          </ul>
          <p className="mx-auto max-w-[1120px] pt-1 text-[13px] opacity-80">{t.timers.keepOn}</p>
          {blocked && <p role="alert" className="mx-auto max-w-[1120px] pt-1 text-[13px] font-bold">{t.timers.blocked}</p>}
        </div>
      )}
    </>
  )
}
