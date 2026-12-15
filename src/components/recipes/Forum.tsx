/**
 * The forum beside the contents: the newest comments from every dish, each leading to the comments on its
 * recipe, which is where people post. A server component; it stores nothing and needs no JavaScript.
 */
import { Suspense } from 'react'
import type { Dictionary } from '@/lib/i18n/dictionaries/en'
import { commentPhotoSrc } from '@/lib/recipes/ratings'
import { recipeBySlug, recipeHref } from '@/lib/recipes/recipes'
import type { UnitSystem } from '@/lib/recipes/units'
import { listLatestComments } from '@/services/recipe-comments'
import { commentDay } from './comment-day'
import { Stars } from './Stars'
import { BOOK, LINK } from './theme'

type Props = { labels: Dictionary['recipes']['forum']; commentLabels: Dictionary['recipes']['comments']; units: UnitSystem }

async function Latest({ labels, commentLabels, units }: Props) {
  const comments = await listLatestComments().catch((e) => {
    console.error('[recipe-comments] could not load the latest', e)
    return null
  })
  if (!comments?.length) return <p className="mt-4 text-[16px] italic" style={{ color: BOOK.soft }}>{comments ? labels.empty : labels.offline}</p>
  return (
    <ul className="mt-3">
      {comments.map((c) => (
        <li key={c.id} className="py-3" style={{ borderTop: `1px dotted ${BOOK.rule}` }}>
          <p className="break-words text-[14px]" style={{ color: BOOK.soft }}>
            <span className="font-bold" style={{ color: BOOK.ink }}>{c.name}</span>
            {' · '}
            <time dateTime={new Date(c.at).toISOString()}>{commentDay(c.at)}</time>
            {c.rating && ' '}
            {c.rating && <span className="inline-block"><Stars rating={c.rating} label={commentLabels.outOf.replace('{n}', String(c.rating))} size={14} /></span>}
          </p>
          <p className="mt-1 line-clamp-5 break-words text-[16px] leading-snug">{c.message}</p>
          {c.photo && (
            // eslint-disable-next-line @next/next/no-img-element -- the optimiser is off site-wide; the server has sized it
            <img src={commentPhotoSrc(c.photo.id)} alt={commentLabels.photoBy.replace('{name}', c.name)} width={c.photo.width} height={c.photo.height} loading="lazy" decoding="async" className="mt-2 block h-auto max-h-[140px] w-auto max-w-full" />
          )}
          <a href={`${recipeHref(c.recipe, { units })}#comments`} className={`mt-1 inline-flex min-h-[38px] items-center text-[15px] font-bold underline ${LINK}`}>
            {recipeBySlug(c.recipe)!.title}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function Forum(props: Props) {
  return (
    <aside
      id="forum"
      aria-labelledby="forum-heading"
      className="no-print mt-8 px-5 py-5 xl:sticky xl:top-4 xl:mt-4 xl:max-h-[calc(100dvh-2rem)] xl:overflow-y-auto"
      style={{ backgroundColor: BOOK.paper, border: '4px solid #2a140e', boxShadow: '8px 10px 0 rgba(20,10,4,0.4)' }}
    >
      <h2 id="forum-heading" className="text-[22px] font-bold leading-tight">{props.labels.title}</h2>
      <p className="mt-1 text-[15px] leading-snug" style={{ color: BOOK.soft }}>{props.labels.intro}</p>
      {/* Streamed in, so a slow database never holds up the contents. */}
      <Suspense>
        <Latest {...props} />
      </Suspense>
    </aside>
  )
}
