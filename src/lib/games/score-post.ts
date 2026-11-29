import { getBest, readJson, writeJson } from './storage'
import { hiscoreGame, isPlausibleScore, type HiscoreGameId } from './highscores'

/**
 * What happens to a new personal best. The first one asks for a name
 * (ScorePoster.tsx); once a name has been confirmed there, later ones post
 * under it without asking, until the visitor turns that off. Nothing is ever
 * sent before that confirmation. Games report runs through useScoreRun.
 */

export type AutoPost = 'ask' | 'on' | 'off'

/** Games storage: the board name (shared with the manual post forms) and the auto-posting choice. */
export const NAME_KEY = 'hiscore-name'
export const AUTO_KEY = 'hiscore-auto'
const NAME_MAX = 16

/** Blackjack records the bankroll after every hand, so a "best" no bigger than the stake is not one. */
const FLOORS: Partial<Record<HiscoreGameId, number>> = { blackjack: 1000 }

export interface ScoreOffer {
  game: HiscoreGameId
  score: number
  /** Set for the daily challenge: the board's date. */
  date?: string
}

export interface PostNotice {
  id: number
  ok: boolean
  name: string
  rank: number | null
}

export interface PosterState {
  /** The score waiting for a name, if any. */
  prompt: ScoreOffer | null
  notice: PostNotice | null
  auto: AutoPost
  name: string
}

export function countsAsNewBest(game: HiscoreGameId, score: number, previous: number): boolean {
  if (!isPlausibleScore(game, score) || score <= (FLOORS[game] ?? 0)) return false
  if (previous <= 0) return true
  return hiscoreGame(game)!.lowerIsBetter ? score < previous : score > previous
}

export interface PosterDeps {
  read(key: string): unknown
  write(key: string, value: unknown): void
  best(key: string): number
  fetch: typeof fetch
}

export function createScorePoster(deps: PosterDeps) {
  const listeners = new Set<() => void>()
  /** Scores waiting for a name, one per board; the prompt shows the first. */
  const pending = new Map<string, ScoreOffer>()
  /** Each game's best as its current run began. */
  const baselines = new Map<HiscoreGameId, number>()
  let notice: PostNotice | null = null
  let noticeId = 0
  let cached: PosterState | null = null

  const savedName = (): string => {
    const v = deps.read(NAME_KEY)
    return typeof v === 'string' ? v.trim().slice(0, NAME_MAX) : ''
  }
  const savedAuto = (): AutoPost => {
    const v = deps.read(AUTO_KEY)
    return v === 'on' || v === 'off' ? v : 'ask'
  }
  const emit = () => {
    cached = null
    for (const listener of listeners) listener()
  }

  async function send({ game, score, date }: ScoreOffer, name: string, website: string) {
    try {
      const r = await deps.fetch(date ? '/api/highscores/daily' : '/api/highscores', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(date ? { game, date, name, score, website } : { game, name, score, website }),
      })
      const d = await r.json()
      if (!r.ok || !d.success) return { ok: false, rank: null, error: typeof d.error === 'string' ? d.error as string : null }
      return { ok: true, rank: typeof d.rank === 'number' ? d.rank as number : null, error: null }
    } catch {
      return { ok: false, rank: null, error: null }
    }
  }

  const tell = (ok: boolean, name: string, rank: number | null) => {
    notice = { id: ++noticeId, ok, name, rank }
    emit()
  }

  async function postAndTell(offer: ScoreOffer, name: string) {
    const res = await send(offer, name, '')
    tell(res.ok, name, res.rank)
  }

  async function offer(next: ScoreOffer): Promise<void> {
    const auto = savedAuto()
    if (auto === 'off' || !isPlausibleScore(next.game, next.score)) return
    const name = savedName()
    if (auto === 'on' && name) return postAndTell(next, name)
    pending.set(`${next.game}|${next.date ?? ''}`, next)
    emit()
  }

  return {
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    /** The same object until something changes (useSyncExternalStore needs that). */
    snapshot(): PosterState {
      cached ??= { prompt: pending.values().next().value ?? null, notice, auto: savedAuto(), name: savedName() }
      return cached
    },
    markStart(game: HiscoreGameId) {
      baselines.set(game, deps.best(hiscoreGame(game)!.key))
    },
    /** Offers the game's best if it beat the one the run started with. Safe to call repeatedly. */
    checkRun(game: HiscoreGameId) {
      const before = baselines.get(game)
      if (before === undefined) return
      const best = deps.best(hiscoreGame(game)!.key)
      baselines.set(game, best)
      if (countsAsNewBest(game, best, before)) void offer({ game, score: best })
    },
    offer,
    /** The name typed into the prompt. Only success turns auto-posting on. */
    async submit(name: string, website: string): Promise<{ ok: boolean; error: string | null }> {
      const clean = name.trim().slice(0, NAME_MAX)
      const first = pending.entries().next().value
      if (!clean || !first) return { ok: false, error: null }
      const [key, waiting] = first
      const res = await send(waiting, clean, website)
      if (!res.ok) return { ok: false, error: res.error }
      deps.write(NAME_KEY, clean)
      deps.write(AUTO_KEY, 'on')
      pending.delete(key)
      const rest = [...pending.values()]
      pending.clear()
      tell(true, clean, res.rank)
      for (const other of rest) await postAndTell(other, clean)
      return { ok: true, error: null }
    },
    notNow() {
      pending.clear()
      emit()
    },
    setAuto(auto: 'ask' | 'off') {
      deps.write(AUTO_KEY, auto)
      pending.clear()
      emit()
    },
    saveName(name: string) {
      deps.write(NAME_KEY, name.trim().slice(0, NAME_MAX))
      emit()
    },
    clearNotice(id: number) {
      if (notice?.id !== id) return
      notice = null
      emit()
    },
  }
}

export const scorePoster = createScorePoster({
  read: readJson,
  write: writeJson,
  best: getBest,
  // Wrapped: window.fetch throws when called as another object's method.
  fetch: (input, init) => fetch(input, init),
})
