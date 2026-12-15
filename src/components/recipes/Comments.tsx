'use client'

/**
 * The comments under a recipe. The list arrives from the server; posting goes
 * through /api/recipe-comments. Nothing is kept in the browser.
 */
import { useId, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import type { Dictionary } from '@/lib/i18n/dictionaries/en'
import { commentPhotoSrc } from '@/lib/recipes/ratings'
import type { RecipeComment } from '@/services/recipe-comments'
import { commentDay } from './comment-day'
import { RatingSummary } from './RatingSummary'
import { shrinkPhoto } from './shrink-photo'
import { Star, Stars } from './Stars'
import { BOOK, DARK, FOCUS, LINK } from './theme'

type Labels = Dictionary['recipes']['comments']

// 16px: anything smaller makes iOS zoom in on focus.
const FIELD = `mt-1 block w-full rounded-none border-2 bg-[color:var(--cb-field)] px-3 py-2 text-[16px] ${FOCUS} focus-visible:outline-[color:var(--cb-rust)]`

const BUTTON = `min-h-[40px] cursor-pointer border-2 px-4 text-[15px] font-bold hover:brightness-125 disabled:opacity-60 ${FOCUS} focus-visible:outline-[color:var(--cb-rust)]`

/** Five radio buttons drawn as stars, so arrow keys and screen readers work as they do on any other choice. */
function StarPicker({ rating, onPick, labels }: { rating: number; onPick: (n: number) => void; labels: Labels }) {
  return (
    <fieldset className="mt-4">
      <legend className="text-[15px] font-bold">{labels.rating}</legend>
      <div className="mt-1 flex items-center">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className="relative flex h-[40px] w-[40px] cursor-pointer items-center justify-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[color:var(--cb-rust)]">
            <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => onPick(n)} aria-label={(n === 1 ? labels.star : labels.stars).replace('{n}', String(n))} className="absolute inset-0 cursor-pointer opacity-0" />
            <Star on={n <= rating} size={28} />
          </label>
        ))}
        {rating > 0 && (
          <button type="button" onClick={() => onPick(0)} className={`ml-2 min-h-[40px] px-2 text-[15px] underline ${LINK}`}>{labels.clearRating}</button>
        )}
      </div>
    </fieldset>
  )
}

/** A visitor's photo, opening full size in the browser's own popover like the book's prints. Gone if it was removed. */
function CommentPhoto({ comment, labels }: { comment: RecipeComment; labels: Labels }) {
  const zoom = useId()
  const [missing, setMissing] = useState(false)
  if (!comment.photo || missing) return null
  const { id, width, height } = comment.photo
  const alt = labels.photoBy.replace('{name}', comment.name)
  return (
    <div className="mt-2">
      <button type="button" popoverTarget={zoom} aria-label={`${labels.openPhoto}: ${alt}`} className={`block cursor-zoom-in border-4 border-[color:var(--cb-frame)] shadow ${FOCUS} focus-visible:outline-[color:var(--cb-rust)]`}>
        {/* eslint-disable-next-line @next/next/no-img-element -- the optimiser is off site-wide; the server has sized it */}
        <img src={commentPhotoSrc(id)} alt={alt} width={width} height={height} loading="lazy" decoding="async" onError={() => setMissing(true)} className="block h-auto max-h-[240px] w-auto max-w-full" />
      </button>
      <span id={zoom} popover="auto" className="recipe-zoom">
        <button type="button" popoverTarget={zoom} popoverTargetAction="hide" tabIndex={-1} aria-hidden className="absolute inset-0 cursor-zoom-out" />
        {/* eslint-disable-next-line @next/next/no-img-element -- as above */}
        <img src={commentPhotoSrc(id)} alt={alt} width={width} height={height} loading="lazy" decoding="async" className="pointer-events-none relative" />
        <button type="button" popoverTarget={zoom} popoverTargetAction="hide" className={`relative ${BUTTON}`} style={DARK}>{labels.closePhoto}</button>
      </span>
    </div>
  )
}

