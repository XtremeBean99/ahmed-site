import type { Metadata, Viewport } from 'next'
import { notFound } from 'next/navigation'
import { Suspense, cache, type ComponentProps } from 'react'
import { Book, BOOK, Choice, Heading, Ingredient, LINK, Note, Print, SideNav, Spread, Tabletop, TopLink } from '@/components/recipes/Book'
import { Comments } from '@/components/recipes/Comments'
import { CookMode } from '@/components/recipes/CookMode'
import { FavouriteButton } from '@/components/recipes/FavouriteButton'
import { PrintButton } from '@/components/recipes/PrintButton'
import { RatingSummary } from '@/components/recipes/RatingSummary'
import { RecipeNote } from '@/components/recipes/RecipeNote'
import { ShoppingButton } from '@/components/recipes/ShoppingButton'
import { ThemeToggle } from '@/components/recipes/ThemeToggle'
import { TimedText } from '@/components/recipes/TimedText'
import { DARK } from '@/components/recipes/theme'
import { JsonLd } from '@/components/seo/JsonLd'
import { getDictionary } from '@/lib/i18n/server'
import { RECIPES, isComplete, isWritten, photoSrc, recipeBySlug, recipeHref, recipeJsonLd, shoppingHref, stepText, viewRecipe } from '@/lib/recipes/recipes'
import { SCALES, asScale, needsFanNote, usesOven } from '@/lib/recipes/scale'
import { parseTin, tinName, tinScale } from '@/lib/recipes/tins'
import { UNIT_SYSTEMS, asUnits } from '@/lib/recipes/units'
import { listComments } from '@/services/recipe-comments'

