'use client'

import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { scorePoster, type PosterState } from '@/lib/games/score-post'
import type { HiscoreGameId } from '@/lib/games/highscores'

const SERVER: PosterState = { prompt: null, notice: null, auto: 'ask', name: '' }

/** The score poster's state: the waiting prompt, the last notice, the auto-posting choice and name. */
export function useScorePoster(): PosterState {
  return useSyncExternalStore(scorePoster.subscribe, scorePoster.snapshot, () => SERVER)
}

/**
 * For a game with a public board. Call the returned `endRun` once the run is over
 * and its best is saved; a new best then prompts or posts (score-post.ts).
 * Leaving the app checks too, so a best from an unfinished run is not missed.
 */
export function useScoreRun(game: HiscoreGameId): () => void {
  const endRun = useCallback(() => scorePoster.checkRun(game), [game])
  useEffect(() => {
    scorePoster.markStart(game)
    // Deferred, so a game that saves its best as it unmounts (Breakout) has done so.
    return () => queueMicrotask(() => scorePoster.checkRun(game))
  }, [game])
  return endRun
}
