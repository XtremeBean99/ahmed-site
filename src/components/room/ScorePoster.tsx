'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'
import { useT } from '@/lib/i18n/client'
import { useStageScale } from '@/lib/room/useStageScale'
import { scorePoster, type PostNotice, type ScoreOffer } from '@/lib/games/score-post'
import { ARCADE, ArcadeButton, ArcadePanel, PIXEL_FONT } from './DeskArcade'
import { useDeskScreen } from './ScreenStrip'
import { useScorePoster } from './useScoreRun'

/** The card waits this long, so a key still held from the game does not type into it. */
const ARM_MS = 700
const NOTICE_MS = 4000

const onFullscreenChange = (changed: () => void) => {
  document.addEventListener('fullscreenchange', changed)
  return () => document.removeEventListener('fullscreenchange', changed)
}

/** The full-screen element, when it is one that can hold the prompt (a game's frame, not a video). */
function useFullscreenHost(): HTMLElement | null {
  return useSyncExternalStore(
    onFullscreenChange,
    () => (document.fullscreenElement instanceof HTMLDivElement ? document.fullscreenElement : null),
    () => null,
  )
}

/**
 * Asks for a username when a game sets a first new best, and reports later
 * automatic posts (score-post.ts decides which). Sits over the desk screen, or
 * inside the full-screen element while a game is full screen.
 */
export function ScorePoster() {
  const { prompt, notice, name } = useScorePoster()
  const host = useFullscreenHost()
  // Kept here so what has been typed survives going in or out of full screen.
  const [draft, setDraft] = useState<string | null>(null)
  // Dropped with the prompt, so the next one starts from the saved name (which Scores may have changed).
  if (!prompt && draft !== null) setDraft(null)
  const scale = host ? Math.max(1, Math.min(window.innerWidth / 536, window.innerHeight / 308)) : 1

  const ui = (
    <>
      {prompt && <Prompt offer={prompt} name={draft ?? name} onName={setDraft} scale={scale} />}
      {/* Always present, so screen readers hear a notice arrive. */}
      <div aria-live="polite" className="absolute left-0 right-0 bottom-2 z-40 flex justify-center pointer-events-none">
        {notice && <Notice key={notice.id} notice={notice} scale={scale} />}
      </div>
    </>
  )
  return host ? createPortal(ui, host) : ui
}