type Props = {
  params: Promise<{ slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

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

/** Fails soft: with no database the recipe still shows, and the comments say they are offline. Read once a request. */
const commentsOf = cache((recipe: string) => listComments(recipe).catch((e) => {
  console.error('[recipe-comments] could not load', e)
  return null
}))

type CommentsProps = Omit<ComponentProps<typeof Comments>, 'initial'>

async function RatingLink({ recipe, labels }: CommentsProps) {
  const comments = await commentsOf(recipe)
  if (!comments?.some((c) => c.rating)) return null
  return <a href="#comments" className={`no-print mt-4 inline-flex min-h-[38px] items-center ${LINK}`}><RatingSummary comments={comments} labels={labels} /></a>
}

async function CommentsSection({ recipe, labels }: CommentsProps) {
  const initial = await commentsOf(recipe)
  return <Comments key={recipe} recipe={recipe} initial={initial} labels={labels} />
}

export default async function RecipePage({ params, searchParams }: Props) {
  const recipe = recipeBySlug((await params).slug)
  if (!recipe) notFound()
  const t = (await getDictionary()).recipes
  const query = await searchParams
  const units = asUnits(query.units)
  const version = recipe.swap && query.version === recipe.swap.id ? recipe.swap.id : undefined

  // A tin sets the scale and wins over ?scale=. An empty ?tin= is no tin; one that cannot be used is an error and 1x.
  const tinText = recipe.tin && query.tin !== undefined && query.tin !== '' ? query.tin : undefined
  // A single number is taken as the recipe's own shape of tin, unless the address says which.
  const shape = query.shape === 'round' || query.shape === 'square' ? query.shape : recipe.tin?.shape === 'round' ? 'round' : 'square'
  const tin = tinText === undefined ? undefined : parseTin(tinText, shape)
  const tinRatio = tin && recipe.tin ? tinScale(recipe.tin, tin) : null
  const tinError = tinText === undefined ? undefined : !tin ? t.tinBad : tinRatio === null ? t.tinFar : undefined
  const scale = tinText !== undefined ? (tinRatio ?? 1) : asScale(query.scale)
  // Links keep whichever of the two is in force.
  const keep = tin && tinRatio !== null && typeof tinText === 'string' ? { tin: { size: tinText, shape } } : { scale }
  const r = viewRecipe(recipe, { units, swapped: !!version, scale })

  const i = RECIPES.indexOf(recipe)
  const prev = RECIPES[i - 1]
  const next = RECIPES[i + 1]
  const [cover, ...more] = r.photos
  const placed = new Set(r.sections.flatMap((s) => [s.photo, ...s.steps.map((step) => (typeof step === 'string' ? '' : step.photo))]))
  const extras = more.filter((p) => !placed.has(p.name))
  const labels = { flip: t.flipPhoto, open: t.openRecipe, enlarge: t.enlargePhoto, close: t.close }
  const makes = tin && tinRatio !== null ? t.tinFills.replace('{tin}', tinName(tin)) : r.makes && `${t.makes}: ${r.makes}`
  const stepLabel = (section: string | undefined, k: number) => [r.title, section, `${t.step} ${k + 1}`].filter(Boolean).join(', ')
  const cookSteps = r.sections.flatMap((s) =>
    s.steps.map((step, k) => ({
      section: s.title,
      text: stepText(step),
      label: stepLabel(s.title, k),
      ingredients: s.groups.flatMap((g) => g.items),
    })),
  )
  // Only on paper: what the amounts below were scaled to, since the choice links are not printed.
  const printAmounts = tin && tinRatio !== null ? t.printTin.replace('{tin}', tinName(tin)) : scale !== 1 ? t.printAmounts.replace('{scale}', t.scales[`${scale}` as keyof typeof t.scales] ?? `${scale}x`) : undefined
  const facts = [makes, r.minutes && `${t.time}: ${r.minutes} ${t.minutes}`].filter(Boolean)

  const title = (
    <>
      <p className="text-[14px] font-bold uppercase tracking-wide text-[color:var(--cb-rust)]">{t.chapters[r.chapter]}</p>
      <Heading as="h1" className="mt-2 pr-10 text-[30px] sm:text-[38px]">{r.title}</Heading>
      <p className="mt-4 text-[18px] leading-relaxed">{r.summary}</p>
      <Suspense><RatingLink recipe={r.slug} labels={t.comments} /></Suspense>
      {facts.length > 0 && (
        <ul className="mt-5 space-y-2 py-3 text-[15px]" style={{ borderTop: `2px dotted ${BOOK.rule}`, borderBottom: `2px dotted ${BOOK.rule}` }}>
          {facts.map((f) => <li key={f as string}>{f}</li>)}
        </ul>
      )}
      {isComplete(r) && <CookMode slug={r.slug} title={r.title} steps={cookSteps} />}
      {isWritten(r) && (
        <div className="flex flex-wrap gap-x-3">
          <ShoppingButton slug={r.slug} scale={scale} version={version} />
          <FavouriteButton slug={r.slug} />
          <PrintButton className="mt-4" />
        </div>
      )}
      {isWritten(r) && (
        <Choice
          label={t.measurements}
          options={UNIT_SYSTEMS.map((u) => ({ text: t.units[u], href: recipeHref(r.slug, { units: u, version, ...keep }), current: u === units }))}
        />
      )}
      {isWritten(r) && (
        <Choice
          label={t.amounts}
          options={SCALES.map((x) => ({ text: t.scales[`${x}`], href: recipeHref(r.slug, { units, version, scale: x }), current: !keep.tin && x === scale }))}
        />
      )}
      {recipe.tin && isWritten(r) && (
        <details open={tinText !== undefined} className="no-print mt-4 text-[15px]">
          <summary className="flex min-h-[38px] cursor-pointer items-center font-bold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]">{t.tinSummary}</summary>
          <form method="get" action={recipeHref(r.slug)} className="mt-2 flex flex-wrap items-end gap-3">
            {units !== 'metric' && <input type="hidden" name="units" value={units} />}
            {version && <input type="hidden" name="version" value={version} />}
            <label className="flex flex-col gap-1 font-bold">
              {t.tinSize}
              <input
                name="tin"
                type="text"
                inputMode="text"
                autoComplete="off"
                maxLength={12}
                placeholder={t.tinHint}
                defaultValue={typeof query.tin === 'string' ? query.tin : ''}
                aria-invalid={tinError ? true : undefined}
                aria-describedby={tinError ? 'tin-error' : undefined}
                className="min-h-[38px] w-[170px] border-2 border-[color:var(--cb-edge)] bg-[color:var(--cb-field)] px-2 text-[16px] font-normal"
              />
            </label>
            <label className="flex flex-col gap-1 font-bold">
              {t.tinShape}
              <select name="shape" defaultValue={shape} className="min-h-[38px] border-2 border-[color:var(--cb-edge)] bg-[color:var(--cb-field)] px-2 text-[16px] font-normal">
                <option value="round">{t.tinShapes.round}</option>
                <option value="square">{t.tinShapes.square}</option>
              </select>
            </label>
            <button type="submit" className="min-h-[38px] border-2 px-4 text-[16px] font-bold hover:brightness-125 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--cb-rust)]" style={DARK}>
              {t.tinSubmit}
            </button>
          </form>
          <p className="mt-2" style={{ color: BOOK.soft }}>{t.tinOwn.replace('{tin}', tinName(recipe.tin))}</p>
          {tinError && <p id="tin-error" role="alert" className="mt-2 font-bold text-[color:var(--cb-rust)]">{tinError}</p>}
        </details>
      )}
      {recipe.swap && (
        <Choice
          label={t.version}
          options={[
            { text: recipe.swap.original, href: recipeHref(r.slug, { units, ...keep }), current: !version },
            { text: recipe.swap.label, href: recipeHref(r.slug, { units, version: recipe.swap.id, ...keep }), current: !!version },
          ]}
        />
      )}
      {printAmounts && <p className="print-only mt-4 text-[15px] font-bold">{printAmounts}</p>}
      {r.credit && (
        <p className="mt-5 text-[15px] italic leading-relaxed" style={{ color: BOOK.soft }}>
          {r.credit.text}{' '}
          {r.credit.href && <a href={r.credit.href} target="_blank" rel="noopener noreferrer" className={`no-print underline ${LINK}`}>{t.original}</a>}
        </p>
      )}
      {r.related?.map(({ slug, note }) => {
        const other = recipeBySlug(slug)
        return other && (
          <Note key={slug}>
            {note}{' '}
            <a href={recipeHref(slug, { units })} className={`underline ${LINK}`}>{other.title}</a>
          </Note>
        )
      })}
      {needsFanNote(recipe) && <Note>{t.fanNote}</Note>}
      {(scale !== 1 || keep.tin) && (recipe.tin || usesOven(recipe)) && <Note>{t.ovenNote}</Note>}
      {r.notes?.map((n) => <Note key={n}>{n}</Note>)}
      {!isWritten(r) && <Note>{t.notWritten}</Note>}
    </>
  )

  return (
    <Tabletop>
      {isComplete(recipe) && <JsonLd data={recipeJsonLd(recipe, 'https://ahmedyhussain.com')} />}
      <nav className="no-print flex flex-wrap items-center gap-3">
        <TopLink href={recipeHref('', { units })}>{t.backToContents}</TopLink>
        <TopLink href="/">{t.backToRoom}</TopLink>
        <TopLink href={shoppingHref(units)}>{t.shopping.link}</TopLink>
        <ThemeToggle />
        <span className="ml-auto flex gap-3">
          {prev && <TopLink href={recipeHref(prev.slug, { units })} rel="prev" label={`${t.previous}: ${prev.title}`}>&lsaquo; {t.previous}</TopLink>}
          {next && <TopLink href={recipeHref(next.slug, { units })} rel="next" label={`${t.next}: ${next.title}`}>{t.next} &rsaquo;</TopLink>}
        </span>
      </nav>
      <SideNav label={t.allRecipes} contents={t.contents} chapters={t.chapters} comingSoon={t.comingSoon} units={units} current={r.slug} />
      <main>
        <Book>
          {cover
            ? <Spread cover left={<div className="mx-auto max-w-[430px] -rotate-1"><Print key={`${r.slug}/${cover.name}`} recipe={r} photo={cover} labels={labels} eager /></div>} right={title} />
            : <div className="px-5 pb-7 pt-9 sm:px-9 md:max-w-[50%] md:pr-14">{title}</div>}

          {r.sections.map((s, n) => (
            <section key={s.title ?? n} aria-label={s.title ?? r.title}>
              <div className="mx-5 sm:mx-9" style={{ borderTop: `4px double ${BOOK.rule}` }} />
              <Spread
                left={
                  <>
                    <Heading>{s.title ?? t.ingredients}</Heading>
                    {s.groups.map((g, k) => (
                      <div key={g.title ?? k} className="mt-4">
                        {g.title && <Heading as="h3" className="mb-1 text-[16px] text-[color:var(--cb-rust)]">{g.title}</Heading>}
                        {/* Keyed by place, not text, so a tick survives a change of units. */}
                        <ul>{g.items.map((item, j) => <Ingredient key={j}>{item}</Ingredient>)}</ul>
                      </div>
                    ))}
                    {s.optional && <p className="no-print mt-3 text-[15px] italic" style={{ color: BOOK.soft }}>{t.optionalSection}</p>}
                    {r.photos.filter((p) => p.name === s.photo).map((p) => (
                      <div key={p.name} className="mt-6 max-w-[200px] -rotate-1"><Print recipe={r} photo={p} labels={labels} thumb /></div>
                    ))}
                  </>
                }
                right={
                  <>
                    <Heading as={s.title ? 'h3' : 'h2'}>{t.method}</Heading>
                    {s.steps.length > 0 ? (
                      <ol className="mt-4 space-y-4">
                        {s.steps.map((step, k) => {
                          const photo = typeof step === 'string' ? undefined : r.photos.find((p) => p.name === step.photo)
                          return (
                            <li key={k} className="flex gap-4 text-[17px] leading-relaxed">
                              <span aria-hidden className="step-num mt-[2px] flex h-[26px] min-w-[26px] items-center justify-center text-[14px] font-bold" style={{ backgroundColor: 'var(--cb-btn)', color: 'var(--cb-btn-text)' }}>{k + 1}</span>
                              <div className="min-w-0 flex-1">
                                <p><TimedText text={stepText(step)} slug={r.slug} label={stepLabel(s.title, k)} /></p>
                                {photo && <div className="no-print mt-4 max-w-[200px] rotate-1"><Print recipe={r} photo={photo} labels={labels} thumb /></div>}
                              </div>
                            </li>
                          )
                        })}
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

          {extras.length > 0 && (
            <section className="no-print px-5 pb-10 sm:px-9">
              <div className="pt-8" style={{ borderTop: `4px double ${BOOK.rule}` }}>
                <Heading>{t.morePhotos}</Heading>
                <ul className="mt-7 grid grid-cols-2 items-start gap-x-4 gap-y-8 sm:gap-x-6 lg:grid-cols-4">
                  {extras.map((p) => <li key={p.name}><Print recipe={r} photo={p} labels={labels} /></li>)}
                </ul>
              </div>
            </section>
          )}

          {isWritten(r) && <RecipeNote key={r.slug} slug={r.slug} />}

          <section id="comments" aria-label={t.comments.title} className="no-print px-5 pb-10 sm:px-9">
            <div className="pt-8" style={{ borderTop: `4px double ${BOOK.rule}` }}>
              <Heading>{t.comments.title}</Heading>
              {/* Streamed in, so a slow database never holds up the recipe. */}
              <Suspense>
                <CommentsSection recipe={recipe.slug} labels={t.comments} />
              </Suspense>
            </div>
          </section>

          <nav aria-label={t.pageTurn} className="no-print flex justify-between gap-4 px-5 pb-7 text-[16px] font-bold sm:px-9">
            {prev ? <a href={recipeHref(prev.slug, { units })} rel="prev" className={`flex min-h-[40px] items-center ${LINK}`}>&lsaquo; {prev.title}</a> : <span />}
            {next ? <a href={recipeHref(next.slug, { units })} rel="next" className={`flex min-h-[40px] items-center text-right ${LINK}`}>{next.title} &rsaquo;</a> : <span />}
          </nav>
        </Book>
      </main>
    </Tabletop>
  )
}
