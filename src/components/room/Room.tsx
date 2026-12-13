'use client'

import { useState, useEffect, useCallback, useRef, useLayoutEffect, useMemo } from 'react'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import { useReducedMotion } from '@/lib/use-reduced-motion'
import {
  ROOM_OBJECTS,
  MONITOR_LOADING_FRAMES,
  MONITOR_LOADING_RECT,
  SIDE_TABLE_RECT,
  CLOCK_FACE_RECT,
  CLOCK_FACE_SKEW_DEG,
  SPRITE_FRAME_MS,
  LIGHTING_FADE_MS,
  POSTER_ALT_FRAME,
  POSTER_LOOP_FROM,
  SAITAMA_LOOP_FROM,
  WINDOW_GLASS,
  SHELF_ITEMS,
  BEDSIDE_BOOK,
  catSpotFor,
  type CatSpot,
} from '@/lib/room/objects'
import { TOUR_STEP_IDS, tourFocusX, tourTarget } from '@/lib/room/tour'
import { useStageScale } from '@/lib/room/useStageScale'
import { releaseVelocity, stepMomentum } from '@/lib/room/pan'
import { loadPrefs, savePrefs } from '@/lib/room/storage'
import { bonsaiFrames, bonsaiStage, BONSAI_LOOP_FROM, type BonsaiStage } from '@/lib/room/bonsai'
import { RoomStage } from './RoomStage'
import { RoomHud } from './RoomHud'
import { RoomAudioProvider } from './RoomAudioProvider'
import { NowPlaying } from './NowPlaying'
import { Monitor } from './Monitor'
import { RoomSpeakers } from './RoomSpeakers'
import { AnimatedSprite } from './AnimatedSprite'
import { ShelfBooks } from './ShelfBooks'
import type { ReaderLabels } from './RoomReader'
import { SHELF_BOOKS } from '@/lib/room/books'
import { DeskView } from './DeskView'
import { SideTableClock } from './SideTableClock'
import { RoomCalendar } from './RoomCalendar'
import { RoomObject } from './RoomObject'
import { RoomIpod } from './RoomIpod'
import { RoomWindow } from './RoomWindow'
import { rainyPick } from '@/lib/recipes/rainy'
import type { Weather } from '@/lib/room/weather'
import { useSfx } from './RoomSfxProvider'
import { addDiscovery, DISCOVERY_IDS } from '@/lib/room/discoveries'
import { appFromSearch } from '@/lib/room/deep-link'
import { DiscoveriesBadge } from './DiscoveriesBadge'
import { RoomCat } from './RoomCat'
import { RoomTimer } from './RoomTimer'
import { useKitchenTimers } from '@/lib/room/use-kitchen-timers'
import { dishOf } from '@/lib/room/kitchen-timer'
import type { Timer } from '@/lib/recipes/timers'
import { RoomGurtle } from './RoomGurtle'
import type { FlightCue } from '@/lib/room/turtle-flight'
import { GURTLE_LOOK_EVENT, useGurtleLook, type GurtleLook } from '@/lib/games/gurtle-look'
import { TourCard, TourSpotlight, type TourLabels } from './RoomTour'
import {
  ICON_LINKEDIN,
  ICON_GITHUB,
  ICON_PAINT,
  ICON_MINESWEEPER,
  ICON_SNAKE,
  ICON_TYPING,
  ICON_GURTLE,
  ICON_JURTLE,
  ICON_HIGHSCORES,
  ICON_REQUEST,
  ICON_RECIPES,
  ICON_BLACKJACK,
  ICON_SOLITAIRE,
  ICON_PONG,
  ICON_BREAKOUT,
  ICON_CHESS,
  ICON_MAHJONG,
  ICON_README,
  ICON_MUSIC,
  ICON_LEGAL,
  ICON_SETTINGS,
  ICON_MOVIE,
} from './DeskIcon'
import type { DesktopShortcut } from './DeskDesktop'
import { DURATION } from '@/lib/motion'
import type { Dictionary } from '@/lib/i18n/dictionaries/en'
import { calendarLabel, calendarNote, type CalendarCopy, type CalendarDate } from '@/lib/room/calendar'
import { useLightingClock, LightingProvider, lightingSrc, LIGHTING_STATES, type LightingState } from '@/lib/room/lighting'
import { loadSprites } from '@/lib/room/sprites'

// The e-reader is only needed once a book is opened.
const RoomReader = dynamic(() => import('./RoomReader').then((m) => m.RoomReader), { ssr: false })

type View = 'room' | 'zooming' | 'desk' | 'leaving'

interface RoomProps {
  dict: {
    room: {
      navLabel: string
      monitorLabel: string
      posterLabel: string
      saitamaLabel: string
      calendar: CalendarCopy
      bonsaiLabel: string
      bonsaiStageLabels: string[]
      pieLabel: string
      catanLabel: string
      booksLabel: string
      vhsLabel: string
      shelfGameLabels: Record<string, string>
      guestbookBookLabel: string
      bookLabels: Record<string, string>
      reader: ReaderLabels
      lampLabel: string
      catLabel: string
      catWake: string[]
      catBowlLabel: string
      catFed: string[]
      turtleLabel: Record<GurtleLook, string>
      turtleToJurtle: string[]
      turtleToGurtle: string[]
      tour: TourLabels
      coffeeLabel: string
      ipodLabel: string
      sideTableClockLabel: string
      timerLabel: string
      timerPausedLabel: string
      timerDoneLabel: string
      timerTip: string
      timerPausedTip: string
      timerDoneTip: string
      timerRang: string
      rainyDay: string
      snowyDay: string
      sideTableDrawerLabel: string
      windowLabel: string
      posterClickHint: string
      hint: string
      hintTouch: string
      skip: string
      audio: {
        play: string
        pause: string
        skip: string
        nowPlaying: string
        speakersLabel: string
        volume: string
      }
      discoveryTitle: string
      discoveryFound: string
      discoveryLocked: string
      discoveryLabels: Record<string, string>
    }
    // Derived from en.ts, so an app's new copy flows through without touching this file.
    desk: Dictionary['desk']
    legal: Dictionary['legal']
  }
  readmeContent: string
}

