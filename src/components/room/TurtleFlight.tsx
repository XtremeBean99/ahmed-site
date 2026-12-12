'use client'

import { useEffect, useRef, useState } from 'react'
import { useLighting, lightingSrc } from '@/lib/room/lighting'
import { loadSprites, spriteSrc } from '@/lib/room/sprites'
import { TURTLE_RECT } from '@/lib/room/objects'
import { GURTLE_LOOKS, type GurtleLook } from '@/lib/games/gurtle-look'
import {
  FLIGHT_MS, FLIGHT_SPRITES, SCENT_HAND, cuesBetween, feathersAt, flightPose, scentAt, trailAt, type FlightCue, type FlightSprite,
} from '@/lib/room/turtle-flight'

const TICK_MS = 40
const turtle = (look: GurtleLook, sprite: FlightSprite) => `/room/turtle-${look}-${sprite}.png`
/** Like the ribbon behind it, never graded: the smell glows a little at night. */
const HANDS = ['/room/scent-hand-1.png', '/room/scent-hand-2.png'] as const
/** The fingertip's height in the hand sprite. */
const TIP_Y = 9
const FEATHER = { src: '/room/feather.png', w: 14, h: 12 }

const FLIGHT_ART = [...GURTLE_LOOKS.flatMap((l) => FLIGHT_SPRITES.map((s) => turtle(l, s))), FEATHER.src]

/** Fetches every frame for the current light, so take-off never waits on the network. */
export const useFlightSprites = (wanted: boolean) => {
  const lighting = useLighting()
  useEffect(() => {
    if (wanted) loadSprites([...HANDS, ...FLIGHT_ART.map((src) => lightingSrc(src, lighting))])
  }, [wanted, lighting])
}

interface TurtleFlightProps {
  look: GurtleLook
  /** A sound is due: Room plays it through the SFX settings. */
  onCue: (cue: FlightCue) => void
  onDone: () => void
}

/**
 * One flight to the pie and back (lib/room/turtle-flight.ts), from mount to `onDone`.
 * All scenery: hidden from assistive tech and never in the way of a click, so the pie
 * still opens the cookbook with a turtle's nose in it.
 */
export function TurtleFlight({ look, onCue, onDone }: TurtleFlightProps) {
  const lighting = useLighting()
  const [t, setT] = useState(0)
  const handlers = useRef({ onCue, onDone })
  useEffect(() => { handlers.current = { onCue, onDone } }, [onCue, onDone])

  useEffect(() => {
    const started = performance.now()
    let last = 0
    const id = setInterval(() => {
      const now = performance.now() - started
      cuesBetween(last, now).forEach((cue) => handlers.current.onCue(cue))
      last = now
      setT(now)
      if (now >= FLIGHT_MS) { clearInterval(id); handlers.current.onDone() }
    }, TICK_MS)
    return () => clearInterval(id)
  }, [])

  const pose = flightPose(t)
  const scent = scentAt(t)
  const art = (src: string) => spriteSrc(lightingSrc(src, lighting))

  const trail = trailAt(t)

  return (
    <div aria-hidden className="absolute inset-0 pointer-events-none" style={{ zIndex: 7 }}>
      {scent && (
        <div style={{ opacity: scent.opacity * 0.6 }}>
          {trail.map((p, i) => (
            <span key={i} className="absolute" style={{ left: p.x, top: p.y, width: p.size, height: p.size, background: '#fff6de' }} />
          ))}
        </div>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={art(turtle(look, pose.sprite))}
        alt=""
        draggable={false}
        width={TURTLE_RECT.w}
        height={TURTLE_RECT.h}
        className="absolute max-w-none"
        style={{
          left: pose.at.x,
          top: pose.at.y,
          imageRendering: 'pixelated',
          transform: `rotate(${pose.rotate}deg)${pose.facingRight ? '' : ' scaleX(-1)'}`,
        }}
      />
      {scent && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={spriteSrc(HANDS[scent.beckon ? 1 : 0])}
          alt=""
          draggable={false}
          width={SCENT_HAND.w}
          height={SCENT_HAND.h}
          className="absolute max-w-none"
          style={{ left: scent.tip.x, top: scent.tip.y - TIP_Y, imageRendering: 'pixelated', opacity: scent.opacity }}
        />
      )}
      {feathersAt(t).map((f, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src={art(FEATHER.src)}
          alt=""
          draggable={false}
          width={FEATHER.w}
          height={FEATHER.h}
          className="absolute max-w-none"
          style={{ left: f.at.x, top: f.at.y, imageRendering: 'pixelated', opacity: f.opacity, transform: `rotate(${f.rotate}deg)` }}
        />
      ))}
    </div>
  )
}
