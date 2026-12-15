import { NextRequest, NextResponse } from 'next/server'
import { PHOTO_ID, readPhoto } from '@/services/recipe-photos'

/** GET /api/recipe-comments/photo?id=<uuid>: a photo from a comment. Always webp that this site drew itself. */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get('id') ?? ''
  if (!PHOTO_ID.test(id)) return NextResponse.json({ error: 'Invalid id.' }, { status: 400 })
  try {
    const photo = await readPhoto(id)
    if (!photo) return NextResponse.json({ error: 'No such photo.' }, { status: 404 })
    return new NextResponse(new Uint8Array(photo), {
      // Short on purpose: a photo the owner deletes must not live on in caches.
      headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=300, s-maxage=300' },
    })
  } catch (e) { console.error('[recipe-comments] photo failed', e); return NextResponse.json({ error: 'Could not load right now.' }, { status: 500 }) }
}
