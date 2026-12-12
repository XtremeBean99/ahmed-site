'use client'

/**
 * The comments under a recipe. The list arrives from the server; posting goes
 * through /api/recipe-comments. Nothing is kept in the browser.
 */
import { useState, type FormEvent } from 'react'
import type { Dictionary } from '@/lib/i18n/dictionaries/en'
import type { RecipeComment } from '@/services/recipe-comments'
import { BOOK, DARK, FOCUS } from './theme'

type Labels = Dictionary['recipes']['comments']

// A fixed locale and time zone, so the server and the browser write the same date.
const day = new Intl.DateTimeFormat('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Sydney' })

// 16px: anything smaller makes iOS zoom in on focus.
const FIELD = `mt-1 block w-full rounded-none border-2 bg-white px-3 py-2 text-[16px] ${FOCUS} focus-visible:outline-[#a2382b]`

export function Comments({ recipe, initial, labels }: { recipe: string; initial: RecipeComment[] | null; labels: Labels }) {
  const [comments, setComments] = useState(initial ?? [])
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')

  async function post(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    setPosting(true)
    setError('')
    try {
      const res = await fetch('/api/recipe-comments', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ recipe, name: data.get('name'), message: data.get('message'), website: data.get('website') }),
      })
      const reply = (await res.json()) as { comment?: RecipeComment; error?: string }
      if (!res.ok) return setError(reply.error ?? labels.error)
      const { comment } = reply
      if (comment) setComments((all) => [comment, ...all])
      // The name stays for a second comment; only the message is cleared.
      const message = form.elements.namedItem('message') as HTMLTextAreaElement
      message.value = ''
    } catch {
      setError(labels.error)
    } finally {
      setPosting(false)
    }
  }

  return (
    <div className="max-w-[640px]">
      <p className="mt-1 text-[16px]" style={{ color: BOOK.soft }}>{labels.intro}</p>
      {/* method="post" keeps the text out of the address if it is sent before the script is ready. */}
      <form method="post" onSubmit={post} className="mt-5">
        <label className="block text-[15px] font-bold">
          {labels.name}
          <input name="name" required maxLength={32} autoComplete="nickname" className={`${FIELD} max-w-[320px] font-normal`} style={{ borderColor: BOOK.soft }} />
        </label>
        <label className="mt-4 block text-[15px] font-bold">
          {labels.message}
          <textarea name="message" required maxLength={500} rows={3} className={`${FIELD} font-normal`} style={{ borderColor: BOOK.soft }} />
        </label>
        {/* Honeypot: people never see it, form-filling bots do. */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px" />
        <button type="submit" disabled={posting} className={`mt-4 min-h-[40px] cursor-pointer border-2 px-4 text-[15px] font-bold hover:brightness-125 disabled:opacity-60 ${FOCUS} focus-visible:outline-[#a2382b]`} style={DARK}>
          {posting ? labels.posting : labels.post}
        </button>
        <p role="status" className="mt-2 text-[15px]" style={{ color: BOOK.rust }}>{error}</p>
      </form>

      {comments.length === 0 ? (
        <p className="mt-4 text-[16px] italic" style={{ color: BOOK.soft }}>{initial ? labels.empty : labels.offline}</p>
      ) : (
        <ul className="mt-4" aria-live="polite">
          {comments.map((c) => (
            <li key={c.id} className="py-3" style={{ borderBottom: `1px dotted ${BOOK.rule}` }}>
              <p className="text-[14px]" style={{ color: BOOK.soft }}>
                <span className="font-bold" style={{ color: BOOK.ink }}>{c.name}</span>
                {' · '}
                <time dateTime={new Date(c.at).toISOString()}>{day.format(c.at)}</time>
              </p>
              <p className="mt-1 break-words text-[16px] leading-relaxed">{c.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
