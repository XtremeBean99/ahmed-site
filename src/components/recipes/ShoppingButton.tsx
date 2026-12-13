'use client'

import { BOOK, DARK } from '@/components/recipes/theme'
import { useT } from '@/lib/i18n/client'
import { cookbook, withShopping } from '@/lib/recipes/store'
import { useCookbook, useMounted, useSaveFailed } from '@/lib/recipes/use-cookbook'

/**
 * Keeps the dish on the shopping list at the scale and version being read. It takes both as
 * props and never imports recipes.ts: the list page does the reading, so this stays small.
 */
export function ShoppingButton({ slug, scale, version }: { slug: string; scale: number; version?: string }) {
  const t = useT().recipes.shopping
  // Server HTML has no saved list to read, and the button does nothing without script: show it once mounted.
  const mounted = useMounted()
  const blocked = useSaveFailed()
  const entry = useCookbook().shopping.find((e) => e.slug === slug)
  const same = !!entry && Math.abs(entry.scale - scale) < 1e-9 && entry.version === version
  const label = !entry ? t.add : same ? t.onList : t.update

  const press = () => cookbook.update((save) => withShopping(save, slug, scale, version))

  if (!mounted) return null

  return (
    <>
      <button
        type="button"
        onClick={press}
        className="no-print mt-4 inline-flex min-h-[40px] items-center border-2 px-4 text-[16px] font-bold hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]"
        style={same ? { ...DARK, backgroundColor: 'var(--cb-btn-on)' } : DARK}
      >
        {same && <span aria-hidden className="mr-2">&#10003;</span>}
        {label}
      </button>
      {/* On a line of its own under the row of buttons this sits in. */}
      {blocked && entry && <p role="alert" className="no-print order-last mt-2 basis-full text-[14px]" style={{ color: BOOK.soft }}>{t.blocked}</p>}
    </>
  )
}
