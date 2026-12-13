'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { PrintButton } from '@/components/recipes/PrintButton'
import { DARK } from '@/components/recipes/theme'
import { useT } from '@/lib/i18n/client'
import { recipeBySlug, recipeHref } from '@/lib/recipes/recipes'
import { liveTicks, shoppingList, shoppingText, withTick, type ShoppingRow } from '@/lib/recipes/shopping'
import { cookbook } from '@/lib/recipes/store'
import { useCookbook, useMounted } from '@/lib/recipes/use-cookbook'
import type { UnitSystem } from '@/lib/recipes/units'

const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]'
const BUTTON = `inline-flex min-h-[40px] items-center border-2 px-4 text-[16px] font-bold hover:brightness-125 ${FOCUS}`

type Copy = 'idle' | 'copied' | 'refused'

/** The page's contents. It reads the saved list, so it only exists in the browser; the server renders the shell. */
export function ShoppingList({ units }: { units: UnitSystem }) {
  const t = useT().recipes
  const s = t.shopping
  const save = useCookbook()
  // The server and the first client render know nothing of the saved list: say so rather than "empty".
  const loaded = useMounted()
  const dishes = useMemo(() => save.shopping.flatMap((e) => { const r = recipeBySlug(e.slug); return r ? [{ entry: e, recipe: r }] : [] }), [save.shopping])
  const list = useMemo(() => shoppingList(save.shopping, units), [save.shopping, units])
  const ticked = useMemo(() => new Set(save.ticked), [save.ticked])
  const [copy, setCopy] = useState<Copy>('idle')
  const text = useMemo(() => shoppingText(list, s.check), [list, s.check])
  const fallback = useRef<HTMLTextAreaElement>(null)
  const reset = useRef<number>(0)

  useEffect(() => () => window.clearTimeout(reset.current), [])
  useEffect(() => {
    if (copy === 'refused') fallback.current?.select()
  }, [copy])

  const tick = (row: string) => cookbook.update((v) => withTick(v, row))

  const remove = (slug: string) => {
    setCopy('idle')
    cookbook.update((v) => {
      const shopping = v.shopping.filter((e) => e.slug !== slug)
      return { ...v, shopping, ticked: liveTicks(v.ticked, shopping) }
    })
  }

  const clear = () => {
    setCopy('idle')
    cookbook.update((v) => ({ ...v, shopping: [], ticked: [] }))
  }

  const copyList = async () => {
    window.clearTimeout(reset.current)
    try {
      await navigator.clipboard.writeText(text)
      setCopy('copied')
      reset.current = window.setTimeout(() => setCopy('idle'), 2500)
    } catch {
      setCopy('refused')
    }
  }

  if (!loaded) return (
    <>
      <p role="status" className="text-[17px] italic">{s.loading}</p>
      <noscript><p className="text-[17px]">{s.needsScript}</p></noscript>
    </>
  )

  if (dishes.length === 0) return (
    <div>
      <p className="text-[17px]">{s.empty}</p>
      <a href={recipeHref('', { units })} className={`mt-4 ${BUTTON}`} style={DARK}>{s.browse}</a>
      {save.shopping.length > 0 && <button type="button" onClick={clear} className={`ml-3 mt-4 ${BUTTON}`} style={DARK}>{s.clear}</button>}
    </div>
  )

  const rows = (items: ShoppingRow[], label: string, kind: string) =>
    items.length > 0 && (
      <section aria-label={label} className="mt-5 first:mt-0">
        <h3 className="text-[17px] font-bold text-[color:var(--cb-rust)]">{label}</h3>
        <ul className="mt-1">
          {items.map((r) => (
            <li key={`${kind}:${r.key}`}>
              <label className="flex min-h-[40px] cursor-pointer items-center gap-3 py-1 text-[17px] leading-snug">
                <input type="checkbox" checked={ticked.has(r.tick)} onChange={() => tick(r.tick)} className={`h-[22px] w-[22px] shrink-0 accent-[#7a3328] ${FOCUS}`} />
                <span className={ticked.has(r.tick) ? 'tick-text line-through opacity-60' : ''}>{r.text}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>
    )

  return (
    <div className="shopping-grid grid gap-8 md:grid-cols-2 md:gap-14">
      <div>
        <h2 className="text-[20px] font-bold leading-tight">{s.dishes}</h2>
        <ul className="mt-2">
          {dishes.map(({ entry, recipe }) => {
            const swap = recipe.swap && entry.version === recipe.swap.id ? recipe.swap : undefined
            const scaleText = entry.scale === 1 ? '' : s.scaleOf.replace('{n}', String(+entry.scale.toFixed(2)))
            const detail = [scaleText, swap?.label].filter(Boolean).join(', ')
            return (
              <li key={entry.slug} className="flex items-center gap-3 py-1">
                <a href={recipeHref(entry.slug, { units, version: entry.version, scale: entry.scale })} className={`flex min-h-[40px] min-w-0 flex-1 flex-col justify-center text-[17px] font-bold leading-snug hover:text-[color:var(--cb-rust)] ${FOCUS}`}>
                  <span>{recipe.title}</span>
                  {detail && <span className="text-[14px] font-normal" style={{ color: 'var(--cb-soft)' }}>{detail}</span>}
                </a>
                <button type="button" onClick={() => remove(entry.slug)} aria-label={s.removeDish.replace('{title}', recipe.title)} className={`no-print ${BUTTON} shrink-0 text-[15px]`} style={DARK}>
                  {s.remove}
                </button>
              </li>
            )
          })}
        </ul>
        <div className="no-print mt-5 flex flex-wrap gap-3">
          <PrintButton />
          <button type="button" onClick={copyList} className={BUTTON} style={DARK}>{copy === 'copied' ? s.copied : s.copy}</button>
          <button type="button" onClick={clear} className={BUTTON} style={DARK}>{s.clear}</button>
        </div>
        <p role="status" className="no-print mt-2 min-h-[1.5em] text-[15px]">
          {copy === 'copied' && s.copied}
          {copy === 'refused' && s.copyFailed}
        </p>
        {copy === 'refused' && (
          <textarea ref={fallback} readOnly value={text} rows={Math.min(14, text.split('\n').length + 1)} aria-label={s.title} className="no-print mt-1 w-full border-2 border-[color:var(--cb-edge)] bg-[color:var(--cb-field)] p-2 text-[16px]" />
        )}
      </div>
      <div>
        {rows(list.buy, s.buy, 'buy')}
        {rows(list.check, s.check, 'check')}
      </div>
    </div>
  )
}