function Prompt({ offer, name, onName, scale }: { offer: ScoreOffer; name: string; onName: (v: string) => void; scale: number }) {
  const t = useT().desk
  const labels = t.scorePrompt
  const { portrait } = useDeskScreen()
  const { mobile } = useStageScale()
  const touch = portrait || mobile
  const [armed, setArmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [website, setWebsite] = useState('') // honeypot
  const cardRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const id = setTimeout(() => setArmed(true), ARM_MS)
    return () => clearTimeout(id)
  }, [])

  // On touch, focusing the field would pop the keyboard unasked.
  useEffect(() => {
    if (armed) (touch ? cardRef.current : inputRef.current)?.focus()
  }, [armed, touch])

  // Games and the desk's Escape ladder listen on window: while this is up they get no keys. Capture
  // runs first, and typing, Enter to submit and Tab still work because default actions are untouched.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopPropagation()
      if (e.key === 'Escape') {
        e.preventDefault()
        if (armed && !busy) scorePoster.notNow()
        return
      }
      // A key aimed outside the card must not press a game button that still has focus.
      const inside = cardRef.current?.contains(e.target as Node)
      if (!inside && e.key !== 'Tab' && !e.ctrlKey && !e.metaKey && !e.altKey) e.preventDefault()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [armed, busy])

  const post = async (e: React.FormEvent) => {
    e.preventDefault()
    if (busy || !name.trim()) return
    setBusy(true)
    setError('')
    const res = await scorePoster.submit(name, website)
    if (!res.ok) setError(res.error || labels.error)
    setBusy(false)
  }

  const what = offer.date ? labels.daily : t.highscoresApp.games[offer.game]
  const score = t.highscoresApp.units[offer.game].replace('{n}', () => offer.score.toLocaleString())
  const size = portrait ? 'xl' : 'sm'

  return (
    <div className={`absolute inset-0 z-40 flex justify-center ${portrait ? 'items-start pt-10' : 'items-center'}`}
      style={{ backgroundColor: armed ? 'rgba(12,8,6,0.55)' : undefined }}>
      {armed && (
        <div ref={cardRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="score-prompt-title"
          className="outline-none" style={{ transform: scale === 1 ? undefined : `scale(${scale})`, alignSelf: portrait ? 'flex-start' : 'center' }}>
          <ArcadePanel className="flex flex-col items-center text-center" style={{ width: portrait ? 296 : 320, padding: portrait ? 14 : 12, gap: portrait ? 8 : 6 }}>
            <h2 id="score-prompt-title" style={{ margin: 0, fontSize: portrait ? 15 : 13, color: ARCADE.amber }}>{labels.title}</h2>
            <p style={{ margin: 0, fontSize: portrait ? 13 : 11 }}>{what}: <b>{score}</b></p>
            <p style={{ margin: 0, fontSize: portrait ? 12 : 9, opacity: 0.85 }}>{labels.ask}</p>
            <form onSubmit={post} className="flex items-center gap-1.5 w-full">
              <input ref={inputRef} aria-label={labels.namePh} placeholder={labels.namePh} maxLength={16} value={name}
                onChange={(e) => onName(e.target.value)} className="flex-1 min-w-0"
                style={{ ...PIXEL_FONT, fontSize: touch ? 16 : 10, height: portrait ? 38 : touch ? 30 : 22, padding: '2px 4px', color: ARCADE.ink, backgroundColor: '#fffef5', border: `1px solid ${ARCADE.stripBorder}`, textShadow: 'none' }} />
              <input tabIndex={-1} autoComplete="off" aria-hidden value={website} onChange={(e) => setWebsite(e.target.value)}
                style={{ position: 'absolute', left: '-9999px', width: 1, height: 1 }} />
              <ArcadeButton type="submit" size={size} disabled={busy || !name.trim()}>
                {busy ? labels.posting : labels.post}
              </ArcadeButton>
            </form>
            {error && <p role="alert" style={{ margin: 0, fontSize: portrait ? 12 : 9, color: ARCADE.amber }}>{error}</p>}
            <div className="flex gap-2">
              <ArcadeButton tone="dark" size={size} disabled={busy} onClick={() => scorePoster.notNow()}>{labels.notNow}</ArcadeButton>
              <ArcadeButton tone="dark" size={size} disabled={busy} onClick={() => scorePoster.setAuto('off')}>{labels.never}</ArcadeButton>
            </div>
          </ArcadePanel>
        </div>
      )}
    </div>
  )
}

function Notice({ notice, scale }: { notice: PostNotice; scale: number }) {
  const labels = useT().desk.scorePrompt
  const { portrait } = useDeskScreen()

  useEffect(() => {
    const id = setTimeout(() => scorePoster.clearNotice(notice.id), NOTICE_MS)
    return () => clearTimeout(id)
  }, [notice.id])

  // Replacer functions: a name containing "$&" must come through as typed.
  const text = !notice.ok
    ? labels.failed
    : (notice.rank === null ? labels.postedNoRank : labels.posted)
      .replace('{name}', () => notice.name)
      .replace('{n}', () => String(notice.rank))

  return (
    <span style={{ transform: scale === 1 ? undefined : `scale(${scale})`, transformOrigin: 'bottom center' }}>
      <ArcadePanel className="px-3 py-1.5 text-center" style={{ fontSize: portrait ? 12 : 10 }}>{text}</ArcadePanel>
    </span>
  )
}
