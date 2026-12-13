/**
 * The cookbook: an open book on a wooden tabletop. Server components only. The
 * ticks beside ingredients and the turning photo prints are plain checkboxes
 * styled in CSS, so none of it needs JavaScript and nothing is stored. The
 * comments and the cooking tools are client components in files of their own.
 *
 * Set in a serif throughout: the room's pixel font was hard to read this large.
 */
import Link from 'next/link'
import { useId, type ReactNode } from 'react'
import { CHAPTERS, RECIPES, isWritten, photoSize, photoSrc, recipeHref, type ChapterId, type Photo, type Recipe } from '@/lib/recipes/recipes'
import type { UnitSystem } from '@/lib/recipes/units'
import { BOOK, DARK, FOCUS, LINK } from './theme'

const SERIF = { fontFamily: 'Georgia, "Times New Roman", serif' } as const
export { BOOK, LINK }

const WOOD = {
  backgroundColor: 'var(--cb-wood)',
  backgroundImage: [
    'repeating-linear-gradient(180deg, rgba(20,10,4,0.55) 0 4px, rgba(255,220,170,0.06) 4px 8px, transparent 8px 120px)',
    'repeating-linear-gradient(90deg, rgba(0,0,0,0.07) 0 4px, transparent 4px 28px, rgba(255,210,150,0.035) 28px 32px, transparent 32px 76px)',
  ].join(', '),
} as const

/** `wide` leaves room for something beside the book on a large screen. */
export function Tabletop({ children, wide }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="cookbook min-h-dvh px-3 pb-[calc(1rem+var(--timer-bar,0px))] pt-4 sm:px-10 sm:pb-[calc(2rem+var(--timer-bar,0px))] sm:pt-8" style={{ ...WOOD, ...SERIF, color: BOOK.ink, colorScheme: 'var(--cb-scheme)' }}>
      <div className={`mx-auto max-w-[1120px] ${wide ? 'xl:max-w-[1440px]' : ''}`}>{children}</div>
    </div>
  )
}

/** The links above the book, drawn like the room's dark speech bubbles. */
export function TopLink({ href, rel, label, children }: { href: string; rel?: 'prev' | 'next'; label?: string; children: ReactNode }) {
  return (
    <a
      href={href}
      rel={rel}
      aria-label={label}
      title={label}
      className={`no-print inline-flex min-h-[40px] items-center border-2 px-3 text-[15px] font-bold hover:brightness-125 ${FOCUS} focus-visible:outline-[#e8d5b0]`}
      style={DARK}
    >
      {children}
    </a>
  )
}

/** The contents, in order: the chapters of written recipes, then what is coming soon. */
export function contentsGroups(chapters: Record<ChapterId, string>, comingSoon: string) {
  return [
    ...CHAPTERS.map((c) => ({ title: chapters[c], recipes: RECIPES.filter((r) => r.chapter === c && isWritten(r)) })),
    { title: comingSoon, recipes: RECIPES.filter((r) => !isWritten(r)) },
  ].filter((g) => g.recipes.length > 0)
}

