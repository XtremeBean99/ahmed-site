import { NextRequest, NextResponse } from 'next/server'
import { guestbookSchema } from '@/lib/validations'
import { addEntry, listEntries, deleteEntry, trimEntries } from '@/services/guestbook'
import { notifyOwner } from '@/services/owner-email'
import { checkRateLimit, getClientIp, hasUnlimitedName } from '@/lib/ratelimit'
import { isSameSiteRequest } from '@/lib/csrf'
import { getRedis } from '@/lib/redis'
import { adminKeyFrom, secretMatches, stripUnsafe } from '@/lib/input'

export async function GET(request: NextRequest) {
  // Health check: GET /api/guestbook?health=1 tests Redis connectivity
  if (request.nextUrl.searchParams.get('health') === '1') {
    try {
      const redis = getRedis()
      await redis.ping()
      return NextResponse.json({ ok: true, redis: 'connected' })
    } catch (e) {
      // Never return the error text: an Upstash client error can carry the REST
      // URL and token material. Log it server-side instead.
      console.error('[guestbook] health check failed', e)
      return NextResponse.json({ ok: false }, { status: 500 })
    }
  }
  try { return NextResponse.json({ entries: await listEntries(50) }) }
  catch (e) { console.error('[guestbook] GET failed', e); return NextResponse.json({ entries: [] }) }
}

export async function POST(request: NextRequest) {
  const host = request.headers.get('host') || 'ahmedyhussain.com'
  if (process.env.NODE_ENV === 'production') {
    const ok = isSameSiteRequest(request.headers.get('origin'), request.headers.get('referer'), host)
    if (!ok) return NextResponse.json({ success: true }) // silently reject cross-origin
  }
  // Read first: the name decides whether the limit applies. A body that is not JSON still counts towards it.
  const body: unknown = await request.json().catch(() => undefined)
  const ip = getClientIp(request.headers)
  if (!hasUnlimitedName(body) && !(await checkRateLimit(`guestbook:${ip}`)).allowed)
    return NextResponse.json({ error: 'Too many messages. Try again later.' }, { status: 429 })

  if (body === undefined) return NextResponse.json({ error: 'Invalid body.' }, { status: 400 })
  const parsed = guestbookSchema.safeParse(body)
  if (!parsed.success) return NextResponse.json({ error: 'Invalid input.' }, { status: 400 })
  const { name, message, website } = parsed.data
  if (website && website.length > 0) return NextResponse.json({ success: true }) // honeypot

  const cleanName = stripUnsafe(name), cleanMsg = stripUnsafe(message)
  if (!cleanName || !cleanMsg)
    return NextResponse.json({ error: 'Message rejected.' }, { status: 400 })
  try {
    const entry = await addEntry({ name: cleanName, message: cleanMsg })
    await notifyOwner({ kind: 'Guestbook entry', name: cleanName, message: cleanMsg, at: Date.now(), url: 'https://ahmedyhussain.com/?app=guestbook' })
    return NextResponse.json({ success: true, entry })
  } catch (e) { console.error('[guestbook] POST failed', e); return NextResponse.json({ error: 'Could not save right now.' }, { status: 500 }) }
}

export async function DELETE(request: NextRequest) {
  const { searchParams } = new URL(request.url)

  // Rate-limit BEFORE the auth check so the admin key cannot be brute-forced.
  const ip = getClientIp(request.headers)
  if (!(await checkRateLimit(`guestbook-admin:${ip}`, 30)).allowed)
    return NextResponse.json({ error: 'Too many requests.' }, { status: 429 })

  // The key travels in a header, never the query string: query strings end up
  // in platform access logs, proxy logs and browser history.
  const key = adminKeyFrom(request.headers)
  const admin = process.env.GUESTBOOK_ADMIN_KEY
  if (!admin || !key || !secretMatches(key, admin))
    return NextResponse.json({ error: 'Unauthorized.' }, { status: 401 })

  // Bulk: DELETE /api/guestbook?trim=N  — keep only the N most recent entries
  const trim = searchParams.get('trim')
  if (trim !== null) {
    const n = parseInt(trim, 10)
    if (isNaN(n) || n < 0) return NextResponse.json({ error: 'trim must be a non-negative integer.' }, { status: 400 })
    const removed = await trimEntries(n)
    return NextResponse.json({ success: true, removed })
  }

  // Single: DELETE /api/guestbook?id=<uuid>
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'Missing id or trim parameter.' }, { status: 400 })
  await deleteEntry(id)
  return NextResponse.json({ success: true })
}
