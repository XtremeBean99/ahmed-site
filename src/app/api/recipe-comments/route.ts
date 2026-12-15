import { NextRequest, NextResponse } from 'next/server'
import { isSameSiteRequest } from '@/lib/csrf'
import { adminKeyFrom, secretMatches, stripUnsafe } from '@/lib/input'
import { checkRateLimit, getClientIp, hasUnlimitedName } from '@/lib/ratelimit'
import { recipeBySlug } from '@/lib/recipes/recipes'
import { recipeCommentSchema } from '@/lib/validations'
import { notifyOwner } from '@/services/owner-email'
import { addComment, deleteComment, listComments } from '@/services/recipe-comments'
import { cleanPhoto, deletePhotos, savePhoto } from '@/services/recipe-photos'

/** Photos an hour for one visitor. No name skips it: names are not verified, and photos take real space. */
const MAX_PHOTO_POSTS = 20

export async function GET(request: NextRequest) {
  const recipe = request.nextUrl.searchParams.get('recipe') ?? ''
  if (!recipeBySlug(recipe)) return NextResponse.json({ error: 'Unknown recipe.' }, { status: 400 })
  try { return NextResponse.json({ comments: await listComments(recipe) }) }
  catch (e) { console.error('[recipe-comments] GET failed', e); return NextResponse.json({ comments: [] }) }
}

export async function POST(request: NextRequest) {
  const host = request.headers.get('host') || 'ahmedyhussain.com'
  if (process.env.NODE_ENV === 'production') {
    const ok = isSameSiteRequest(request.headers.get('origin'), request.headers.get('referer'), host)
    if (!ok) return NextResponse.json({ success: true }) // silently reject cross-origin
  }
  // Read first: the name decides whether the limit applies. A body that is not JSON still counts towards it.
  const body: unknown = await request.json().catch(() => undefined)
  if (!hasUnlimitedName(body) && !(await checkRateLimit(`recipe-comment:${getClientIp(request.headers)}`)).allowed)
    return NextResponse.json({ error: 'Too many comments. Try again later.' }, { status: 429 })

  if (body === undefined) return NextResponse.json({ error: 'Invalid body.' }, { status: 400 })
  if ((body as { website?: unknown } | null)?.website) return NextResponse.json({ success: true }) // honeypot
  const parsed = recipeCommentSchema.safeParse(body)
  if (!parsed.success || !recipeBySlug(parsed.data.recipe)) return NextResponse.json({ error: 'Invalid input.' }, { status: 400 })

  // Line breaks become spaces first, or stripping would glue the words together.
  const clean = (s: string) => stripUnsafe(s.replace(/\s+/g, ' '))
  const name = clean(parsed.data.name), message = clean(parsed.data.message)
  if (!name || !message)
    return NextResponse.json({ error: 'Comment rejected.' }, { status: 400 })
  const { recipe, rating, photo: upload } = parsed.data
  let picture: Awaited<ReturnType<typeof cleanPhoto>> = null
  if (upload) {
    if (!(await checkRateLimit(`recipe-photo:${getClientIp(request.headers)}`, MAX_PHOTO_POSTS)).allowed)
      return NextResponse.json({ error: 'Too many photos. Try again later, or post without one.' }, { status: 429 })
    picture = await cleanPhoto(Buffer.from(upload.slice(upload.indexOf(',') + 1), 'base64'))
    if (!picture) return NextResponse.json({ error: 'That photo could not be read. Try a JPEG or PNG.' }, { status: 400 })
  }
  try {
    const photo = picture ? await savePhoto(picture) : undefined
    const comment = await addComment(recipe, { name, message, ...(rating ? { rating } : {}), ...(photo ? { photo } : {}) }).catch(async (e) => {
      if (photo) await deletePhotos([photo.id]).catch(() => {})
      throw e
    })
    const site = 'https://ahmedyhussain.com'
    const details = [rating && `Rating: ${rating} out of 5`, photo && `Photo: ${site}/api/recipe-comments/photo?id=${photo.id}`].filter(Boolean)
    await notifyOwner({ kind: `Comment on ${recipeBySlug(recipe)!.title}`, name, message: [message, ...details].join('\n\n'), at: comment.at, url: `${site}/recipes/${recipe}#comments` })
    return NextResponse.json({ success: true, comment })
  } catch (e) { console.error('[recipe-comments] POST failed', e); return NextResponse.json({ error: 'Could not save right now.' }, { status: 500 }) }
}

/** DELETE /api/recipe-comments?recipe=<slug>&id=<uuid>, with the admin key in a header. */
export async function DELETE(request: NextRequest) {
  // Rate-limit BEFORE the auth check so the admin key cannot be brute-forced.
  if (!(await checkRateLimit(`recipe-comment-admin:${getClientIp(request.headers)}`, 30)).allowed)
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 })
  const key = adminKeyFrom(request.headers)
  const admin = process.env.GUESTBOOK_ADMIN_KEY
  if (!admin || !key || !secretMatches(key, admin))
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

  const recipe = request.nextUrl.searchParams.get('recipe') ?? ''
  const id = request.nextUrl.searchParams.get('id')
  if (!recipeBySlug(recipe) || !id) return NextResponse.json({ error: 'Missing recipe or id.' }, { status: 400 })
  try {
    if (!(await deleteComment(recipe, id))) return NextResponse.json({ error: 'No such comment.' }, { status: 404 })
    return NextResponse.json({ success: true })
  } catch (e) { console.error('[recipe-comments] DELETE failed', e); return NextResponse.json({ error: 'Could not delete right now.' }, { status: 500 }) }
}
