'use client'

import { BOOK, LINK } from './theme'
import { useT } from '@/lib/i18n/client'
import { useCookbook, useMounted } from '@/lib/recipes/use-cookbook'

/**
 * The favourites above the chapters. It keeps the order of `recipes` (the book's) and skips a saved
 * slug that is not among them. Nothing renders until mounted, or while there are none.
 */
export function FavouriteList({ recipes }: { recipes: { slug: string; title: string; href: string }[] }) {
  const t = useT().recipes.favourites
  const mounted = useMounted()
  const saved = useCookbook().favourites
  const shown = recipes.filter((r) => saved.includes(r.slug))
  if (!mounted || shown.length === 0) return null

  return (
    <section aria-labelledby="favourites-heading" className="no-print mt-6">
      <h3 id="favourites-heading" className="font-bold text-[17px] text-[color:var(--cb-rust)]">{t.list}</h3>
      <ul className="mt-1">
        {shown.map((r) => (
          <li key={r.slug}>
            <a href={r.href} className={`flex min-h-[40px] items-baseline gap-2 py-2 text-[17px] md:min-h-0 md:py-[5px] ${LINK}`}>
              <span aria-hidden style={{ color: BOOK.rust }}>&#9733;</span>
              <span>{r.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
