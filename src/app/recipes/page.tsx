import type { Metadata, Viewport } from 'next'
import { ContentsSearch } from '@/components/recipes/ContentsSearch'
import { FavouriteList } from '@/components/recipes/FavouriteList'
import { Book, BOOK, Heading, LINK, Print, SideNav, Spread, Tabletop, TopLink, contentsGroups } from '@/components/recipes/Book'
import { Forum } from '@/components/recipes/Forum'
import { ThemeToggle } from '@/components/recipes/ThemeToggle'
import { getDictionary } from '@/lib/i18n/server'
import { RECIPES, isWritten, recipeBySlug, recipeHref, shoppingHref } from '@/lib/recipes/recipes'
import { searchIndex } from '@/lib/recipes/search'
import { asUnits } from '@/lib/recipes/units'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

const title = 'Recipes'
const description = "Ahmed Hussain's cookbook: recipes worth keeping, and photos of everything else that came out of the oven."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/recipes' },
  openGraph: { title, description, url: '/recipes', images: ['/recipes/mango-lemon-tarts/finished.webp'] },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#4a3322' }

export default async function RecipesPage({ searchParams }: Props) {
  const t = (await getDictionary()).recipes
  // Only carried on to the recipes: whoever chose cups keeps them.
  const units = asUnits((await searchParams).units)
  const covers = [recipeBySlug('mango-lemon-tarts')!, recipeBySlug('choc-chip-cookies')!]
  const index = searchIndex(RECIPES.filter(isWritten))
  const hrefs = Object.fromEntries(index.map((e) => [e.slug, recipeHref(e.slug, { units })]))
  const labels = { flip: t.flipPhoto, open: t.openRecipe, enlarge: t.enlargePhoto, close: t.close }
  return (
    <Tabletop wide>
      <nav className="flex flex-wrap items-center gap-3">
        <TopLink href="/">{t.backToRoom}</TopLink>
        <TopLink href={shoppingHref(units)}>{t.shopping.link}</TopLink>
        {/* Below this width the forum is under the photo album, a long way down. */}
        <span className="xl:hidden"><TopLink href="#forum">{t.forum.title}</TopLink></span>
        <ThemeToggle />
      </nav>
      <SideNav label={t.allRecipes} contents={t.contents} chapters={t.chapters} comingSoon={t.comingSoon} units={units} />
      <div className="xl:grid xl:grid-cols-[minmax(0,1fr)_280px] xl:items-start xl:gap-8">
      <main>
        <Book>
          <Spread
            left={
              <div className="text-center">
                <Heading as="h1" className="text-[40px] sm:text-[52px]">{t.title}</Heading>
                <p className="mt-2 text-[17px] italic" style={{ color: BOOK.soft }}>{t.subtitle}</p>
                {/* The second print balances the long contents page beside it; phones get one. */}
                {covers.map((r, i) => (
                  <div key={r.slug} className={`mx-auto mt-10 max-w-[340px] ${i === 0 ? 'block -rotate-1' : 'hidden rotate-1 md:block'}`}>
                    <Print recipe={r} photo={r.photos[0]} labels={labels} eager={i === 0} href={recipeHref(r.slug, { units })} />
                    <a href={recipeHref(r.slug, { units })} className={`mt-2 flex min-h-[40px] items-center justify-center text-[16px] font-bold ${LINK}`}>{r.title}</a>
                  </div>
                ))}
              </div>
            }
            right={
              <>
                <Heading className="text-[24px]">{t.contents}</Heading>
                <ContentsSearch index={index} hrefs={hrefs}>
                <FavouriteList recipes={RECIPES.filter(isWritten).map((r) => ({ slug: r.slug, title: r.title, href: hrefs[r.slug] }))} />
                {contentsGroups(t.chapters, t.comingSoon).map((g) => (
                  <section key={g.title} className="mt-6">
                    <Heading as="h3" className="text-[17px] text-[color:var(--cb-rust)]">{g.title}</Heading>
                    <ul className="mt-1">
                      {g.recipes.map((r) => (
                        <li key={r.slug}>
                          <a href={recipeHref(r.slug, { units })} className={`flex min-h-[40px] items-baseline gap-2 py-2 text-[17px] md:min-h-0 md:py-[5px] ${LINK}`}>
                            <span>{r.title}</span>
                            <span aria-hidden className="min-w-[16px] flex-1 border-b-2 border-dotted" style={{ borderColor: 'var(--cb-leader)' }} />
                            {/* The page number in the book: its place in the list. */}
                            <span aria-hidden className="text-[15px]" style={{ color: BOOK.soft }}>{RECIPES.indexOf(r) + 1}</span>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
                </ContentsSearch>
              </>
            }
          />
          <section className="px-5 pb-10 sm:px-9">
            <div className="pt-8" style={{ borderTop: `4px double ${BOOK.rule}` }}>
              <Heading className="text-[24px]">{t.album}</Heading>
              <p className="mt-1 text-[16px]" style={{ color: BOOK.soft }}>{t.albumIntro}</p>
              <ul className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
                {RECIPES.filter((r) => r.photos.length > 0).map((r) => (
                  <li key={r.slug}>
                    <Print recipe={r} photo={r.photos[0]} labels={labels} thumb href={recipeHref(r.slug, { units })} />
                    <a href={recipeHref(r.slug, { units })} className={`mt-2 flex min-h-[40px] items-center justify-center text-center text-[15px] font-bold leading-tight ${LINK}`}>{r.title}</a>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </Book>
      </main>
      <Forum labels={t.forum} commentLabels={t.comments} units={units} />
      </div>
    </Tabletop>
  )
}
