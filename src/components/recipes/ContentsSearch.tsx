'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { BOOK, LINK } from './theme'
import { useT } from '@/lib/i18n/client'
import { search, type SearchEntry } from '@/lib/recipes/search'
import { useMounted } from '@/lib/recipes/use-cookbook'

/**
 * The search box above the contents. The contents list stays in the page (children, rendered on the
 * server) and is only hidden while there is a query. Nothing typed leaves the browser.
 */
export function ContentsSearch({ index, hrefs, children }: { index: SearchEntry[]; hrefs: Record<string, string>; children: ReactNode }) {
  const t = useT().recipes.search
  const mounted = useMounted()
  const [query, setQuery] = useState('')
  const hits = useMemo(() => search(index, query), [index, query])
  const searching = query.trim() !== ''
  const terms = hits[0]?.of ?? 0
  const count = hits.length === 1 ? t.results.one : t.results.many.replace('{n}', String(hits.length))
  return (
    <>
      {/* The space is kept before mount so the contents do not jump down when the box appears. */}
      <div className="no-print mt-3 min-h-[38px]">
        {mounted && (
          <>
            <label htmlFor="recipe-search" className="sr-only">{t.label}</label>
            <input
              id="recipe-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              maxLength={200}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="search"
              placeholder={t.placeholder}
              aria-describedby="recipe-search-hint"
              className="min-h-[38px] w-full border-2 bg-[color:var(--cb-field)] px-3 text-[16px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]"
              style={{ borderColor: BOOK.rule, color: BOOK.ink }}
            />
            <p id="recipe-search-hint" className="sr-only">{t.hint}</p>
          </>
        )}
      </div>
      <div role="status" aria-live="polite" className="sr-only">{searching ? (hits.length ? count : t.none.replace('{query}', query.trim())) : ''}</div>
      {searching && (
        <div className="no-print mt-4">
          {hits.length === 0 ? (
            <p className="text-[17px] italic" style={{ color: BOOK.soft }}>{t.none.replace('{query}', query.trim())}</p>
          ) : (
            <ul>
              {hits.map((h) => (
                <li key={h.slug}>
                  <a href={hrefs[h.slug]} className={`flex min-h-[40px] flex-wrap items-baseline gap-x-2 py-2 text-[17px] md:min-h-0 md:py-[5px] ${LINK}`}>
                    <span>{h.title}</span>
                    {terms > 1 && <span className="text-[15px]" style={{ color: BOOK.soft }}>{t.uses.replace('{matched}', String(h.matched)).replace('{of}', String(h.of))}</span>}
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      <div hidden={searching} className="contents-list">{children}</div>
    </>
  )
}
