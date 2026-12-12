'use client'

import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { useReducedMotion } from '@/lib/use-reduced-motion'
import { useCookbook } from '@/lib/recipes/use-cookbook'
import { clock, isDone, remaining } from '@/lib/recipes/timers'
import { dishOf, faceText, pickShown } from '@/lib/room/kitchen-timer'
import { useLighting, lightingSrc } from '@/lib/room/lighting'
import { SPRITE_FRAME_MS, TIMER_FACE, TIMER_FRAMES, TIMER_RECT } from '@/lib/room/objects'
import { loadSprites, spriteSrc } from '@/lib/room/sprites'
import { useAnimationTimer } from '@/lib/room/useAnimationTimer'
import { RoomObject } from './RoomObject'

interface RoomTimerProps {
  /** `{dish}`, `{minutes}` and `{time}` are filled in here. */
  labels: {
    label: string
    pausedLabel: string
    doneLabel: string
    tip: string
    pausedTip: string
    doneTip: string
  }
  lampOn: boolean
}

const fill = (text: string, values: Record<string, string>) => text.replace(/\{(\w+)\}/g, (m, k: string) => values[k] ?? m)

/**
 * The kitchen timer on the side table (art from scripts/draw-timer.mjs), standing there only while the cookbook
 * has a timer, with the minutes left in green on its face like the clock's digits. A click opens the recipe.
 *
 * The one-second clock lives here, so the rest of the room never re-renders for it, and it only runs while
 * something is counting down. The server and the first client render show nothing: timers exist only once the
 * browser's saved data has been read.
 */
export function RoomTimer({ labels, lampOn }: RoomTimerProps) {
  const { timers } = useCookbook()
  const reduce = useReducedMotion()
  const lighting = useLighting()
  const [hovered, setHovered] = useState(false)
  const [now, setNow] = useState(() => Date.now())
  const { tick, tickRef, advanceTo, clearTimer, start, stop } = useAnimationTimer(SPRITE_FRAME_MS.timer, reduce)

  // Whenever the saved timers change, read the clock again before painting: a timer just started or resumed
  // must not be drawn against an older `now`, which would show too many minutes for a frame.
  useLayoutEffect(() => {
    setNow(Date.now())
  }, [timers])

  const counting = timers.some((t) => t.left === undefined && now < t.endsAt)
  useEffect(() => {
    if (!counting) return
    const update = () => setNow(Date.now())
    update()
    const id = window.setInterval(update, 1000)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', update)
    }
  }, [counting])

  useEffect(() => {
    loadSprites(TIMER_FRAMES.map((src) => lightingSrc(src, lighting)))
  }, [lighting])

  const activate = useCallback(() => {
    setHovered(true)
    if (reduce) return
    start(() => {
      const next = tickRef.current + 1
      if (next >= TIMER_FRAMES.length) {
        advanceTo(TIMER_FRAMES.length - 1)
        clearTimer()
        return
      }
      advanceTo(next)
    })
  }, [reduce, start, tickRef, advanceTo, clearTimer])
  const deactivate = useCallback(() => {
    setHovered(false)
    stop()
  }, [stop])

  const shown = pickShown(timers, now)
  if (!shown) return null

  const done = isDone(shown, now)
  const paused = shown.left !== undefined
  const left = remaining(shown, now)
  const dish = dishOf(shown.label)
  const minutes = String(Math.ceil(left / 60_000))
  const label = done
    ? fill(labels.doneLabel, { dish })
    : fill(paused ? labels.pausedLabel : labels.label, { dish, minutes })
  const tip = done ? fill(labels.doneTip, { dish }) : fill(paused ? labels.pausedTip : labels.tip, { dish, time: clock(left) })

  return (
    <RoomObject
      label={label}
      tooltip={tip}
      showTooltip={hovered}
      onActivate={activate}
      onDeactivate={deactivate}
      onClick={() => window.open(`/recipes/${shown.slug}`, '_blank', 'noopener,noreferrer')}
      tabIndex={0}
      style={{ position: 'absolute', left: TIMER_RECT.x, top: TIMER_RECT.y, width: TIMER_RECT.w, height: TIMER_RECT.h, zIndex: hovered ? 20 : undefined }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={spriteSrc(lightingSrc(TIMER_FRAMES[tick], lighting))}
        alt=""
        draggable={false}
        className="block w-full h-full"
        style={{
          imageRendering: 'pixelated',
          filter: lampOn ? 'none' : 'brightness(0.72)',
          transition: reduce ? 'none' : 'filter 0.4s ease',
        }}
      />
      {/* The digits: emissive like the clock's, so the lamp does not dim them. The label above carries the meaning. */}
      <div
        aria-hidden
        className={`absolute flex items-center justify-center ${done && !reduce ? 'clock-colon' : ''}`}
        style={{
          left: TIMER_FACE.x,
          top: TIMER_FACE.y,
          width: TIMER_FACE.w,
          height: TIMER_FACE.h,
          pointerEvents: 'none',
          fontFamily: 'var(--font-pixel), "Courier New", monospace',
          fontSize: '12px',
          lineHeight: 1,
          color: '#35e65c',
          textShadow: '0 0 3px rgba(53,230,92,0.55)',
          opacity: paused ? 0.6 : undefined,
        }}
      >
        {faceText(shown, now)}
      </div>
    </RoomObject>
  )
}