/** Every dish, tucked behind a tab on the right edge. */
export function SideNav({ label, contents, chapters, comingSoon, units, current }: { label: string; contents: string; chapters: Record<ChapterId, string>; comingSoon: string; units: UnitSystem; current?: string }) {
  return (
    <details className="no-print group">
      <summary
        className={`fixed right-0 top-1/2 z-40 flex w-[32px] -translate-y-1/2 cursor-pointer list-none items-center justify-center border-2 border-r-0 py-4 text-[14px] font-bold [writing-mode:vertical-rl] group-open:right-[min(300px,85vw)] [&::-webkit-details-marker]:hidden ${FOCUS} focus-visible:outline-[#e8d5b0]`}
        style={DARK}
      >
        {label}
      </summary>
      <nav aria-label={label} className="recipe-drawer fixed inset-y-0 right-0 z-30 w-[min(300px,85vw)] overflow-y-auto overscroll-contain border-l-4 px-5 py-5" style={{ ...DARK, boxShadow: '-8px 0 0 rgba(20,10,4,0.3)' }}>
        <a href={recipeHref('', { units })} className={`flex min-h-[40px] items-center text-[18px] font-bold underline ${FOCUS} focus-visible:outline-[#e8d5b0]`}>{contents}</a>
        {contentsGroups(chapters, comingSoon).map((g) => (
          <section key={g.title} className="mt-4">
            <p className="text-[14px] font-bold uppercase tracking-wide" style={{ color: '#f6da9c' }}>{g.title}</p>
            <ul className="mt-1">
              {g.recipes.map((r) => (
                <li key={r.slug}>
                  <a
                    href={recipeHref(r.slug, { units })}
                    aria-current={r.slug === current ? 'page' : undefined}
                    className={`flex min-h-[38px] items-center py-1 text-[16px] leading-snug hover:underline aria-[current=page]:font-bold aria-[current=page]:text-[#f6da9c] ${FOCUS} focus-visible:outline-[#e8d5b0]`}
                  >
                    {r.title}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </nav>
    </details>
  )
}

/** Two facing pages from 768px up (the fold is painted behind them), one long page below that. */
export function Book({ children }: { children: ReactNode }) {
  return (
    <div className="book-cover relative mt-4 p-[6px] sm:p-[10px]" style={{ backgroundColor: 'var(--cb-cover)', border: '4px solid #2a140e', boxShadow: 'inset 4px 4px 0 var(--cb-cover-hi), inset -4px -4px 0 var(--cb-cover-lo), 12px 14px 0 rgba(20,10,4,0.4)' }}>
      <div className="book-paper relative" style={{ backgroundColor: BOOK.paper, boxShadow: `4px 0 0 var(--cb-pages), 4px 4px 0 var(--cb-pages-lo), 0 4px 0 var(--cb-pages)` }}>
        <div
          aria-hidden
          className="no-print pointer-events-none absolute inset-y-0 left-1/2 hidden w-[96px] -translate-x-1/2 md:block"
          style={{ background: 'linear-gradient(90deg, transparent, var(--cb-fold-side) 35%, var(--cb-fold) 50%, var(--cb-fold-side) 65%, transparent)' }}
        />
        <div
          aria-hidden
          className="no-print pointer-events-none absolute -top-[14px] right-[28px] z-10 h-[64px] w-[22px] md:right-[44px] md:h-[84px]"
          style={{ backgroundColor: '#a2382b', boxShadow: 'inset -4px 0 0 #7d261c', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 11px), 0 100%)' }}
        />
        <div className="relative">{children}</div>
      </div>
    </div>
  )
}

/** `cover` marks the opening spread whose left page is only the photo, which is not printed. */
export function Spread({ left, right, cover }: { left: ReactNode; right: ReactNode; cover?: boolean }) {
  return (
    <div className={`spread grid md:grid-cols-2${cover ? ' spread-cover' : ''}`}>
      <div className="min-w-0 px-5 pt-7 sm:px-9 md:py-9 md:pr-14">{left}</div>
      <div className="min-w-0 px-5 py-7 sm:px-9 md:py-9 md:pl-14">{right}</div>
    </div>
  )
}

export function Heading({ as: Tag = 'h2', children, className = 'text-[20px]', id }: { as?: 'h1' | 'h2' | 'h3'; children: ReactNode; className?: string; id?: string }) {
  return <Tag id={id} className={`font-bold leading-tight ${className}`}>{children}</Tag>
}

const FRAME = { backgroundColor: 'var(--cb-frame)', border: '2px solid var(--cb-frame-edge)', boxShadow: '4px 4px 0 rgba(70,45,20,0.22)' } as const

export interface PrintLabels { flip: string; open: string; enlarge: string; close: string }

/**
 * A photo print, held down with a strip of tape. Clicking it turns it over to
 * read what it shows; with an `href`, the back also leads to that recipe. The
 * corner button opens the whole photo full size, using the browser's own
 * popover, so Escape and a click outside close it without any JavaScript.
 */
export function Print({ recipe, photo, labels, thumb, eager, href }: { recipe: Recipe; photo: Photo; labels: PrintLabels; thumb?: boolean; eager?: boolean; href?: string }) {
  const size = thumb ? { width: 480, height: 480 } : photoSize(recipe, photo)
  const zoom = useId()
  return (
    <span className="no-print flip group relative block">
      <label className="block cursor-pointer">
        <input type="checkbox" autoComplete="off" aria-label={`${labels.flip}: ${photo.alt}`} className="flip-toggle sr-only" />
        <span className="flip-card block">
          <span className="flip-face relative block p-2 pb-3" style={FRAME}>
            <span aria-hidden className="absolute -top-[10px] left-1/2 h-[18px] w-[64px] -translate-x-1/2" style={{ backgroundColor: 'rgba(232,200,130,0.85)', borderLeft: '3px dotted var(--cb-paper)', borderRight: '3px dotted var(--cb-paper)' }} />
            {/* eslint-disable-next-line @next/next/no-img-element -- the optimiser is off site-wide; these are already sized */}
            <img src={photoSrc(recipe, photo, thumb)} alt={photo.alt} {...size} loading={eager ? 'eager' : 'lazy'} decoding="async" className="block h-auto w-full" />
          </span>
          <span className="flip-face flip-back block" style={{ ...FRAME, backgroundColor: 'var(--cb-frame-back)' }}>
            <span className={`flex h-full flex-col overflow-auto p-2 text-center text-[13px] italic leading-snug sm:text-[16px] ${href ? 'pb-11' : ''}`}>
              {/* my-auto centres the line and still lets it scroll from the top if it is long. */}
              <span className="my-auto">{photo.about}</span>
            </span>
          </span>
        </span>
      </label>
      {href && (
        <a
          href={href}
          className={`invisible absolute bottom-2 left-1/2 flex min-h-[34px] -translate-x-1/2 items-center whitespace-nowrap border-2 px-3 text-[13px] font-bold group-has-[:checked]:visible ${FOCUS} focus-visible:outline-[color:var(--cb-rust)]`}
          style={DARK}
        >
          {labels.open}
        </a>
      )}
      <button
        type="button"
        popoverTarget={zoom}
        aria-label={`${labels.enlarge}: ${photo.alt}`}
        title={labels.enlarge}
        // Top left: the bookmark ribbon hangs over the top right of the page on a phone.
        className={`absolute left-1 top-1 flex h-[38px] w-[38px] cursor-pointer items-center justify-center border-2 hover:brightness-125 ${FOCUS} focus-visible:outline-[color:var(--cb-rust)]`}
        style={DARK}
      >
        <svg aria-hidden viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="6.5" cy="6.5" r="4.5" />
          <path d="M10 10l4.5 4.5M4.5 6.5h4M6.5 4.5v4" />
        </svg>
      </button>
      {/* It fills the screen, so a tap meant to close it never lands on a link behind. */}
      <span id={zoom} popover="auto" className="recipe-zoom">
        {/* Tap anywhere to close. The labelled button below is the one keyboards and screen readers get. */}
        <button type="button" popoverTarget={zoom} popoverTargetAction="hide" tabIndex={-1} aria-hidden className="absolute inset-0 cursor-zoom-out" />
        {/* eslint-disable-next-line @next/next/no-img-element -- as above. Lazy, so it is only fetched when opened. */}
        <img src={photoSrc(recipe, photo)} alt={photo.alt} {...photoSize(recipe, photo)} loading="lazy" decoding="async" className="pointer-events-none relative" />
        <span className="pointer-events-none relative block max-w-[min(520px,92vw)] text-center text-[16px] italic leading-snug" style={{ color: '#e8d5b0' }}>{photo.about}</span>
        <button type="button" popoverTarget={zoom} popoverTargetAction="hide" className={`relative min-h-[40px] cursor-pointer border-2 px-4 text-[15px] font-bold hover:brightness-125 ${FOCUS} focus-visible:outline-[#e8d5b0]`} style={DARK}>
          {labels.close}
        </button>
      </span>
    </span>
  )
}

/** A row of links where one is current: the measurements, and a dish's versions. */
export function Choice({ label, options }: { label: string; options: { text: string; href: string; current: boolean }[] }) {
  return (
    <div className="no-print mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
      <span className="text-[15px] font-bold">{label}</span>
      <ul className="flex flex-wrap">
        {options.map((o) => (
          <li key={o.text} className="-ml-[2px] first:ml-0">
            {/* Link keeps the scroll position and the ticked ingredients while the amounts change. */}
            <Link
              href={o.href}
              scroll={false}
              replace
              aria-current={o.current ? 'true' : undefined}
              className={`flex min-h-[38px] items-center border-2 border-[color:var(--cb-edge)] px-3 text-[15px] aria-[current=true]:bg-[color:var(--cb-btn)] aria-[current=true]:text-[color:var(--cb-btn-text)] ${FOCUS} focus-visible:relative focus-visible:outline-[color:var(--cb-rust)]`}
            >
              {o.text}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** An ingredient that can be ticked off. A real checkbox, so it works from the keyboard. */
export function Ingredient({ children }: { children: ReactNode }) {
  return (
    <li>
      <label className="flex cursor-pointer items-start gap-3 py-[7px] text-[16px] leading-snug" style={{ borderBottom: `1px dotted ${BOOK.rule}` }}>
        <input
          type="checkbox"
          autoComplete="off"
          className={`ing-box peer mt-[1px] h-[18px] w-[18px] shrink-0 cursor-pointer appearance-none rounded-none border-2 border-[color:var(--cb-soft)] bg-[color:var(--cb-field)] checked:border-[#5d7a35] checked:bg-[#7a9a4a] checked:shadow-[inset_0_0_0_2px_var(--cb-paper)] ${FOCUS} focus-visible:outline-[color:var(--cb-rust)]`}
        />
        <span className="ing-text peer-checked:text-[color:var(--cb-soft)] peer-checked:line-through">{children}</span>
      </label>
    </li>
  )
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="note mt-4 px-4 py-3 text-[15px] leading-relaxed" style={{ backgroundColor: 'var(--cb-note)', borderLeft: '4px solid #d8a038' }}>{children}</p>
}
