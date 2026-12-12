'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotion } from '@/lib/use-reduced-motion'
import { RoomObject } from './RoomObject'
import { useLighting, lightingSrc } from '@/lib/room/lighting'
import { loadSprites, spriteSrc } from '@/lib/room/sprites'
import { TURTLE_RECT } from '@/lib/room/objects'
import type { FlightCue } from '@/lib/room/turtle-flight'
import { TurtleFlight, useFlightSprites } from './TurtleFlight'
import { GURTLE_LOOKS, toggleLook, useGurtleLook, type GurtleLook } from '@/lib/games/gurtle-look'

type Frame = 'idle' | 'blink' | 'happy' | 'hide'
const FRAMES: readonly Frame[] = ['idle', 'blink', 'happy', 'hide']
const art = (look: GurtleLook, frame: Frame, hover: boolean) => `/room/turtle-${look}-${frame}${hover ? '-hover' : ''}.png`

/** Into the shell, then out as the other turtle. */
const TUCK_MS = 280
const HAPPY_MS = 1000

/** His trips to the pie: the first soon after the room opens, then now and again. */
const FIRST_FLIGHT_MS = 20_000
const NEXT_FLIGHT_MS = 180_000
const FLIGHT_SPREAD_MS = 120_000
/** `?fly` is for watching it without the wait. */
const FORCED_FLIGHT_MS = 2000
/** He was busy, or nobody was looking: try again. */
const RETRY_MS = 2000
/** Reduced motion gets a still sniff towards the window instead. */
const SNIFF_MS = 2400

/** A 7x6 pixel heart, drawn at 2 stage px a pixel like the room art. */
const HEART = ['.XX.XX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.', '..XXX..', '...X...']
const HEART_COLOUR: Record<GurtleLook, string> = { gurtle: '#8ac25a', jurtle: '#f0679a' }

function Heart({ colour }: { colour: string }) {
  return (
    <svg width={14} height={12} viewBox="0 0 7 6" shapeRendering="crispEdges" style={{ display: 'block', filter: 'drop-shadow(1px 1px 0 #3d2e1e)' }}>
      {HEART.flatMap((row, y) => row.split('').map((c, x) => (c === 'X' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={colour} /> : null)))}
    </svg>
  )
}

interface RoomGurtleProps {
  /** The hotspot's name, per look ("Gurtle the turtle, give him a tap"). */
  labels: Record<GurtleLook, string>
  /** After a swap: Room plays the twinkle and shows a line. */
  onSwap: (look: GurtleLook) => void
  /** Something else has the floor (the cat eating, the tour, the zoom to the desk): no take-off. */
  paused: boolean
  /** A sound in his flight is due. */
  onCue: (cue: FlightCue) => void
}

/**
 * Gurtle, the word game's mascot, on the rug (art from scripts/draw-gurtle.mjs).
 * He blinks now and then; a click tucks him into his shell and he comes out as
 * Jurtle (pink shell, bow), or back again. The look is shared with the desk
 * icon and the game (lib/games/gurtle-look). Reduced motion keeps the swap and
 * drops the hop and the hearts. Every few minutes the smell of the pie gets to
 * him and he flies to it (TurtleFlight). Renders after mount, so the stored look shows
 * from the first frame.
 */
