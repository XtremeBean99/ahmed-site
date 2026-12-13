import type { Metadata, Viewport } from 'next'
import { Book, BOOK, Heading, SideNav, Tabletop, TopLink } from '@/components/recipes/Book'
import { ShoppingList } from '@/components/recipes/ShoppingList'
import { ThemeToggle } from '@/components/recipes/ThemeToggle'
import { getDictionary } from '@/lib/i18n/server'
import { recipeHref } from '@/lib/recipes/recipes'
import { asUnits } from '@/lib/recipes/units'

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export const metadata: Metadata = {
  title: 'Shopping list',
  // A private list in someone's browser: nothing here for a search engine.
  robots: { index: false, follow: false },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#4a3322' }

export default async function ShoppingPage({ searchParams }: Props) {
  const t = (await getDictionary()).recipes
  const units = asUnits((await searchParams).units)
  return (
    <Tabletop>
      <nav className="no-print flex flex-wrap items-center gap-3">
        <TopLink href={recipeHref('', { units })}>{t.backToContents}</TopLink>
        <TopLink href="/">{t.backToRoom}</TopLink>
        <ThemeToggle />
      </nav>
      <SideNav label={t.allRecipes} contents={t.contents} chapters={t.chapters} comingSoon={t.comingSoon} units={units} />
      <main>
        <Book>
          <div className="px-5 pb-10 pt-9 sm:px-9">
            <Heading as="h1" className="text-[30px] sm:text-[38px]">{t.shopping.title}</Heading>
            <p className="mb-8 mt-3 text-[17px]" style={{ color: BOOK.soft }}>{t.shopping.intro}</p>
            <ShoppingList units={units} />
          </div>
        </Book>
      </main>
    </Tabletop>
  )
}