export function Room({ dict, readmeContent }: RoomProps) {
  const t = dict
  const reduce = useReducedMotion()
  const { scale, mobile, portrait } = useStageScale()
  const [view, setView] = useState<View>('desk')
  const [lampOn, setLampOn] = useState(true)
  const [lampFlicker, setLampFlicker] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const [clock24h, setClock24h] = useState(true)
  const [sideTableOpen, setSideTableOpen] = useState(false)
  const [sideTableHovered, setSideTableHovered] = useState(false)
  const [windowHovered, setWindowHovered] = useState(false)
  const [lampHovered, setLampHovered] = useState(false)
  const [sfxEnabled, setSfxEnabled] = useState(true)
  const [sfxVolume, setSfxVolumeState] = useState(0.5)
  const [konamiOpen, setKonamiOpen] = useState(false)
  // App the desk view should open on arrival (set by the shelf VHS).
  const [pendingApp, setPendingApp] = useState<string | null>(null)
  const [discoveryToast, setDiscoveryToast] = useState<string | null>(null)
  const [hintPulses, setHintPulses] = useState(false)
  const [hasDragged, setHasDragged] = useState(false)
  // Where the cat sleeps this visit (set once prefs load, so the server render has no cat).
  const [catSpot, setCatSpot] = useState<CatSpot | null>(null)
  // How far the bonsai has grown, from the visit count (also set once prefs load).
  const [bonsai, setBonsai] = useState<BonsaiStage | null>(null)
  // The guided tour's step, or null when it is not running.
  const [tourStep, setTourStep] = useState<number | null>(null)
  // Counts the kitchen timer's alarms; each increase wakes the cat (RoomCat).
  const [alarm, setAlarm] = useState(0)

  // One toast timer for all of them, so an older toast's timeout never clears a newer one early.
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const showToast = useCallback((text: string, ms: number) => {
    if (toastTimer.current) clearTimeout(toastTimer.current)
    setToast(text)
    toastTimer.current = setTimeout(() => setToast(null), ms)
  }, [])

  const discover = useCallback((id: string, label: string) => {
    if (addDiscovery(id)) {
      setDiscoveryToast(label)
      setTimeout(() => setDiscoveryToast(null), 2000)
      window.dispatchEvent(new Event('room:discovery'))
    }
  }, [])

  const sfx = useSfx()

  // Mobile drag-to-pan: the fill-height scale makes the stage wider than the
  // viewport, so a drag slides the view across the room. Pan lives in React
  // state (the old version wrote straight to the DOM and lost the offset on
  // the next re-render).
  const STAGE_W = 1408
  const STAGE_H = 768
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const panXRef = useRef(0)
  // `moved` flips once the finger passes PAN_SLOP: from then on it is a pan, not a tap.
  const dragStartRef = useRef<{ x: number; y: number; px: number; moved: boolean } | null>(null)
  const panRafRef = useRef(0)
  const momentumRef = useRef(0)
  const samplesRef = useRef<{ t: number; x: number }[]>([])
  const hasDraggedRef = useRef(false)

  const clampPanX = useCallback((px: number) => {
    const stageWidth = STAGE_W * (window.innerHeight / STAGE_H)
    const maxX = Math.max(0, (stageWidth - window.innerWidth) / 2)
    return Math.max(-maxX, Math.min(maxX, px))
  }, [])

  const stopMomentum = useCallback(() => {
    cancelAnimationFrame(panRafRef.current)
    momentumRef.current = 0
  }, [])

  useEffect(() => {
    if (!mobile) return
    // A drag may start on an object (on a phone the monitor fills most of the view):
    // it only becomes a pan past PAN_SLOP, and then the object's click is swallowed.
    const PAN_SLOP = 8
    const swallowClick = () => {
      const stop = (ev: MouseEvent) => { ev.stopPropagation(); ev.preventDefault() }
      window.addEventListener('click', stop, { capture: true, once: true })
      setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 400)
    }
    const onDown = (e: PointerEvent) => {
      if (view !== 'room') return
      stopMomentum()
      samplesRef.current = []
      const el = e.target as HTMLElement
      if (el.closest('input,textarea,select')) return
      if (el.closest('#room-stage-outer') === null) return
      dragStartRef.current = { x: e.clientX, y: e.clientY, px: panXRef.current, moved: false }
    }
    const onMove = (e: PointerEvent) => {
      const start = dragStartRef.current
      if (!start) return
      if (!start.moved) {
        if (Math.abs(e.clientX - start.x) < PAN_SLOP) return
        start.moved = true
      }
      const next = clampPanX(start.px + (e.clientX - start.x))
      panXRef.current = next
      samplesRef.current.push({ t: performance.now(), x: next })
      if (!hasDraggedRef.current) {
        hasDraggedRef.current = true
        setHasDragged(true)
      }
      cancelAnimationFrame(panRafRef.current)
      panRafRef.current = requestAnimationFrame(() => setPan({ x: next, y: 0 }))
    }
    const onUp = () => {
      const start = dragStartRef.current
      if (!start) return
      dragStartRef.current = null
      if (!start.moved) return
      swallowClick()
      if (reduce !== false) return
      const v = releaseVelocity(samplesRef.current, performance.now())
      if (v === 0) return
      const maxX = Math.max(0, (STAGE_W * (window.innerHeight / STAGE_H) - window.innerWidth) / 2)
      momentumRef.current = v
      const glide = (last: number) => {
        const now = performance.now()
        const dt = Math.min(now - last, 64)
        const next = stepMomentum(panXRef.current, momentumRef.current, dt, -maxX, maxX)
        panXRef.current = next.x
        momentumRef.current = next.v
        setPan({ x: next.x, y: 0 })
        if (!next.done) panRafRef.current = requestAnimationFrame(() => glide(now))
      }
      panRafRef.current = requestAnimationFrame(() => glide(performance.now()))
    }
    const onCancel = () => {
      dragStartRef.current = null
      samplesRef.current = []
    }
    window.addEventListener('pointerdown', onDown, { passive: true })
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onCancel)
    return () => {
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onCancel)
      cancelAnimationFrame(panRafRef.current)
    }
  }, [mobile, view, clampPanX, reduce, stopMomentum])

  // Keep the panned offset valid across rotations and window resizes.
  useEffect(() => {
    if (!mobile) return
    const onResize = () => {
      stopMomentum()
      setPan({ x: clampPanX(panXRef.current), y: 0 })
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [mobile, clampPanX, stopMomentum])

  // Preload desk close-up art on idle so entering the desk is instant
  useEffect(() => {
    const preload = () => {
      // The same copies the Monitor animates with, so each file is fetched once.
      loadSprites(MONITOR_LOADING_FRAMES)
      const deskArts = ['/room/desk-closeup.png', '/room/desk-closeup-lamp-off.png']
      for (const src of deskArts) {
        const img = new window.Image()
        img.src = src
      }
    }
    if (typeof requestIdleCallback !== 'undefined') {
      const id = requestIdleCallback(preload)
      return () => cancelIdleCallback(id)
    }
    const id = setTimeout(preload, 1000)
    return () => clearTimeout(id)
  }, [])


  // Lighting: target normally follows the visitor's local clock, but clicking
  // the window overrides it for the rest of the visit (manualLight). `light`
  // is what is rendered; `prevLight` keeps the outgoing background pair
  // mounted during the 1.5s crossfade. The swap waits for the target
  // backgrounds to load.
  const clockLight = useLightingClock()
  const [manualLight, setManualLight] = useState<LightingState | null>(null)
  const targetLight = manualLight ?? clockLight
  const [light, setLight] = useState<LightingState>('dusk')
  const [prevLight, setPrevLight] = useState<LightingState | null>(null)
  useEffect(() => {
    if (targetLight === light) return
    if (reduce) { setLight(targetLight); return }
    let cancelled = false
    const srcs = [
      lightingSrc('/room/background.png', targetLight),
      lightingSrc('/room/background-lamp-off.png', targetLight),
    ]
    Promise.all(srcs.map((s) => new Promise<void>((res) => {
      const img = new window.Image()
      img.onload = () => res(); img.onerror = () => res(); img.src = s
    }))).then(() => {
      if (cancelled) return
      setLight(targetLight)
      setTimeout(() => setPrevLight(null), LIGHTING_FADE_MS)
    })
    return () => { cancelled = true }
  }, [targetLight, light, reduce])

  const cycleLight = useCallback(() => {
    setManualLight(LIGHTING_STATES[(LIGHTING_STATES.indexOf(light) + 1) % LIGHTING_STATES.length])
  }, [light])

  // Rainy-day suggestion: the first window click of this page load, once the weather is known to be wet. A
  // click on a clear day, or before the weather loads, does not use it up. Refs, so none of this re-renders.
  const weatherRef = useRef<Weather | null>(null)
  const visitRef = useRef(0)
  const suggestedRef = useRef(false)
  const onWeather = useCallback((w: Weather) => { weatherRef.current = w }, [])
  const clickWindow = useCallback(() => {
    cycleLight()
    const w = weatherRef.current
    if (suggestedRef.current || !w || w.kind === 'clear') return
    suggestedRef.current = true
    const line = w.kind === 'snow' ? t.room.snowyDay : t.room.rainyDay
    showToast(line.replace('{dish}', rainyPick(visitRef.current).title), 4000)
  }, [cycleLight, showToast, t.room.rainyDay, t.room.snowyDay])

  useEffect(() => { const p = loadPrefs(); setLampOn(p.lampOn); setClock24h(p.clock24h); setSideTableOpen(p.sideTableOpen); setSfxEnabled(p.sfx); setSfxVolumeState(p.sfxVolume); setHintPulses(p.visitCount <= 1); setCatSpot(catSpotFor(p.visitCount)); setBonsai(bonsaiStage(p.visitCount, window.location.search)); visitRef.current = p.visitCount; savePrefs({ visitCount: p.visitCount + 1 }) }, [])

  // Timeout refs
  const safetyRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const navigatingRef = useRef(false)
  const keyBufRef = useRef<string[]>([])

  // Deep-link: #desk, ?app=<id> (lands on the desk with that app open), or ?tour (the room tour)
  useEffect(() => {
    const app = appFromSearch(window.location.search)
    const url = new URL(window.location.href)
    if (url.searchParams.has('tour')) {
      url.searchParams.delete('tour')
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash)
      setView('room')
      setTourStep(0)
    } else if (app) {
      setView('desk')
      setPendingApp(app)
    } else if (window.location.hash === '#desk') {
      setView('desk')
    }
  }, [])

  // History: popstate → back to room
  useEffect(() => {
    const onPop = () => {
      if (view === 'desk') {
        setView('room')
        // If we pushed state, pop it; otherwise just update hash
        if (window.location.hash === '#desk') {
          window.location.hash = ''
        }
      }
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [view])

  // Clear timeouts helper
  const clearTimeouts = useCallback(() => {
    if (safetyRef.current) { clearTimeout(safetyRef.current); safetyRef.current = null }
    if (navRef.current) { clearTimeout(navRef.current); navRef.current = null }
  }, [])

  // Shared helper: enter desk view, clearing both timers + pan state
  const enterDesk = useCallback(() => {
    clearTimeouts()
    panXRef.current = 0
    setPan({ x: 0, y: 0 })
    setView('desk')
    window.history.pushState({ view: 'desk' }, '', '#desk')
    navigatingRef.current = false
  }, [clearTimeouts])

  useEffect(() => {
    return () => clearTimeouts()
  }, [clearTimeouts])
  const handleEnter = useCallback(() => {
    sfx.play('pcStart')
    if (reduce || navigatingRef.current) {
      enterDesk()
      return
    }
    navigatingRef.current = true
    setView('zooming')

    // Safety timeout: force entry after 1.5s
    safetyRef.current = setTimeout(enterDesk, 1500)

    // After zoom completes (~800 ms)
    navRef.current = setTimeout(enterDesk, 800)
  }, [reduce, enterDesk, sfx])

  // Escape cancels zoom
  const cancelTransition = useCallback(() => {
    setView('room')
    navigatingRef.current = false
    clearTimeouts()
  }, [clearTimeouts])

  useEffect(() => {
    if (view !== 'zooming') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') cancelTransition()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [view, cancelTransition])

  // Desk → back to room
  const handleDeskBack = useCallback(() => {
    // popstate handler will catch this
    if (window.location.hash === '#desk') {
      window.history.back()
    } else {
      setView('room')
    }
  }, [])

  // The guided tour runs in the room; from the desk it walks back there first.
  const startTour = useCallback(() => {
    if (view === 'desk') handleDeskBack()
    setHintPulses(false)
    setTourStep(0)
  }, [view, handleDeskBack])
  const closeTour = useCallback(() => setTourStep(null), [])

  // On a phone only part of the room is in view: pan each step's target to the middle.
  useEffect(() => {
    if (tourStep === null || !mobile || view !== 'room' || !catSpot) return
    const fx = tourFocusX(TOUR_STEP_IDS[tourStep], catSpot)
    if (fx === null) return
    stopMomentum()
    const x = clampPanX((STAGE_W / 2 - fx) * (window.innerHeight / STAGE_H))
    panXRef.current = x
    setPan({ x, y: 0 })
  }, [tourStep, mobile, view, catSpot, clampPanX, stopMomentum])
  // Konami code (ArrowUp ArrowUp ArrowDown ArrowDown ArrowLeft ArrowRight ArrowLeft ArrowRight b a)
  // opens the terminal easter egg.
  useEffect(() => {
    const KONAMI = [
      "ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown",
      "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight",
      "b", "a",
    ]
    const onKey = (e: KeyboardEvent) => {
      const buf = keyBufRef.current
      buf.push(e.key)
      if (buf.length > 10) buf.shift()
      if (buf.length === 10 && KONAMI.every((k, i) => k === buf[i])) {
        setKonamiOpen(true)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  // Desk app discovery: listen for DeskView shortcut opens
  useEffect(() => {
    const handler = (e: Event) => {
      const appId = (e as CustomEvent<string>).detail
      if (appId && (DISCOVERY_IDS as readonly string[]).includes(appId)) {
        discover(appId, t.room.discoveryLabels[appId] ?? appId)
      }
    }
    window.addEventListener('room:app-open', handler)
    return () => window.removeEventListener('room:app-open', handler)
  }, [discover, t.room.discoveryLabels])

  // Night sky is a discovery once the visitor is in the room after dark.
  useEffect(() => {
    if (light === 'night') discover('night', t.room.discoveryLabels.night)
  }, [light, discover, t.room.discoveryLabels])

  // '?' key re-triggers first-visit hint pulses
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key !== '?') return
      const target = e.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') return
      setHintPulses(true)
      setTimeout(() => setHintPulses(false), 5000)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Cancel hint pulses on first user interaction
  useEffect(() => {
    if (!hintPulses) return
    const cancel = () => setHintPulses(false)
    window.addEventListener('pointerdown', cancel, { once: true })
    window.addEventListener('keydown', cancel, { once: true })
    return () => {
      window.removeEventListener('pointerdown', cancel)
      window.removeEventListener('keydown', cancel)
    }
  }, [hintPulses])


  const wakeCat = useCallback(() => {
    discover('cat', t.room.discoveryLabels.cat)
    sfx.tone('mew')
    setTimeout(() => sfx.tone('purr'), 450)
    const lines = t.room.catWake
    showToast(lines[Math.floor(Math.random() * lines.length)], 2400)
  }, [discover, sfx, showToast, t.room.catWake, t.room.discoveryLabels])

  // Gurtle on the rug, or Jurtle: the look follows a click here or in the game.
  const gurtleLook = useGurtleLook()
  const swapTurtle = useCallback((look: GurtleLook) => {
    sfx.tone('sparkle')
    const lines = look === 'jurtle' ? t.room.turtleToJurtle : t.room.turtleToGurtle
    showToast(lines[Math.floor(Math.random() * lines.length)], 2400)
  }, [sfx, showToast, t.room.turtleToJurtle, t.room.turtleToGurtle])
  // Meeting Jurtle is a discovery, wherever the swap happened.
  useEffect(() => {
    const onLook = (e: Event) => {
      if ((e as CustomEvent<GurtleLook>).detail === 'jurtle') discover('jurtle', t.room.discoveryLabels.jurtle)
    }
    window.addEventListener(GURTLE_LOOK_EVENT, onLook)
    return () => window.removeEventListener(GURTLE_LOOK_EVENT, onLook)
  }, [discover, t.room.discoveryLabels])

  // A cookbook timer ended while this tab is in front. The mew plays in either view; the toast and the cat's
  // waking belong to the room. The mew follows the SFX settings, like every other sound here.
  const kitchenDone = useCallback((timer: Timer) => {
    sfx.tone('mew')
    if (view === 'desk') return
    setAlarm((n) => n + 1)
    showToast(t.room.timerRang.replace('{dish}', dishOf(timer.label)), 4000)
  }, [sfx, view, showToast, t.room.timerRang])
  useKitchenTimers(kitchenDone)

  const [catOut, setCatOut] = useState(false)
  const flightCue = useCallback((cue: FlightCue) => { sfx.tone(cue.tone, cue.pitch) }, [sfx])
  const fillBowl = useCallback(() => { sfx.tone('kibble') }, [sfx])
  const catEats = useCallback(() => {
    discover('fed', t.room.discoveryLabels.fed)
    sfx.tone('purr')
    const lines = t.room.catFed
    showToast(lines[Math.floor(Math.random() * lines.length)], 2400)
  }, [discover, sfx, showToast, t.room.catFed, t.room.discoveryLabels])

  const toggleLamp = useCallback(() => {
    discover('lamp', t.room.discoveryLabels.lamp)
    sfx.play('lamp')
    setLampOn((v) => {
      const n = !v
      savePrefs({ lampOn: n })
      setLampFlicker(true)
      setTimeout(() => setLampFlicker(false), 500)
      return n
    })
  }, [sfx, discover, t.room.discoveryLabels])
  const toggleClockFormat = useCallback(() => {
    discover('clock', t.room.discoveryLabels.clock)
    sfx.play('clock')
    setClock24h((v) => {
      const n = !v
      savePrefs({ clock24h: n })
      return n
    })
  }, [sfx, discover, t.room.discoveryLabels])

  const toggleSideTable = useCallback(() => {
    discover('drawer', t.room.discoveryLabels.drawer)
    sfx.play('drawer')
    setSideTableOpen((v) => {
      const n = !v
      savePrefs({ sideTableOpen: n })
      return n
    })
  }, [sfx, discover, t.room.discoveryLabels])

  // Settings app callbacks
  const handleSfxToggle = useCallback((v: boolean) => {
    setSfxEnabled(v)
    sfx.setEnabled(v)
  }, [sfx])
  const handleSfxVolume = useCallback((v: number) => {
    setSfxVolumeState(v)
    sfx.setVolume(v)
  }, [sfx])
  const handleMusicVolume = useCallback((v: number) => {
    savePrefs({ volume: v })
    const audio = document.querySelector('audio')
    if (audio) audio.volume = v
  }, [])
  const handleClockToggle = useCallback(() => {
    toggleClockFormat()
  }, [toggleClockFormat])


  // The wall calendar: a click reads out the day of the year and what's coming up.
  const readCalendar = useCallback((today: CalendarDate) => {
    sfx.play('poster')
    discover('calendar', t.room.discoveryLabels.calendar)
    showToast(calendarNote(today, t.room.calendar), 3000)
  }, [sfx, discover, showToast, t.room.calendar, t.room.discoveryLabels.calendar])
  const calendarLabelFor = useCallback((today: CalendarDate) => calendarLabel(today, t.room.calendar), [t.room.calendar])

  // Poster swap: a click flips the kitagawa art to the alternate poster and a
  // second click flips it back. Hover animation is unaffected.
  const [posterAlt, setPosterAlt] = useState(false)

  // Shelf books: the id of the book open in the reader, or null.
  const [readerBook, setReaderBook] = useState<string | null>(null)

  const openBook = useCallback((id: string) => {
    sfx.play('poster')
    setReaderBook(id)
    discover('books', t.room.discoveryLabels.books)
  }, [sfx, discover, t.room.discoveryLabels.books])

  const openCatan = useCallback(() => {
    discover('catan', t.room.discoveryLabels.catan)
    window.open('/catan', '_blank', 'noopener,noreferrer')
  }, [discover, t.room.discoveryLabels.catan])

  // The pie on the windowsill: the cookbook, in a new tab like Catan.
  const openRecipes = useCallback(() => {
    window.open('/recipes', '_blank', 'noopener,noreferrer')
  }, [])

  // The shelf as seen from the desk: the same items and labels as in the room.
  const deskShelfLabels = useMemo(() => ({
    catan: t.room.catanLabel,
    vhs: t.room.vhsLabel,
    games: t.room.shelfGameLabels as Record<string, string>,
    books: t.room.bookLabels as Record<string, string>,
    ...t.desk.shelf,
  }), [t])

  // Shelf VHS: zoom to the desk and land straight in the player.
  const playTape = useCallback(() => {
    discover('movie', t.room.discoveryLabels.movie)
    setPendingApp('movie')
    handleEnter()
  }, [discover, handleEnter, t.room.discoveryLabels.movie])

  // Shelf games and the bedside guestbook: zoom to the desk and open that app.
  // DeskView announces the open, which counts the app's discovery.
  const openDeskApp = useCallback((app: string) => {
    setPendingApp(app)
    handleEnter()
  }, [handleEnter])

  const monitorObj = ROOM_OBJECTS.find((o) => o.id === 'monitor')!
  const posterObj = ROOM_OBJECTS.find((o) => o.id === 'poster')!
  const saitamaObj = ROOM_OBJECTS.find((o) => o.id === 'saitama')!
  const bonsaiObj = ROOM_OBJECTS.find((o) => o.id === 'bonsai')!
  const pieObj = ROOM_OBJECTS.find((o) => o.id === 'pie')!
  const catanObj = ROOM_OBJECTS.find((o) => o.id === 'catan')!
  const booksObj = ROOM_OBJECTS.find((o) => o.id === 'books')!
  const coffeeObj = ROOM_OBJECTS.find((o) => o.id === 'coffee')!
  const clockObj = ROOM_OBJECTS.find((o) => o.id === 'clock')!
  const ipodObj = ROOM_OBJECTS.find((o) => o.id === 'ipod')!

  // Stage point the zoom converges on: the centre of the monitor glass,
  // (360, 331) in stage coords. Offsets are relative to the monitor rect
  // (235, 257), re-derive if the sprite crop ever changes.
  const screenCenterX = monitorObj.x + 125
  const screenCenterY = monitorObj.y + 74

  // On phones the room opens panned to the desk area (monitor sprite centred)
  // and returns there from the desk. Layout effect: apply before paint so the
  // first room frame never flashes the bed-and-side-table centre.
  useLayoutEffect(() => {
    if (!mobile || view !== 'room') return
    const fillScale = window.innerHeight / STAGE_H
    const x = clampPanX((STAGE_W / 2 - (monitorObj.x + monitorObj.w / 2)) * fillScale)
    panXRef.current = x
    setPan({ x, y: 0 })
  }, [mobile, view, monitorObj, clampPanX])

  const glowX = (screenCenterX / STAGE_W) * 100
  const glowY = (screenCenterY / STAGE_H) * 100
  // An 8-wide grid on the desk (4 across on a portrait phone): about the site, then tools and media, then the games.
  const deskShortcuts: DesktopShortcut[] = [
    { id: 'readme', kind: 'app', target: 'readme', label: t.desk.readme, tooltip: t.desk.readmeTip, icon: ICON_README },
    { id: 'linkedin', kind: 'external', target: 'https://www.linkedin.com/in/ahmed-hussain-0880ba25a/', label: t.desk.linkedin, tooltip: t.desk.linkedinTip, icon: ICON_LINKEDIN, iconSize: 24 },
    { id: 'github', kind: 'external', target: 'https://github.com/XtremeBean99', label: t.desk.github, tooltip: t.desk.githubTip, icon: ICON_GITHUB, iconSize: 48 },
    { id: 'guestbook', kind: 'app', target: 'guestbook', label: t.desk.guestbook, tooltip: t.desk.guestbookTip, icon: ICON_README },
    // Its own page, opened in a new tab like Catan.
    { id: 'recipes', kind: 'external', target: '/recipes', label: t.desk.recipes, tooltip: t.desk.recipesTip, icon: ICON_RECIPES },
    { id: 'request', kind: 'app', target: 'request', label: t.desk.request, tooltip: t.desk.requestTip, icon: ICON_REQUEST },
    { id: 'legal', kind: 'app', target: 'legal', label: t.desk.legal, tooltip: t.desk.legalTip, icon: ICON_LEGAL },
    { id: 'settings', kind: 'app', target: 'settings', label: t.desk.settings, tooltip: t.desk.settingsTip, icon: ICON_SETTINGS },
    { id: 'music', kind: 'app', target: 'music', label: t.desk.music, tooltip: t.desk.musicTip, icon: ICON_MUSIC, iconSize: 48 },
    { id: 'movie', kind: 'app', target: 'movie', label: t.desk.movie, tooltip: t.desk.movieTip, icon: ICON_MOVIE },
    { id: 'paint', kind: 'app', target: 'paint', label: t.desk.paint, tooltip: t.desk.paintTip, icon: ICON_PAINT },
    { id: 'highscores', kind: 'app', target: 'highscores', label: t.desk.highscores, tooltip: t.desk.highscoresTip, icon: ICON_HIGHSCORES },
    { id: 'typing', kind: 'app', target: 'typing', label: t.desk.typing, tooltip: t.desk.typingTip, icon: ICON_TYPING },
    { id: 'minesweeper', kind: 'app', target: 'minesweeper', label: t.desk.minesweeper, tooltip: t.desk.minesweeperTip, icon: ICON_MINESWEEPER, iconSize: 38 },
    { id: 'snake', kind: 'app', target: 'snake', label: t.desk.snake, tooltip: t.desk.snakeTip, icon: ICON_SNAKE },
    { id: 'blackjack', kind: 'app', target: 'blackjack', label: t.desk.blackjack, tooltip: t.desk.blackjackTip, icon: ICON_BLACKJACK },
    { id: 'solitaire', kind: 'app', target: 'solitaire', label: t.desk.solitaire, tooltip: t.desk.solitaireTip, icon: ICON_SOLITAIRE },
    { id: 'pong', kind: 'app', target: 'pong', label: t.desk.pong, tooltip: t.desk.pongTip, icon: ICON_PONG },
    { id: 'breakout', kind: 'app', target: 'breakout', label: t.desk.breakout, tooltip: t.desk.breakoutTip, icon: ICON_BREAKOUT },
    { id: 'chess', kind: 'app', target: 'chess', label: t.desk.chess, tooltip: t.desk.chessTip, icon: ICON_CHESS },
    { id: 'mahjong', kind: 'app', target: 'mahjong', label: t.desk.mahjong, tooltip: t.desk.mahjongTip, icon: ICON_MAHJONG },
    { id: 'gurtle', kind: 'app', target: 'gurtle', label: t.desk.gurtle, tooltip: t.desk.gurtleTip, icon: gurtleLook === 'jurtle' ? ICON_JURTLE : ICON_GURTLE },
  ]

  // How far the phone can pan before the stage edge hits the viewport edge.
  const viewportWidth = typeof window === 'undefined' ? 0 : window.innerWidth
  const panMax = mobile ? Math.max(0, (STAGE_W * scale - viewportWidth) / 2) : 0

  // Desk view
  if (view === 'desk') {
    return (
      <RoomAudioProvider>
        <DeskView
          shortcuts={deskShortcuts}
          backLabel={t.desk.back}
          clickAgainLabel={t.desk.clickAgain}
          screenLabel={t.desk.screenLabel}
          desktopLabel={t.desk.desktop}
          speakersLabel={t.room.audio.speakersLabel}
          lampOn={lampOn}
          lampFlicker={lampFlicker}
          lampLabel={t.room.lampLabel}
          paintLabels={t.desk.paintApp}
          minesLabels={t.desk.mines}
          snakeLabels={t.desk.snakeApp}
          blackjackLabels={t.desk.blackjackApp}
          solitaireLabels={t.desk.solitaireApp}
          pongLabels={t.desk.pongApp}
          breakoutLabels={t.desk.breakoutApp}
          chessLabels={t.desk.chessApp}
          mahjongLabels={t.desk.mahjongApp}
          arcadeLabels={t.desk.arcade}
          musicLabels={t.desk.musicApp}
          legalLabels={t.desk.legalApp}
          legalPrivacy={t.legal.privacy}
          legalTerms={t.legal.terms}
          legalEffectiveDate={t.legal.effectiveDate}
          readmeLabels={t.desk.readmeApp}
          readmeContent={readmeContent}
          onToggleLamp={toggleLamp}
          onBack={handleDeskBack}
          settingsLabels={t.desk.settingsApp}
          sfxOn={sfxEnabled}
          onSfx={handleSfxToggle}
          sfxVolume={sfxVolume}
          onSfxVolume={handleSfxVolume}
          musicVolume={0.3}
          onMusicVolume={handleMusicVolume}
          is24h={clock24h}
          onClock={handleClockToggle}
          terminalLabels={{ title: "Terminal" }}
          guestbookLabels={t.desk.guestbookApp}
          movieLabels={t.desk.movieApp}
          typingLabels={t.desk.typingApp}
          highscoresLabels={t.desk.highscoresApp}
          requestLabels={t.desk.requestApp}
          gurtleLabels={t.desk.gurtleApp}
          shelfLabels={deskShelfLabels}
          onOpenBook={openBook}
          onOpenCatan={openCatan}
          ipodLabel={t.room.ipodLabel}
          onIpod={() => discover('ipod', t.room.discoveryLabels.ipod)}
          initialApp={pendingApp}
          onInitialAppHandled={() => setPendingApp(null)}
          konamiOpen={konamiOpen}
          onKonamiHandled={() => setKonamiOpen(false)}
          tourLabel={t.room.tour.start}
          onStartTour={startTour}
          nowPlayingLabels={t.room.audio}
        />
        {/* A portrait phone shows the player in the desk's own music bar */}
        {!portrait && <NowPlaying labels={t.room.audio} />}
        {/* E-reader, opened from a book on the desk view's shelf */}
        <AnimatePresence>
          {readerBook && (
            <RoomReader
              key={readerBook}
              book={SHELF_BOOKS.find((b) => b.id === readerBook)!}
              labels={t.room.reader}
              onClose={() => setReaderBook(null)}
            />
          )}
        </AnimatePresence>
      </RoomAudioProvider>
    )
  }

  return (
    <RoomAudioProvider>
    <div className="relative w-full h-dvh overflow-hidden bg-[#1a1210] room-cursor">
      <RoomHud
        hintLabel={t.room.hint}
        touchHintLabel={t.room.hintTouch}
        skipLabel={t.room.skip}
        mobile={mobile}
        dismissed={hasDragged}
        tourLabel={t.room.tour.start}
        onTour={startTour}
        touring={tourStep !== null}
      />

      <NowPlaying labels={t.room.audio} />

      {/* Edge chevrons: hint at more room off-screen until the first drag. */}
      {mobile && view === 'room' && !hasDragged && panMax > 0 && (
        <>
          {pan.x > -panMax && (
            <div aria-hidden className="fixed left-0 top-1/2 -translate-y-1/2 z-30 pointer-events-none pl-1">
              <div
                className={reduce ? undefined : 'animate-pulse'}
                style={{
                  width: 20,
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#3d2e1e',
                  border: '2px solid #5a4430',
                  borderRadius: '2px',
                  color: '#e8d5b0',
                  fontFamily: 'var(--font-pixel), "Courier New", monospace',
                  fontSize: '13px',
                  lineHeight: 1,
                }}
              >
                {'<'}
              </div>
            </div>
          )}
          {pan.x < panMax && (
            <div aria-hidden className="fixed right-0 top-1/2 -translate-y-1/2 z-30 pointer-events-none pr-1">
              <div
                className={reduce ? undefined : 'animate-pulse'}
                style={{
                  width: 20,
                  height: 36,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#3d2e1e',
                  border: '2px solid #5a4430',
                  borderRadius: '2px',
                  color: '#e8d5b0',
                  fontFamily: 'var(--font-pixel), "Courier New", monospace',
                  fontSize: '13px',
                  lineHeight: 1,
                }}
              >
                {'>'}
              </div>
            </div>
          )}
        </>
      )}

      <nav aria-label={t.room.navLabel}>
        <LightingProvider state={light}>
        <RoomStage
          scale={scale}
          zoomScale={view === 'zooming' && !reduce ? 3.2 : 1}
          zoomOriginX={screenCenterX}
          zoomOriginY={screenCenterY}
          panX={pan.x}
          panY={pan.y}
          touchNone={mobile}
        >
          {/* Lamp-off background (always present, behind lamp-on) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightingSrc('/room/background-lamp-off.png', light)}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full"
            style={{ imageRendering: 'pixelated' }}
          />

          {/* Lamp-on background (LCP, fades out when lamp off) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightingSrc('/room/background.png', light)}
            alt=""
            fetchPriority="high"
            draggable={false}
            className={`absolute inset-0 w-full h-full ${lampFlicker && !reduce ? 'animate-[lamp-flicker_0.5s_ease-out]' : ''}`}
            style={{
              imageRendering: 'pixelated',
              opacity: lampOn ? 1 : 0,
              transition: reduce ? 'none' : 'opacity 0.4s ease',
            }}
          />

          {/* Outgoing lighting state, fading out over the new one */}
          {prevLight && (
            <div className="absolute inset-0 lighting-fade pointer-events-none" aria-hidden>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={lightingSrc('/room/background-lamp-off.png', prevLight)} alt="" draggable={false}
                className="absolute inset-0 w-full h-full" style={{ imageRendering: 'pixelated' }} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={lightingSrc('/room/background.png', prevLight)} alt="" draggable={false}
                className="absolute inset-0 w-full h-full"
                style={{ imageRendering: 'pixelated', opacity: lampOn ? 1 : 0 }} />
            </div>
          )}

          {/* The city through the window (pixel art per time of day and weather), cut
              to the glass and rendered behind the bonsai on the sill. */}
          <RoomWindow light={light} prevLight={prevLight} onWeather={onWeather} />

          {/* Window is clickable: cycles dawn -> day -> dusk -> night, overriding
              the visitor-local clock for the rest of the visit. */}
          <RoomObject
            label={t.room.windowLabel}
            showTooltip={windowHovered}
            onActivate={() => setWindowHovered(true)}
            onDeactivate={() => setWindowHovered(false)}
            onClick={clickWindow}
            style={{ position: 'absolute', left: WINDOW_GLASS.x, top: WINDOW_GLASS.y, width: WINDOW_GLASS.w, height: WINDOW_GLASS.h }}
          >
            <div style={{ width: WINDOW_GLASS.w, height: WINDOW_GLASS.h }} />
          </RoomObject>

          <Monitor
            label={t.room.monitorLabel}
            x={monitorObj.x}
            y={monitorObj.y}
            w={monitorObj.w}
            h={monitorObj.h}
            frames={monitorObj.frames}
            loadingFrames={MONITOR_LOADING_FRAMES}
            loadingRect={MONITOR_LOADING_RECT}
            href={monitorObj.href!}
            onEnter={handleEnter}
          />

          {/* Desktop speakers, rendered AFTER Monitor so the cabinet buttons
              win clicks over the monitor's big anchor rect. Coffee mug (later
              still) wins its own overlap with the left cabinet. */}
          <RoomSpeakers
            lampOn={lampOn}
            lampFlicker={lampFlicker}
            speakersLabel={t.room.audio.speakersLabel}
          />

          {/* Side table, clickable: toggles the drawer open or closed. Dims with the lamp. */}
          <div
            style={{ position: 'absolute', left: SIDE_TABLE_RECT.x, top: SIDE_TABLE_RECT.y, width: SIDE_TABLE_RECT.w, height: SIDE_TABLE_RECT.h }}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setSideTableHovered(true) }}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') setSideTableHovered(false) }}
            onFocus={() => setSideTableHovered(true)}
            onBlur={() => setSideTableHovered(false)}
          >
            <RoomObject
              label={t.room.sideTableDrawerLabel}
              showTooltip={sideTableHovered}
              onActivate={() => setSideTableHovered(true)}
              onDeactivate={() => setSideTableHovered(false)}
              onClick={toggleSideTable}
              tabIndex={0}
            >
              <motion.img
                src={lightingSrc('/room/side-table-1.png', light)}
                alt=""
                draggable={false}
                className="absolute inset-0"
                style={{
                  width: SIDE_TABLE_RECT.w,
                  height: SIDE_TABLE_RECT.h,
                  imageRendering: 'pixelated',
                  filter: lampOn ? 'none' : 'brightness(0.72)',
                  transition: reduce ? 'none' : 'filter 0.4s ease',
                  opacity: sideTableOpen ? 0 : 1,
                }}
              />
              <motion.img
                src={lightingSrc('/room/side-table-2.png', light)}
                alt=""
                draggable={false}
                className="absolute inset-0"
                style={{
                  width: SIDE_TABLE_RECT.w,
                  height: SIDE_TABLE_RECT.h,
                  imageRendering: 'pixelated',
                  filter: lampOn ? 'none' : 'brightness(0.72)',
                  transition: reduce ? 'none' : 'filter 0.4s ease',
                  opacity: sideTableOpen ? 1 : 0,
                }}
                transition={{ duration: DURATION.fast }}
              />
            </RoomObject>
          </div>

          {/* Digital clock on the side table, click toggles 12 or 24 h. No hover lift. */}
          <SideTableClock
            label={t.room.sideTableClockLabel}
            x={clockObj.x}
            y={clockObj.y}
            w={clockObj.w}
            h={clockObj.h}
            frame={lightingSrc(clockObj.frames[0], light)}
            faceRect={CLOCK_FACE_RECT}
            faceSkewDeg={CLOCK_FACE_SKEW_DEG}
            is24h={clock24h}
            lampOn={lampOn}
            onToggle={toggleClockFormat}
          />

          {/* The kitchen timer, right of the clock, while the cookbook has a timer. */}
          <RoomTimer
            lampOn={lampOn}
            labels={{
              label: t.room.timerLabel,
              pausedLabel: t.room.timerPausedLabel,
              doneLabel: t.room.timerDoneLabel,
              tip: t.room.timerTip,
              pausedTip: t.room.timerPausedTip,
              doneTip: t.room.timerDoneTip,
            }}
          />

          {/* The book in the side table's cubby is the guestbook. The open drawer covers it. */}
          {!sideTableOpen && (
            <AnimatedSprite
              label={t.room.guestbookBookLabel}
              x={BEDSIDE_BOOK.x}
              y={BEDSIDE_BOOK.y}
              w={BEDSIDE_BOOK.w}
              h={BEDSIDE_BOOK.h}
              frames={BEDSIDE_BOOK.frames}
              frameDuration={SPRITE_FRAME_MS.bedsideBook}
              mode="play-once-hold"
              dimmed={!lampOn}
              onClick={() => openDeskApp('guestbook')}
            />
          )}

          {/* The cat asleep on the bed: a different spot each visit, wakes when patted */}
          {catSpot && (
            <RoomCat
              label={t.room.catLabel}
              bowlLabel={t.room.catBowlLabel}
              spot={catSpot}
              alarm={alarm}
              onWake={wakeCat}
              onFeed={fillBowl}
              onEat={catEats}
              onOutChange={setCatOut}
            />
          )}

          {/* Gurtle on the rug: a click turns him into Jurtle, and back. Now and then he flies to the pie. */}
          <RoomGurtle
            labels={t.room.turtleLabel}
            onSwap={swapTurtle}
            paused={view !== 'room' || tourStep !== null || catOut}
            onCue={flightCue}
          />

          <AnimatedSprite
            label={t.room.posterLabel}
            x={posterObj.x}
            y={posterObj.y}
            w={posterObj.w}
            h={posterObj.h}
            frames={posterObj.frames}
            frameDuration={SPRITE_FRAME_MS.poster}
            mode="loop"
            loopFrom={POSTER_LOOP_FROM}
            altFrame={POSTER_ALT_FRAME}
            altActive={posterAlt}
            onClick={() => {
              setPosterAlt((v) => !v)
              sfx.play('poster')
              discover('poster', t.room.discoveryLabels.poster)
              showToast(t.room.posterClickHint, 2000)
            }}
          />

          {/* Wall calendar left of the Saitama poster: this month, today circled. */}
          <RoomCalendar label={t.room.calendar.label.replace(': {date}', '')} labelFor={calendarLabelFor} onClick={readCalendar} />

          <AnimatedSprite
            label={t.room.saitamaLabel}
            x={saitamaObj.x}
            y={saitamaObj.y}
            w={saitamaObj.w}
            h={saitamaObj.h}
            frames={saitamaObj.frames}
            frameDuration={SPRITE_FRAME_MS.saitama}
            mode="loop"
            loopFrom={SAITAMA_LOOP_FROM}
            onClick={() => { sfx.play('poster'); discover('saitama', t.room.discoveryLabels.saitama) }}
          />

          {bonsai && (
            <AnimatedSprite
              label={t.room.bonsaiStageLabels[bonsai - 1] ?? t.room.bonsaiLabel}
              x={bonsaiObj.x}
              y={bonsaiObj.y}
              w={bonsaiObj.w}
              h={bonsaiObj.h}
              frames={bonsaiFrames(bonsai)}
              frameDuration={SPRITE_FRAME_MS.bonsai}
              mode="loop"
              loopFrom={BONSAI_LOOP_FROM}
              tooltipAlign="right"
              onClick={() => { discover('bonsai', t.room.discoveryLabels.bonsai) }}
            />
          )}

          {/* Hot pie on the sill: opens the cookbook. After the bonsai, whose box it overlaps. */}
          <AnimatedSprite
            label={t.room.pieLabel}
            x={pieObj.x}
            y={pieObj.y}
            w={pieObj.w}
            h={pieObj.h}
            frames={pieObj.frames}
            frameDuration={SPRITE_FRAME_MS.pie}
            mode="play-once-hold"
            tooltipAlign="right"
            onClick={openRecipes}
          />

          {/* Its steam, off the lid. Reduced motion keeps two still wisps. */}
          <div aria-hidden className="absolute pointer-events-none" style={{ left: pieObj.x, top: pieObj.y - 24, width: pieObj.w, height: 34 }}>
            {[
              { left: 13, sway: '4px', dur: '3.4s', delay: '0s' },
              { left: 32, sway: '-4px', dur: '4s', delay: '-1.4s' },
              { left: 23, sway: '5px', dur: '3.7s', delay: '-2.6s' },
            ].slice(0, reduce ? 2 : 3).map((wisp) => (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                key={wisp.left}
                src={lightingSrc('/room/pie-steam.png', light)}
                alt=""
                draggable={false}
                className={reduce ? 'absolute' : 'steam-wisp absolute'}
                style={
                  {
                    left: wisp.left,
                    top: 0,
                    imageRendering: 'pixelated',
                    opacity: reduce ? 0.6 : undefined,
                    animationDelay: wisp.delay,
                    '--sway': wisp.sway,
                    '--dur': wisp.dur,
                  } as React.CSSProperties
                }
              />
            ))}
          </div>

          <AnimatedSprite
            label={t.room.catanLabel}
            x={catanObj.x}
            y={catanObj.y}
            w={catanObj.w}
            h={catanObj.h}
            frames={catanObj.frames}
            frameDuration={SPRITE_FRAME_MS.catan}
            mode="play-once-hold"
            onClick={openCatan}
          />

          {/* Shelf books: one sprite, a hotspot per spine, each opens the reader */}
          <ShelfBooks
            x={booksObj.x}
            y={booksObj.y}
            w={booksObj.w}
            h={booksObj.h}
            frames={booksObj.frames}
            frameDuration={SPRITE_FRAME_MS.books}
            books={SHELF_BOOKS}
            labels={t.room.bookLabels}
            onOpen={openBook}
          />

          {/* Shelf VHS and games, in paint order: the VHS plays the film, each game opens its desk app */}
          {SHELF_ITEMS.map((item) => (
            <AnimatedSprite
              key={item.id}
              label={item.id === 'vhs' ? t.room.vhsLabel : (t.room.shelfGameLabels[item.id] ?? item.id)}
              x={item.x}
              y={item.y}
              w={item.w}
              h={item.h}
              frames={item.frames}
              hitPath={item.hit}
              frameDuration={item.id === 'vhs' ? SPRITE_FRAME_MS.vhs : SPRITE_FRAME_MS.shelfGame}
              mode="play-once-hold"
              onClick={item.id === 'vhs' ? playTape : () => openDeskApp(item.id)}
            />
          ))}

          {/* Lamp toggle hotspot */}
          <div
            style={{ position: 'absolute', left: 60, top: 300, width: 110, height: 220 }}
            onPointerEnter={(e) => { if (e.pointerType === 'mouse') setLampHovered(true) }}
            onPointerLeave={(e) => { if (e.pointerType === 'mouse') setLampHovered(false) }}
            onFocus={() => setLampHovered(true)}
            onBlur={() => setLampHovered(false)}
          >
            <RoomObject
              label={t.room.lampLabel}
              showTooltip={lampHovered}
              onActivate={() => setLampHovered(true)}
              onDeactivate={() => setLampHovered(false)}
              onClick={toggleLamp}
              tabIndex={0}
            >
              {/* Invisible hit target that forces the button to fill the area */}
              <div style={{ width: 110, height: 220 }} />
            </RoomObject>
          </div>

          {/* Coffee steam: three staggered wisps rising from the cup rim.
              Rendered before the mug so steam appears from behind it. */}
          {!reduce && (
            <div
              aria-hidden
              className="absolute pointer-events-none"
              style={{ left: 175, top: 415, width: 48, height: 96 }}
            >
              {[
                { left: 6, sway: '6px', dur: '2.8s', delay: '0s' },
                { left: 0, sway: '-5px', dur: '3.6s', delay: '-1.2s' },
                { left: 13, sway: '4px', dur: '3.1s', delay: '-2.4s' },
              ].map((wisp, i) => (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={i}
                  src={lightingSrc('/room/coffee-steam.png', light)}
                  alt=""
                  draggable={false}
                  className="steam-wisp absolute"
                  style={
                    {
                      left: wisp.left,
                      bottom: 0,
                      imageRendering: 'pixelated',
                      animationDelay: wisp.delay,
                      '--sway': wisp.sway,
                      '--dur': wisp.dur,
                    } as React.CSSProperties
                  }
                />
              ))}
            </div>
          )}

          {/* Coffee mug: hover plays the highlight frames */}
          <AnimatedSprite
            label={t.room.coffeeLabel}
            x={coffeeObj.x}
            y={coffeeObj.y}
            w={coffeeObj.w}
            h={coffeeObj.h}
            frames={coffeeObj.frames}
            frameDuration={SPRITE_FRAME_MS.coffee}
            mode="play-once-hold"
            onClick={() => { discover('coffee', t.room.discoveryLabels.coffee) }}
          />
          {/* iPod on the desk, click skips to a fresh track (starts music if stopped) */}
          <RoomIpod label={t.room.ipodLabel} obj={ipodObj} onActivate={() => discover('ipod', t.room.discoveryLabels.ipod)} />

          {/* First-visit hint pulses: inside the stage so the outlines track the
              stage scale, zoom and letterboxing with the objects they mark. */}
          {tourStep !== null && view === 'room' && catSpot && (
            <TourSpotlight rect={tourTarget(TOUR_STEP_IDS[tourStep], catSpot)} />
          )}

          {hintPulses && view === 'room' && tourStep === null && (
            <div aria-hidden className="absolute inset-0 z-10 pointer-events-none">
              {ROOM_OBJECTS.filter(o => o.id !== 'clock').map((obj, i) => (
                <div
                  key={obj.id}
                  className="absolute animate-[hint-pulse_2s_ease-in-out_infinite]"
                  style={{
                    left: obj.x,
                    top: obj.y,
                    width: obj.w,
                    height: obj.h,
                    outline: '2px solid rgba(200,184,154,0.5)',
                    outlineOffset: '4px',
                    borderRadius: '2px',
                    animationDelay: `${i * 0.3}s`,
                  }}
                />
              ))}
            </div>
          )}

        </RoomStage>

        </LightingProvider>
      </nav>

      {tourStep !== null && view === 'room' && (
        <TourCard
          labels={t.room.tour}
          steps={TOUR_STEP_IDS}
          index={tourStep}
          onNext={() => setTourStep((i) => Math.min(TOUR_STEP_IDS.length - 1, (i ?? 0) + 1))}
          onBack={() => setTourStep((i) => Math.max(0, (i ?? 0) - 1))}
          onClose={closeTour}
          onEnter={() => { closeTour(); openDeskApp('guestbook') }}
        />
      )}

      {/* Glow bloom */}
      <AnimatePresence>
        {view === 'zooming' && !reduce && (
          <motion.div
            className="fixed inset-0 z-40 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            style={{
              background: `radial-gradient(ellipse 300px 200px at ${glowX}% ${glowY}%, rgba(100,120,180,0.35) 0%, rgba(60,80,140,0.15) 40%, transparent 70%)`,
            }}
          />
        )}
      </AnimatePresence>

      {/* White overlay */}
      <AnimatePresence>
        {view === 'zooming' && !reduce && (
          <motion.div
            className="fixed inset-0 z-50 pointer-events-none"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, delay: 0.35, ease: 'easeOut' }}
            style={{ background: '#faf8f5' }}
          />
        )}
      </AnimatePresence>

      {/* Toasts: an object's own line, and below it the discovery it counted.
          One column, so a first click's two messages never sit on each other. */}
      <div className="fixed top-4 inset-x-4 z-50 pointer-events-none flex flex-col items-center gap-2">
        <AnimatePresence>
          {toast && (
            <motion.div
              key="toast"
              className="px-3 py-1.5 border-2 text-center"
              style={{
                backgroundColor: '#3d2e1e',
                borderColor: '#5a4430',
                borderRadius: '3px',
                fontFamily: 'var(--font-pixel), "Courier New", monospace',
                fontSize: '12px',
                color: '#e8d5b0',
              }}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {toast}
            </motion.div>
          )}
          {discoveryToast && (
            <motion.div
              key="discovery"
              className="px-3 py-1.5 border-2 text-center"
              style={{
                backgroundColor: '#3d2e1e',
                borderColor: '#5a4430',
                borderRadius: '3px',
                fontFamily: 'var(--font-pixel), "Courier New", monospace',
                fontSize: '12px',
                color: '#e8d5b0',
              }}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {'\u2726'} {discoveryToast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Lamp glow */}
      {!reduce && view === 'room' && (
        <div
          className="fixed pointer-events-none z-0"
          style={{
            left: '8.5%',
            top: '12%',
            width: '15%',
            height: '15%',
            background: 'radial-gradient(ellipse, rgba(200,160,100,0.12) 0%, transparent 70%)',
            animation: 'lamp-glow 6s ease-in-out infinite',
          }}
        />
      )}
      {/* Discoveries badge */}
      {view === 'room' && (
        <DiscoveriesBadge
          title={t.room.discoveryTitle}
          discoveryLabels={t.room.discoveryLabels}
          mobile={mobile}
        />
      )}


      {/* E-reader, opened from a book on the shelf */}
      <AnimatePresence>
        {readerBook && (
          <RoomReader
            key={readerBook}
            book={SHELF_BOOKS.find((b) => b.id === readerBook)!}
            labels={t.room.reader}
            onClose={() => setReaderBook(null)}
          />
        )}
      </AnimatePresence>

      {/* Screen-reader announcements */}
      <div aria-live="polite" className="sr-only">
        {discoveryToast ? `Discovered: ${discoveryToast}` : ''}
      </div>


    </div>
    </RoomAudioProvider>
  )
}
