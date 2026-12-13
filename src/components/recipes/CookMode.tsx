'use client'

import { useEffect, useRef, useState } from 'react'
import { DARK } from '@/components/recipes/theme'
import { TimedText } from '@/components/recipes/TimedText'
import { TimerBar } from '@/components/recipes/TimerBar'
import { useT } from '@/lib/i18n/client'
import { useMounted } from '@/lib/recipes/use-cookbook'

export interface CookStep {
  section?: string
  text: string
  label: string
  ingredients: string[]
}

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]'

type WakeLockApi = { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> }

/** Keeps the screen on while the dialog is open. Quietly does nothing where the browser has no wake lock. */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active) return
    const api = (navigator as Navigator & { wakeLock?: WakeLockApi }).wakeLock
    if (!api) return
    let closed = false
    let lock: { release: () => Promise<void> } | null = null

    const request = async () => {
      try {
        const next = await api.request('screen')
        // The dialog may have closed while the browser was deciding.
        if (closed) {
          void next.release().catch(() => {})
          return
        }
        void lock?.release().catch(() => {})
        lock = next
      } catch {
        // Refused (low battery, hidden tab): the screen just dims as usual.
      }
    }
    const again = () => {
      if (document.visibilityState === 'visible') void request()
    }

    void request()
    // A hidden page loses its lock, so ask again on return.
    document.addEventListener('visibilitychange', again)
    return () => {
      closed = true
      document.removeEventListener('visibilitychange', again)
      void lock?.release().catch(() => {})
    }
  }, [active])
}

/** One big step at a time. The step lives in state: closing and reopening keeps it, "Finish" starts over. */
export function CookMode({ slug, title, steps }: { slug: string; title: string; steps: CookStep[] }) {
  const t = useT().recipes
  const mounted = useMounted()
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)
  const cookButton = useRef<HTMLButtonElement>(null)

  // A page with fewer steps (another version) must not leave us past the end.
  const index = Math.min(at, steps.length - 1)
  const step = steps[index]
  const last = index === steps.length - 1

  useEffect(() => {
    const el = dialog.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  // Escape, the Close button and Finish all end here, so the state always agrees with the dialog.
  useEffect(() => {
    const el = dialog.current
    if (!el) return
    const ended = () => {
      setOpen(false)
      // Safari does not focus a clicked button, so the browser has nothing to hand focus back to.
      cookButton.current?.focus()
    }
    el.addEventListener('close', ended)
    el.addEventListener('cancel', ended)
    return () => {
      el.removeEventListener('close', ended)
      el.removeEventListener('cancel', ended)
    }
  }, [mounted])

  // The page behind must not scroll under the dialog.
  useEffect(() => {
    if (!open) return
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [open])

  useWakeLock(open)

  // After a move, read the new step out.
  useEffect(() => {
    if (!open || !moved.current) return
    moved.current = false
    heading.current?.focus()
  }, [index, open])

  const go = (to: number) => {
    moved.current = true
    setAt(to)
  }
  // Close the dialog itself, then end the state and focus the Cook button without waiting for the (queued) close event.
  const close = () => {
    dialog.current?.close()
    setOpen(false)
    cookButton.current?.focus()
  }
  const forward = (repeat = false) => {
    // A held key must run through the steps but never close cook mode.
    if (last) {
      if (repeat) return
      setAt(0)
      close()
    } else go(index + 1)
  }
  const back = () => {
    if (index > 0) go(index - 1)
  }

  // On the document, not the dialog: after a click on plain text focus can be on body.
  useEffect(() => {
    if (!open) return
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      if ((e.target as HTMLElement).closest?.('input, textarea, select, [contenteditable="true"]')) return
      e.preventDefault()
      if (e.key === 'ArrowRight') forward(e.repeat)
      else back()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  if (!mounted || !step) return null

  const nav = 'min-h-[56px] flex-1 border-2 px-4 text-[20px] font-bold hover:brightness-125 disabled:opacity-40 disabled:hover:brightness-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]'

  return (
    <>
      <button
        ref={cookButton}
        type="button"
        onClick={() => setOpen(true)}
        className={`mt-5 inline-flex min-h-[44px] items-center border-2 px-5 text-[17px] font-bold hover:brightness-125 print:hidden ${FOCUS}`}
        style={DARK}
      >
        {t.cook.open}
      </button>
      <dialog
        ref={dialog}
        aria-label={title}
        className="m-0 hidden h-dvh max-h-none w-screen max-w-none flex-col overflow-hidden border-0 p-0 text-[color:var(--cb-ink)] open:flex"
        style={{ backgroundColor: 'var(--cb-paper)', fontFamily: 'Georgia, "Times New Roman", serif' }}
      >
        {open && (
          <>
            <div className="flex shrink-0 items-center gap-3 border-b-2 px-4 py-2" style={{ borderColor: 'var(--cb-rule)' }}>
              <p className="min-w-0 flex-1 truncate text-[15px] font-bold">{title}</p>
              <button type="button" onClick={close} className={`min-h-[44px] min-w-[44px] border-2 px-4 text-[16px] font-bold hover:brightness-125 ${FOCUS}`} style={DARK}>
                {t.cook.close}
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-6 sm:px-10">
              <div className="mx-auto max-w-[780px]">
                <h2 ref={heading} tabIndex={-1} className="text-[15px] font-bold uppercase tracking-wide text-[color:var(--cb-rust)] outline-none">
                  {t.cook.progress.replace('{n}', String(index + 1)).replace('{total}', String(steps.length))}
                  {step.section && <span className="mt-1 block text-[18px] normal-case tracking-normal text-[color:var(--cb-ink)]">{step.section}</span>}
                </h2>
                <p className="mt-5 text-[24px] leading-snug md:text-[30px]">
                  <TimedText text={step.text} slug={slug} label={step.label} />
                </p>

                {step.ingredients.length > 0 && (
                  <details className="mt-8 border-2" style={{ borderColor: 'var(--cb-rule)' }}>
                    <summary className={`flex min-h-[48px] cursor-pointer items-center px-4 text-[17px] font-bold ${FOCUS}`}>{t.cook.ingredients}</summary>
                    <ul data-ingredients tabIndex={0} aria-label={t.cook.ingredients} className={`max-h-[34dvh] space-y-1 overflow-y-auto overscroll-contain px-4 pb-3 text-[17px] ${FOCUS}`}>
                      {step.ingredients.map((item, i) => <li key={i}>{item}</li>)}
                    </ul>
                  </details>
                )}
              </div>
            </div>

            <div className="flex shrink-0 gap-3 border-t-2 px-4 py-3" style={{ borderColor: 'var(--cb-rule)' }}>
              <button type="button" onClick={back} disabled={index === 0} className={`${nav} border-[color:var(--cb-edge)] bg-[color:var(--cb-paper)] text-[color:var(--cb-ink)]`}>
                {t.cook.back}
              </button>
              <button type="button" onClick={() => forward()} className={nav} style={DARK}>
                {last ? t.cook.finish : t.cook.next}
              </button>
            </div>
            <TimerBar inline />
          </>
        )}
      </dialog>
    </>
  )
}