export function Comments({ recipe, initial, labels }: { recipe: string; initial: RecipeComment[] | null; labels: Labels }) {
  const [comments, setComments] = useState(initial ?? [])
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState('')
  const [rating, setRating] = useState(0)
  const [photo, setPhoto] = useState('')
  const [reading, setReading] = useState(false)
  const file = useRef<HTMLInputElement>(null)
  // Only the last photo picked counts, however long each takes to read.
  const pick = useRef(0)

  function clearPhoto() {
    pick.current++
    setPhoto('')
    setReading(false)
    if (file.current) file.current.value = ''
  }

  async function pickPhoto(event: ChangeEvent<HTMLInputElement>) {
    const chosen = event.target.files?.[0]
    const mine = ++pick.current
    setPhoto('')
    setError('')
    setReading(!!chosen)
    if (!chosen) return
    try {
      const data = await shrinkPhoto(chosen)
      if (mine !== pick.current) return
      setPhoto(data)
      setReading(false)
    } catch {
      if (mine !== pick.current) return
      clearPhoto()
      setError(labels.photoBad)
    }
  }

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
        body: JSON.stringify({ recipe, name: data.get('name'), message: data.get('message'), website: data.get('website'), ...(rating ? { rating } : {}), ...(photo ? { photo } : {}) }),
      })
      const reply = (await res.json()) as { comment?: RecipeComment; error?: string }
      if (!res.ok) return setError(reply.error ?? labels.error)
      const { comment } = reply
      if (comment) setComments((all) => [comment, ...all])
      // The name stays for a second comment; everything else is cleared.
      const message = form.elements.namedItem('message') as HTMLTextAreaElement
      message.value = ''
      setRating(0)
      clearPhoto()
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
        <StarPicker rating={rating} onPick={setRating} labels={labels} />
        <label className="mt-4 block text-[15px] font-bold">
          {labels.photo}
          <input ref={file} type="file" accept="image/jpeg,image/png,image/webp" onChange={pickPhoto} disabled={posting} className={`mt-1 block w-full max-w-[420px] cursor-pointer text-[15px] font-normal file:mr-3 file:min-h-[40px] file:cursor-pointer file:rounded-none file:border-2 file:border-solid file:border-[color:var(--cb-btn-edge)] file:bg-[color:var(--cb-btn)] file:px-4 file:font-bold file:text-[color:var(--cb-btn-text)] ${FOCUS} focus-visible:outline-[color:var(--cb-rust)]`} />
        </label>
        <p className="mt-1 text-[14px]" style={{ color: BOOK.soft }}>{reading ? labels.photoReading : labels.photoHint}</p>
        {photo && (
          <div className="mt-2 flex flex-wrap items-end gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- a preview of a file on this device */}
            <img src={photo} alt={labels.photoPreview} className="block max-h-[160px] max-w-full border-4 border-[color:var(--cb-frame)] shadow" />
            <button type="button" onClick={clearPhoto} disabled={posting} className={`min-h-[40px] px-2 text-[15px] underline ${LINK}`}>{labels.removePhoto}</button>
          </div>
        )}
        {/* Honeypot: people never see it, form-filling bots do. */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px" />
        <button type="submit" disabled={posting || reading} className={`mt-4 ${BUTTON}`} style={DARK}>
          {posting ? labels.posting : labels.post}
        </button>
        <p role="status" className="mt-2 text-[15px]" style={{ color: BOOK.rust }}>{error}</p>
      </form>

      <div className="mt-5"><RatingSummary comments={comments} labels={labels} /></div>
      {comments.length === 0 ? (
        <p className="mt-4 text-[16px] italic" style={{ color: BOOK.soft }}>{initial ? labels.empty : labels.offline}</p>
      ) : (
        <ul className="mt-4" aria-live="polite">
          {comments.map((c) => (
            <li key={c.id} className="py-3" style={{ borderBottom: `1px dotted ${BOOK.rule}` }}>
              <p className="text-[14px]" style={{ color: BOOK.soft }}>
                <span className="font-bold" style={{ color: BOOK.ink }}>{c.name}</span>
                {' · '}
                <time dateTime={new Date(c.at).toISOString()}>{commentDay(c.at)}</time>
                {c.rating && <span className="ml-2"><Stars rating={c.rating} label={labels.outOf.replace('{n}', String(c.rating))} size={15} /></span>}
              </p>
              <p className="mt-1 break-words text-[16px] leading-relaxed">{c.message}</p>
              <CommentPhoto comment={c} labels={labels} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
