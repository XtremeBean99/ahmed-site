import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { Book, BOOK, Heading, Ingredient, LINK, Note, PIXEL_FONT, Print, Spread, Tabletop, TopLink } from '@/components/recipes/Book'
import { JsonLd } from '@/components/seo/JsonLd'
import { getDictionary } from '@/lib/i18n/server'
import { RECIPES, isComplete, isWritten, photoSrc, recipeBySlug, recipeJsonLd } from '@/lib/recipes/recipes'

type Props = { params: Promise<{ slug: string }> }

export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#4a3322' }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = recipeBySlug((await params).slug)
  if (!r) return {}
  const url = `/recipes/${r.slug}`
  return {
    title: r.title,
    description: r.summary,
    alternates: { canonical: url },
    openGraph: { title: r.title, description: r.summary, url, images: r.photos.slice(0, 1).map((p) => photoSrc(r, p)) },
    // Photo-only pages are too thin to be worth a search result.
    ...(isWritten(r) ? {} : { robots: { index: false, follow: true } }),
  }
}

export default async function RecipePage({ params }: Props) {
  const r = recipeBySlug((await params).slug)
  if (!r) notFound()
  const t = (await getDictionary()).recipes
  const i = RECIPES.indexOf(r)
  const prev = RECIPES[i - 1]
  const next = RECIPES[i + 1]
  const [cover, ...more] = r.photos
  const facts = [r.makes && `${t.makes}: ${r.makes}`, r.minutes && `${t.time}: ${r.minutes} ${t.minutes}`].filter(Boolean)

  const title = (
    <>
      <p className="text-[13px] text-[#a2382b]" style={PIXEL_FONT}>{t.chapters[r.chapter]}</p>
      <Heading as="h1" className="mt-2 pr-10 text-[30px] sm:text-[38px]">{r.title}</Heading>
      <p className="mt-4 text-[18px] leading-relaxed">{r.summary}</p>
      {facts.length > 0 && (
        <ul className="mt-5 space-y-2 py-3 text-[13px]" style={{ ...PIXEL_FONT, borderTop: `2px dotted ${BOOK.rule}`, borderBottom: `2px dotted ${BOOK.rule}` }}>
          {facts.map((f) => <li key={f as string}>{f}</li>)}
        </ul>
      )}
      {r.credit && (
        <p className="mt-5 text-[15px] italic leading-relaxed" style={{ color: BOOK.soft }}>
          {r.credit.text}{' '}
          {r.credit.href && <a href={r.credit.href} target="_blank" rel="noopener noreferrer" className={`underline ${LINK}`}>{t.original}</a>}
        </p>
      )}
      {r.notes?.map((n) => <Note key={n}>{n}</Note>)}
      {!isWritten(r) && <Note>{t.notWritten}</Note>}
    </>
  )

  return (
    <Tabletop>
      {isComplete(r) && <JsonLd data={recipeJsonLd(r, 'https://ahmedyhussain.com')} />}
      <nav className="flex flex-wrap gap-3">
        <TopLink href="/recipes">{t.backToContents}</TopLink>
        <TopLink href="/">{t.backToRoom}</TopLink>
      </nav>
      <main>
        <Book>
          {cover
            ? <Spread left={<div className="mx-auto max-w-[430px] -rotate-1"><Print recipe={r} photo={cover} eager /></div>} right={title} />
            : <div className="px-5 pb-7 pt-9 sm:px-9 md:max-w-[50%] md:pr-14">{title}</div>}

          {r.sections.map((s, n) => (
            <section key={s.title ?? n} aria-label={s.title ?? r.title}>
              <div className="mx-5 sm:mx-9" style={{ borderTop: `4px double ${BOOK.rule}` }} />
              <Spread
                left={
                  <>
                    <Heading className="text-[20px]">{s.title ?? t.ingredients}</Heading>
                    {s.groups.map((g, k) => (
                      <div key={g.title ?? k} className="mt-4">
                        {g.title && <Heading as="h3" className="mb-1 text-[14px] text-[#a2382b]">{g.title}</Heading>}
                        <ul>{g.items.map((item) => <Ingredient key={item}>{item}</Ingredient>)}</ul>
                      </div>
                    ))}
                  </>
                }
                right={
                  <>
                    <Heading as={s.title ? 'h3' : 'h2'} className="text-[20px]">{t.method}</Heading>
                    {s.steps.length > 0 ? (
                      <ol className="mt-4 space-y-4">
                        {s.steps.map((step, k) => (
                          <li key={k} className="flex gap-4 text-[17px] leading-relaxed">
                            <span aria-hidden className="mt-[2px] flex h-[26px] min-w-[26px] items-center justify-center text-[13px]" style={{ ...PIXEL_FONT, backgroundColor: '#3d2e1e', color: '#e8d5b0' }}>{k + 1}</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    ) : (
                      <p className="mt-4 text-[17px] italic" style={{ color: BOOK.soft }}>{t.methodToCome}</p>
                    )}
                    {s.notes?.map((note) => <Note key={note}>{note}</Note>)}
                  </>
                }
              />
            </section>
          ))}

          {more.length > 0 && (
            <section className="px-5 pb-10 sm:px-9">
              <div className="pt-8" style={{ borderTop: `4px double ${BOOK.rule}` }}>
                <Heading className="text-[20px]">{t.morePhotos}</Heading>
                <ul className="mt-7 grid grid-cols-2 items-start gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
                  {more.map((p) => <li key={p.name}><Print recipe={r} photo={p} /></li>)}
                </ul>
              </div>
            </section>
          )}

          <nav aria-label={t.pageTurn} className="flex justify-between gap-4 px-5 pb-7 text-[14px] sm:px-9" style={PIXEL_FONT}>
            {prev ? <a href={`/recipes/${prev.slug}`} rel="prev" className={`flex min-h-[40px] items-center ${LINK}`}>&lt; {prev.title}</a> : <span />}
            {next ? <a href={`/recipes/${next.slug}`} rel="next" className={`flex min-h-[40px] items-center text-right ${LINK}`}>{next.title} &gt;</a> : <span />}
          </nav>
        </Book>
      </main>
    </Tabletop>
  )
}
