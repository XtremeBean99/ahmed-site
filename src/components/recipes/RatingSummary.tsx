import type { Dictionary } from '@/lib/i18n/dictionaries/en'
import { ratingSummary } from '@/lib/recipes/ratings'
import { Stars } from './Stars'
import { BOOK } from './theme'

/** "★★★★☆ 4.3 out of 5, 12 ratings", or nothing until someone has rated the dish. */
export function RatingSummary({ comments, labels }: { comments: { rating?: number }[]; labels: Dictionary['recipes']['comments'] }) {
  const summary = ratingSummary(comments)
  if (!summary) return null
  const average = labels.average.replace('{average}', String(summary.average))
  return (
    <span className="inline-flex flex-wrap items-center gap-x-2 text-[15px]">
      <span aria-hidden className="inline-flex"><Stars rating={summary.average} label="" /></span>
      <span className="font-bold">{average}</span>
      <span style={{ color: BOOK.soft }}>{summary.count === 1 ? labels.ratingOne : labels.ratingMany.replace('{n}', String(summary.count))}</span>
    </span>
  )
}
