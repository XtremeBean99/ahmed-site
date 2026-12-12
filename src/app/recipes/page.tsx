import type { Metadata, Viewport } from 'next'
import { Book, BOOK, Heading, LINK, PIXEL_FONT, Print, Spread, Tabletop, TopLink } from '@/components/recipes/Book'
import { getDictionary } from '@/lib/i18n/server'
import { CHAPTERS, RECIPES, isWritten, recipeBySlug } from '@/lib/recipes/recipes'

const title = 'Recipes'
const description = "Ahmed Hussain's cookbook: recipes worth keeping, and photos of everything else that came out of the oven."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/recipes' },
  openGraph: { title, description, url: '/recipes', images: ['/recipes/mango-lemon-tarts/finished.webp'] },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#4a3322' }

export default async function RecipesPage() {
  const t = (await getDictionary()).recipes
  const covers = [recipeBySlug('mango-lemon-tarts')!, recipeBySlug('choc-chip-cookies')!]
  return (
    <Tabletop>
      <nav><TopLink href="/">{t.backToRoom}</TopLink></nav>
      <main>
        <Book>
          <Spread
            left={
              <div className="text-center">
                <Heading as="h1" className="text-[40px] sm:text-[52px]">{t.title}</Heading>
                <p className="mt-2 text-[17px] italic" style={{ color: BOOK.soft }}>{t.subtitle}</p>
                {/* The second print balances the long contents page beside it; phones get one. */}
                {covers.map((r, i) => (
                  <a key={r.slug} href={`/recipes/${r.slug}`} className={`mx-auto mt-10 max-w-[340px] ${i === 0 ? 'block -rotate-1' : 'hidden rotate-1 md:block'} ${LINK}`}>
                    <Print recipe={r} photo={r.photos[0]} eager={i === 0} caption={<span className="mt-3 block text-[14px]" style={PIXEL_FONT}>{r.title}</span>} />
                  </a>
                ))}
              </div>
            }
            right={
              <>
                <Heading className="text-[22px]">{t.contents}</Heading>
                {CHAPTERS.map((c) => (
                  <section key={c} className="mt-6">
                    <Heading as="h3" className="text-[14px] text-[#a2382b]">{t.chapters[c]}</Heading>
                    <ul className="mt-1">
                      {RECIPES.filter((r) => r.chapter === c && isWritten(r)).map((r) => (
                        <li key={r.slug}>
                          <a href={`/recipes/${r.slug}`} className={`flex min-h-[40px] items-baseline gap-2 py-2 text-[17px] md:min-h-0 md:py-[5px] ${LINK}`}>
                            <span>{r.title}</span>
                            <span aria-hidden className="min-w-[16px] flex-1 border-b-2 border-dotted" style={{ borderColor: '#b9a587' }} />
                            {/* The page number in the book: its place in the list. */}
                            <span aria-hidden className="text-[13px]" style={{ ...PIXEL_FONT, color: BOOK.soft }}>{RECIPES.indexOf(r) + 1}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </>
            }
          />
          <section className="px-5 pb-10 sm:px-9">
            <div className="pt-8" style={{ borderTop: `4px double ${BOOK.rule}` }}>
              <Heading className="text-[22px]">{t.album}</Heading>
              <p className="mt-1 text-[16px]" style={{ color: BOOK.soft }}>{t.albumIntro}</p>
              <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                {RECIPES.filter((r) => r.photos.length > 0).map((r) => (
                  <li key={r.slug}>
                    <a href={`/recipes/${r.slug}`} className={`block ${LINK}`}>
                      <Print recipe={r} photo={r.photos[0]} thumb caption={
                        <span className="mt-2 flex min-h-[34px] items-center justify-center text-center text-[13px] leading-tight" style={PIXEL_FONT}>{r.title}</span>
                      } />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </Book>
      </main>
    </Tabletop>
  )
}
