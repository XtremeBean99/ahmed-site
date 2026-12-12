import type { Metadata, Viewport } from 'next'
import { Book, BOOK, Heading, LINK, Print, SideNav, Spread, Tabletop, TopLink, contentsGroups } from '@/components/recipes/Book'
import { getDictionary } from '@/lib/i18n/server'
import { RECIPES, recipeBySlug, recipeHref } from '@/lib/recipes/recipes'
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
  const labels = { flip: t.flipPhoto, open: t.openRecipe, enlarge: t.enlargePhoto, close: t.close }
  return (
    <Tabletop>
      <nav><TopLink href="/">{t.backToRoom}</TopLink></nav>
      <SideNav label={t.allRecipes} contents={t.contents} chapters={t.chapters} comingSoon={t.comingSoon} units={units} />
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
                {contentsGroups(t.chapters, t.comingSoon).map((g) => (
                  <section key={g.title} className="mt-6">
                    <Heading as="h3" className="text-[17px] text-[#a2382b]">{g.title}</Heading>
                    <ul className="mt-1">
                      {g.recipes.map((r) => (
                        <li key={r.slug}>
                          <a href={recipeHref(r.slug, { units })} className={`flex min-h-[40px] items-baseline gap-2 py-2 text-[17px] md:min-h-0 md:py-[5px] ${LINK}`}>
                            <span>{r.title}</span>
                            <span aria-hidden className="min-w-[16px] flex-1 border-b-2 border-dotted" style={{ borderColor: '#b9a587' }} />
                            {/* The page number in the book: its place in the list. */}
                            <span aria-hidden className="text-[15px]" style={{ color: BOOK.soft }}>{RECIPES.indexOf(r) + 1}</span>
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
    </Tabletop>
  )
}
