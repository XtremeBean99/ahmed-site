/**
 * The cookbook: an open book on a wooden tabletop. Server components only; the
 * ticks beside ingredients are plain checkboxes styled in CSS, so nothing here
 * ships JavaScript and nothing is stored.
 */
import type { ReactNode } from 'react'
import { photoSize, photoSrc, type Photo, type Recipe } from '@/lib/recipes/recipes'

// Not imported from room/pixel-ui: that is a client module, so a server component
// would get a reference instead of the object, and spreading it gives nothing.
export const PIXEL_FONT = { fontFamily: 'var(--font-pixel), "Courier New", monospace' } as const

export const BOOK = {
  ink: '#3a3028',
  soft: '#75644f',
  rule: '#d8c8b0',
  rust: '#a2382b',
  paper: '#fffaf0',
} as const

const SERIF = { fontFamily: 'Georgia, "Times New Roman", serif' } as const
const FOCUS = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'
export const LINK = `${FOCUS} focus-visible:outline-[#a2382b] hover:text-[#a2382b]`

const WOOD = {
  backgroundColor: '#4a3322',
  backgroundImage: [
    'repeating-linear-gradient(180deg, rgba(20,10,4,0.55) 0 4px, rgba(255,220,170,0.06) 4px 8px, transparent 8px 120px)',
    'repeating-linear-gradient(90deg, rgba(0,0,0,0.07) 0 4px, transparent 4px 28px, rgba(255,210,150,0.035) 28px 32px, transparent 32px 76px)',
  ].join(', '),
} as const

export function Tabletop({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh px-3 py-4 sm:px-8 sm:py-8" style={{ ...WOOD, ...SERIF, color: BOOK.ink, colorScheme: 'light' }}>
      <div className="mx-auto max-w-[1120px]">{children}</div>
    </div>
  )
}

/** The links above the book, drawn like the room's dark speech bubbles. */
export function TopLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      className={`inline-flex min-h-[40px] items-center border-2 px-3 text-[13px] hover:brightness-125 ${FOCUS} focus-visible:outline-[#e8d5b0]`}
      style={{ ...PIXEL_FONT, backgroundColor: '#3d2e1e', borderColor: '#5a4430', color: '#e8d5b0' }}
    >
      {children}
    </a>
  )
}

/** Two facing pages from 768px up (the fold is painted behind them), one long page below that. */
export function Book({ children }: { children: ReactNode }) {
  return (
    <div className="relative mt-4 p-[6px] sm:p-[10px]" style={{ backgroundColor: '#7a3328', border: '4px solid #2a140e', boxShadow: 'inset 4px 4px 0 #9a4a3a, inset -4px -4px 0 #5a231b, 12px 14px 0 rgba(20,10,4,0.4)' }}>
      <div className="relative" style={{ backgroundColor: BOOK.paper, boxShadow: `4px 0 0 #e6d8bf, 4px 4px 0 #cdbb9b, 0 4px 0 #e6d8bf` }}>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[96px] -translate-x-1/2 md:block"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(120,85,45,0.10) 35%, rgba(90,60,30,0.30) 50%, rgba(120,85,45,0.10) 65%, transparent)' }}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -top-[14px] right-[28px] z-10 h-[64px] w-[22px] md:right-[44px] md:h-[84px]"
          style={{ backgroundColor: BOOK.rust, boxShadow: 'inset -4px 0 0 #7d261c', clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% calc(100% - 11px), 0 100%)' }}
        />
        <div className="relative">{children}</div>
      </div>
    </div>
  )
}

export function Spread({ left, right }: { left: ReactNode; right: ReactNode }) {
  return (
    <div className="grid md:grid-cols-2">
      <div className="min-w-0 px-5 pt-7 sm:px-9 md:py-9 md:pr-14">{left}</div>
      <div className="min-w-0 px-5 py-7 sm:px-9 md:py-9 md:pl-14">{right}</div>
    </div>
  )
}

export function Heading({ as: Tag = 'h2', children, className = 'text-[18px]', id }: { as?: 'h1' | 'h2' | 'h3'; children: ReactNode; className?: string; id?: string }) {
  return <Tag id={id} className={`leading-tight ${className}`} style={PIXEL_FONT}>{children}</Tag>
}

/** A photo print, held down with a strip of tape. */
export function Print({ recipe, photo, thumb, eager, caption }: { recipe: Recipe; photo: Photo; thumb?: boolean; eager?: boolean; caption?: ReactNode }) {
  const size = thumb ? { width: 480, height: 480 } : photoSize(recipe, photo)
  return (
    <span className="relative block p-2 pb-3" style={{ backgroundColor: '#fff', border: '2px solid #cdbb9b', boxShadow: '4px 4px 0 rgba(70,45,20,0.22)' }}>
      <span aria-hidden className="absolute -top-[10px] left-1/2 h-[18px] w-[64px] -translate-x-1/2" style={{ backgroundColor: 'rgba(232,200,130,0.85)', borderLeft: '3px dotted #fffaf0', borderRight: '3px dotted #fffaf0' }} />
      {/* eslint-disable-next-line @next/next/no-img-element -- the optimiser is off site-wide; these are already sized */}
      <img src={photoSrc(recipe, photo, thumb)} alt={photo.alt} {...size} loading={eager ? 'eager' : 'lazy'} decoding="async" className="block h-auto w-full" />
      {caption}
    </span>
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
          className={`peer mt-[1px] h-[18px] w-[18px] shrink-0 cursor-pointer appearance-none rounded-none border-2 border-[#75644f] bg-white checked:border-[#5d7a35] checked:bg-[#7a9a4a] checked:shadow-[inset_0_0_0_2px_#fffaf0] ${FOCUS} focus-visible:outline-[#a2382b]`}
        />
        <span className="peer-checked:text-[#75644f] peer-checked:line-through">{children}</span>
      </label>
    </li>
  )
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="mt-4 px-4 py-3 text-[15px] leading-relaxed" style={{ backgroundColor: '#f6e9c8', borderLeft: '4px solid #d8a038' }}>{children}</p>
}
