'use client'

import { useEffect, useReducer, useRef, useState } from 'react'
import { BOOK } from './theme'
import { useT } from '@/lib/i18n/client'
import { cookbook, withNote } from '@/lib/recipes/store'
import { createNoteDraft } from '@/lib/recipes/note-draft'
import { useCookbook, useMounted, useSaveFailed } from '@/lib/recipes/use-cookbook'

const SAVE_AFTER = 400

/**
 * The visitor's private note for one dish. Render it with `key={slug}` so each dish gets its own editor.
 * `draft` holds the text typed here: while some of it is unsaved it is the truth, so a change from another
 * tab never replaces it. Otherwise the saved note shows. Nothing is written until the
 * visitor has typed, and the draft is always saved to the dish it was typed for.
 */
export function RecipeNote({ slug }: { slug: string }) {
  const t = useT().recipes.note
  const mounted = useMounted()
  const saved = useCookbook().notes[slug] ?? ''
  const blocked = useSaveFailed()
  const [, redraw] = useReducer((n: number) => n + 1, 0)
  const [draft] = useState(() => createNoteDraft((text) => cookbook.update((s) => withNote(s, slug, text))))
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    const flush = () => {
      window.clearTimeout(timer.current)
      draft.flush()
    }
    const hidden = () => { if (document.visibilityState === 'hidden') flush() }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', hidden)
      flush() // client-side navigation to another recipe
    }
  }, [draft])

  const text = draft.shown(saved)

  const change = (value: string) => {
    draft.type(value)
    redraw()
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      draft.flush()
      redraw()
    }, SAVE_AFTER)
  }

  const blur = () => {
    window.clearTimeout(timer.current)
    draft.blur()
    redraw()
  }

  return (
    <>
      <section aria-labelledby="note-heading" className="no-print mx-5 mb-7 sm:mx-9" style={{ minHeight: 150 }}>
        {mounted && (
          <>
            <h2 id="note-heading" className="font-bold text-[20px] leading-tight">{t.title}</h2>
            <label htmlFor="recipe-note" className="sr-only">{t.label}</label>
            <textarea
              id="recipe-note"
              value={text}
              onChange={(e) => change(e.target.value)}
              onBlur={blur}
              maxLength={1000}
              rows={4}
              placeholder={t.placeholder}
              className="mt-3 block w-full resize-y border-2 bg-[color:var(--cb-field)] p-3 text-[16px] leading-relaxed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]"
              style={{ borderColor: BOOK.rule, color: BOOK.ink }}
            />
            <p role={blocked ? 'alert' : undefined} className="mt-1 text-[14px]" style={{ color: BOOK.soft }}>{blocked ? t.blocked : t.saved}</p>
          </>
        )}
      </section>
      {/* On paper the note is part of the recipe, as plain text; an empty one prints nothing. */}
      {mounted && text.trim() !== '' && (
        <section className="print-only px-5 pb-7 sm:px-9">
          <h2 className="font-bold text-[20px] leading-tight">{t.title}</h2>
          <p className="mt-2 whitespace-pre-wrap break-words text-[16px] leading-relaxed">{text}</p>
        </section>
      )}
    </>
  )
}