export function RoomGurtle({ labels, onSwap, paused, onCue }: RoomGurtleProps) {
  const look = useGurtleLook()
  const lighting = useLighting()
  const reduce = useReducedMotion()
  const [mounted, setMounted] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [pose, setPose] = useState<Exclude<Frame, 'blink'>>('idle')
  const [blink, setBlink] = useState(false)
  const [swaps, setSwaps] = useState(0)
  const [flying, setFlying] = useState(false)
  const [sniffing, setSniffing] = useState(false)
  const trips = useRef(0)
  const busy = useRef(false)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  useEffect(() => {
    setMounted(true)
    const pending = timers.current
    return () => pending.forEach(clearTimeout)
  }, [])

  // Load every frame of both looks for the current lighting: a swap never flashes or refetches.
  useEffect(() => {
    loadSprites(GURTLE_LOOKS.flatMap((l) => FRAMES.flatMap((f) => [false, true].map((h) => lightingSrc(art(l, f, h), lighting)))))
  }, [lighting])

  useEffect(() => {
    if (reduce || pose !== 'idle') return
    let t: ReturnType<typeof setTimeout>
    const loop = () => {
      t = setTimeout(() => {
        setBlink(true)
        t = setTimeout(() => { setBlink(false); loop() }, 150)
      }, 2600 + Math.random() * 3200)
    }
    loop()
    return () => { clearTimeout(t); setBlink(false) }
  }, [pose, reduce])

  useFlightSprites(mounted && !reduce)
  const grounded = useRef(false)
  useEffect(() => { grounded.current = paused || hovered }, [paused, hovered])
  useEffect(() => {
    if (flying) return
    let t: ReturnType<typeof setTimeout>
    const go = () => {
      if (grounded.current || busy.current || document.hidden) { t = setTimeout(go, RETRY_MS); return }
      trips.current += 1
      if (!reduce) { setFlying(true); return }
      setSniffing(true)
      t = setTimeout(() => { setSniffing(false); wait() }, SNIFF_MS)
    }
    const wait = () => {
      const forced = new URLSearchParams(window.location.search).has('fly')
      const first = forced ? FORCED_FLIGHT_MS : FIRST_FLIGHT_MS
      t = setTimeout(go, trips.current === 0 ? first : NEXT_FLIGHT_MS + Math.random() * FLIGHT_SPREAD_MS)
    }
    wait()
    return () => { clearTimeout(t); setSniffing(false) }
  }, [flying, reduce])
  const land = useCallback(() => setFlying(false), [])
  // Reduced motion switched on in mid-air: straight back to the rug.
  useEffect(() => { if (reduce) setFlying(false) }, [reduce])

  const swap = useCallback(() => {
    if (busy.current) return
    busy.current = true
    setPose('hide')
    timers.current.push(setTimeout(() => {
      const next = toggleLook()
      setPose('happy')
      setSwaps((n) => n + 1)
      onSwap(next)
      timers.current.push(setTimeout(() => { setPose('idle'); busy.current = false }, HAPPY_MS))
    }, reduce ? 0 : TUCK_MS))
  }, [onSwap, reduce])

  if (!mounted) return null
  if (flying) return <TurtleFlight look={look} onCue={onCue} onDone={land} />
  const smelling = sniffing && pose === 'idle'
  const frame: Frame = pose === 'idle' && blink ? 'blink' : pose

  return (
    <div
      style={{ position: 'absolute', left: TURTLE_RECT.x, top: TURTLE_RECT.y, width: TURTLE_RECT.w, height: TURTLE_RECT.h }}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') setHovered(true) }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') setHovered(false) }}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
    >
      <RoomObject
        label={labels[look]}
        showTooltip={hovered}
        onActivate={() => setHovered(true)}
        onDeactivate={() => setHovered(false)}
        onClick={swap}
      >
        <motion.div
          key={swaps}
          animate={reduce || swaps === 0 ? { y: 0 } : { y: [0, -12, 0, -4, 0] }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={spriteSrc(lightingSrc(smelling ? `/room/turtle-${look}-sniff.png` : art(look, frame, hovered), lighting))}
            alt=""
            draggable={false}
            width={TURTLE_RECT.w}
            height={TURTLE_RECT.h}
            // Drawn facing right; on the rug he faces into the room, unless he smells the pie.
            style={{ display: 'block', imageRendering: 'pixelated', transform: smelling ? undefined : 'scaleX(-1)' }}
          />
        </motion.div>
      </RoomObject>
      {/* Hearts float up from the head after a swap (emissive, never graded). */}
      {swaps > 0 && !reduce && (
        <div key={swaps} aria-hidden className="absolute pointer-events-none" style={{ left: 2, top: -6, width: 48, height: 40 }}>
          {[0, 1, 2].map((i) => (
            <motion.div
              key={i}
              className="absolute"
              style={{ left: i * 14, bottom: 0 }}
              initial={{ opacity: 0, y: 0 }}
              animate={{ opacity: [0, 1, 1, 0], y: -34 - i * 4 }}
              transition={{ duration: 1.1, delay: 0.05 + i * 0.12, ease: 'easeOut' }}
            >
              <Heart colour={HEART_COLOUR[look]} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  )
}
