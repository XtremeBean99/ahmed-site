import { isDone, type Timer } from './timers'

export interface ShoppingEntry { slug: string; scale: number; version?: string }
export interface CookbookSave {
  favourites: string[]
  notes: Record<string, string>
  shopping: ShoppingEntry[]
  ticked: string[]
  timers: Timer[]
}

export const SAVE_KEY = 'room-recipes-v1'
export const EMPTY: CookbookSave = { favourites: [], notes: {}, shopping: [], ticked: [], timers: [] }

const SLUG = /^[a-z]+(-[a-z]+)*$/
const STALE_TIMER = 12 * 3_600_000
const LIMITS = { favourites: 100, notes: 100, shopping: 50, ticked: 300, timers: 20, note: 1000, tick: 200, label: 80, id: 64 }

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isSlug = (v: unknown): v is string => typeof v === 'string' && v.length <= 100 && SLUG.test(v)
const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

function parseTimer(v: unknown, now: number): Timer | null {
  if (!isObject(v)) return null
  const { id, slug, label, endsAt, left, extra } = v
  if (typeof id !== 'string' || !id || id.length > LIMITS.id || !isSlug(slug) || typeof label !== 'string' || !isTime(endsAt)) return null
  const timer: Timer = { id, slug, label: label.slice(0, LIMITS.label), endsAt }
  if (left !== undefined) {
    if (!isTime(left) || left < 0) return null
    timer.left = left
  }
  if (extra !== undefined && isTime(extra) && extra > 0) timer.extra = extra
  if (timer.left === undefined && now - endsAt > STALE_TIMER) return null
  return timer
}

function parseShopping(v: unknown): ShoppingEntry | null {
  if (!isObject(v) || !isSlug(v.slug) || !isTime(v.scale) || v.scale < 0.25 || v.scale > 4) return null
  const entry: ShoppingEntry = { slug: v.slug, scale: v.scale }
  if (typeof v.version === 'string' && v.version.length <= 40 && /^[a-z0-9-]+$/.test(v.version)) entry.version = v.version
  return entry
}

/** The newest timers up to the cap, in their order. Over it, finished ones are the first to go. */
function capTimers(timers: Timer[], now: number): Timer[] {
  if (timers.length <= LIMITS.timers) return timers
  const kept = new Set([...timers.filter((t) => isDone(t, now)), ...timers.filter((t) => !isDone(t, now))].slice(-LIMITS.timers))
  return timers.filter((t) => kept.has(t))
}

/** Reads a saved string into a valid save: whatever is wrong is dropped, never thrown. */
export function parseSave(raw: string | null, now: number): CookbookSave {
  let data: unknown
  try {
    data = raw ? JSON.parse(raw) : null
  } catch {
    data = null
  }
  if (!isObject(data)) return { favourites: [], notes: {}, shopping: [], ticked: [], timers: [] }

  const favourites = [...new Set(list(data.favourites).filter(isSlug))].slice(0, LIMITS.favourites)

  // Plain own keys only: a slug pattern keeps "__proto__" and "constructor" out.
  const notes: Record<string, string> = {}
  if (isObject(data.notes)) {
    for (const [slug, note] of Object.entries(data.notes)) {
      if (Object.keys(notes).length >= LIMITS.notes) break
      if (isSlug(slug) && typeof note === 'string' && note) notes[slug] = note.slice(0, LIMITS.note)
    }
  }

  return {
    favourites,
    notes,
    shopping: list(data.shopping).map(parseShopping).filter((e): e is ShoppingEntry => e !== null).slice(0, LIMITS.shopping),
    ticked: list(data.ticked).filter((t): t is string => typeof t === 'string' && t.length <= LIMITS.tick).slice(-LIMITS.ticked),
    timers: capTimers(list(data.timers).map((t) => parseTimer(t, now)).filter((t): t is Timer => t !== null), now),
  }
}

/**
 * The shopping list after pressing the dish's button, decided from the save as it is now (another tab may
 * have changed it): the same scale and version again takes the dish off, anything else adds or updates it.
 * Ticks go with the last dish; otherwise the list page, which can read the recipes, drops the ones left over.
 */
