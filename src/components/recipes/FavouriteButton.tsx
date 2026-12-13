'use client'

import { DARK } from '@/components/recipes/theme'
import { useT } from '@/lib/i18n/client'
import { cookbook, withFavourite } from '@/lib/recipes/store'
import { useCookbook, useMounted } from '@/lib/recipes/use-cookbook'

/** Keeps the dish among the favourites. The label stays put; the star and the fill show the state. */
export function FavouriteButton({ slug }: { slug: string }) {
  const t = useT().recipes.favourites
  // Server HTML has no saved list to read, and the button does nothing without script: show it once mounted.
  const mounted = useMounted()
  const on = useCookbook().favourites.includes(slug)

  if (!mounted) return null

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => cookbook.update((save) => withFavourite(save, slug))}
      className="no-print mt-4 inline-flex min-h-[40px] items-center border-2 px-4 text-[16px] font-bold hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]"
      style={on ? { ...DARK, backgroundColor: 'var(--cb-btn-on)' } : DARK}
    >
      <span aria-hidden className="mr-2">{on ? '★' : '☆'}</span>
      {t.button}
    </button>
  )
}