export function withShopping(save: CookbookSave, slug: string, scale: number, version?: string): CookbookSave {
  const entry = save.shopping.find((e) => e.slug === slug)
  if (entry && Math.abs(entry.scale - scale) < 1e-9 && entry.version === version) {
    const shopping = save.shopping.filter((e) => e.slug !== slug)
    return { ...save, shopping, ticked: shopping.length ? save.ticked : [] }
  }
  const next: ShoppingEntry = { slug, scale, ...(version ? { version } : {}) }
  return { ...save, shopping: entry ? save.shopping.map((e) => (e.slug === slug ? next : e)) : [...save.shopping, next] }
}

/** Favourites after pressing a dish's button, decided from the save as it is now: in the list it comes out, otherwise it goes in. */
export function withFavourite(save: CookbookSave, slug: string): CookbookSave {
  return { ...save, favourites: save.favourites.includes(slug) ? save.favourites.filter((s) => s !== slug) : [...save.favourites, slug] }
}

/** Sets a dish's note as typed. Empty or only whitespace deletes it; other dishes' notes are kept. */
export function withNote(save: CookbookSave, slug: string, text: string): CookbookSave {
  const notes = { ...save.notes }
  if (text.trim() === '') delete notes[slug]
  else notes[slug] = text
  return { ...save, notes }
}

export interface Backend {
  read(): string | null
  write(raw: string): void
  /** Calls back when another page may have changed the saved data. Returns the way to stop. */
  listen(changed: () => void): () => void
}

export function createCookbook(backend: Backend, now: () => number = Date.now) {
  let current: CookbookSave = EMPTY
  let json = JSON.stringify(EMPTY)
  let lastRaw: string | null = null
  let loaded = false
  let failed = false
  const listeners = new Set<() => void>()
  let stopListening: (() => void) | null = null

  /** Takes in what storage holds now, if it moved since we last looked. True when the save changed. */
  function refresh(): boolean {
    let raw: string | null
    try {
      raw = backend.read()
    } catch {
      return false // blocked storage: carry on from memory
    }
    if (loaded && raw === lastRaw) return false
    const first = !loaded
    loaded = true
    lastRaw = raw
    const next = parseSave(raw, now())
    const nextJson = JSON.stringify(next)
    if (nextJson === json) return false
    current = next
    json = nextJson
    return !first || listeners.size > 0
  }

  const notify = () => listeners.forEach((l) => l())

  function load() {
    if (loaded) return
    if (!refresh()) loaded = true
  }

  return {
    snapshot(): CookbookSave {
      load()
      return current
    },
    /** True while the last write failed (storage blocked or full): what was changed lives only in this page. */
    writeFailed(): boolean {
      return failed
    },
    update(change: (save: CookbookSave) => CookbookSave): void {
      const pulled = refresh()
      loaded = true
      const next = parseSave(JSON.stringify(change(current)), now())
      const nextJson = JSON.stringify(next)
      if (nextJson === json) {
        if (pulled) notify() // nothing to write, but another tab's change came in with the refresh
        return
      }
      current = next
      json = nextJson
      try {
        backend.write(nextJson)
        lastRaw = nextJson
        failed = false
      } catch {
        failed = true
        // The change stays in this tab's memory; the next read that matches lastRaw will not undo it.
      }
      notify()
    },
    subscribe(listener: () => void): () => void {
      listeners.add(listener)
      stopListening ??= backend.listen(() => {
        if (refresh()) notify()
      })
      return () => {
        listeners.delete(listener)
        if (listeners.size === 0) {
          stopListening?.()
          stopListening = null
        }
      }
    },
  }
}

const browser: Backend = {
  read: () => (typeof window === 'undefined' ? null : window.localStorage.getItem(SAVE_KEY)),
  write: (raw) => window.localStorage.setItem(SAVE_KEY, raw),
  listen(changed) {
    if (typeof window === 'undefined') return () => {}
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === SAVE_KEY) changed() // key is null when storage was cleared
    }
    // Back can restore this page as it was left, and its storage event comes late: a timer removed meanwhile would ring.
    const onPageShow = (e: PageTransitionEvent) => {
      if (e.persisted) changed()
    }
    window.addEventListener('storage', onStorage)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      window.removeEventListener('storage', onStorage)
      window.removeEventListener('pageshow', onPageShow)
    }
  },
}

export const cookbook = createCookbook(browser)
