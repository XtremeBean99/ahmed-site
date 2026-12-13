import { getRedis } from '@/lib/redis'

/**
 * Fixed-window rate limiter: 60 requests per hour per key by default; pass
 * `max` to set a different ceiling for a route.
 *
 * Primary store is Upstash Redis (INCR + EXPIRE), so limits survive
 * serverless cold starts and apply across concurrent instances. When the
 * Redis env vars are absent (local dev) or Redis errors, we fall back to
 * the old in-memory Map — best-effort limiting rather than a broken form.
 */
const WINDOW_S = 60 * 60
const WINDOW_MS = WINDOW_S * 1000
const MAX_REQUESTS = 60

interface Entry {
  count: number
  resetAt: number
}

const memoryStore = new Map<string, Entry>()

// Clean up expired in-memory entries periodically
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of memoryStore) {
    if (now > entry.resetAt) memoryStore.delete(key)
  }
}, 5 * 60 * 1000).unref?.()

function checkMemory(key: string, max: number): { allowed: boolean; remaining: number } {
  const now = Date.now()
  const entry = memoryStore.get(key)

  if (!entry || now > entry.resetAt) {
    memoryStore.set(key, { count: 1, resetAt: now + WINDOW_MS })
    return { allowed: true, remaining: max - 1 }
  }

  if (entry.count >= max) {
    return { allowed: false, remaining: 0 }
  }

  entry.count++
  return { allowed: true, remaining: max - entry.count }
}

export async function checkRateLimit(
  key: string,
  max: number = MAX_REQUESTS,
): Promise<{ allowed: boolean; remaining: number }> {
  const url = process.env.UPSTASH_REDIS_REST_URL ?? process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN ?? process.env.KV_REST_API_TOKEN
  if (url && token) {
    try {
      const redis = getRedis()
      const redisKey = `rl:${key}`
      const count = await redis.incr(redisKey)
      if (count === 1) await redis.expire(redisKey, WINDOW_S)
      return {
        allowed: count <= max,
        remaining: Math.max(0, max - count),
      }
    } catch {
      // Redis outage — degrade to per-instance limiting rather than 500ing
    }
  }
  return checkMemory(key, max)
}

/**
 * Names the owner lets post without a rate limit: exactly "Jaiyana", or anything
 * containing "Xtreme", in any case. Names are not verified, so anyone who types
 * one gets the exemption. Takes the raw, unvalidated body of a visitor POST;
 * never use it on an admin route, where the limit protects the key.
 */
export function hasUnlimitedName(body: unknown): boolean {
  const name = (body as { name?: unknown } | null | undefined)?.name
  if (typeof name !== 'string') return false
  const lower = name.trim().toLowerCase()
  return lower === 'jaiyana' || lower.includes('xtreme')
}

/**
 * Client IP for rate-limit keys. The LEFTMOST X-Forwarded-For hop is
 * client-supplied and spoofable; prefer Vercel's x-real-ip, then the
 * rightmost XFF hop (appended by the platform).
 */
export function getClientIp(headers: Headers): string {
  const real = headers.get('x-real-ip')
  if (real) return real.trim()
  const xff = headers.get('x-forwarded-for')
  if (xff) {
    const hops = xff.split(',').map((s) => s.trim()).filter(Boolean)
    if (hops.length > 0) return hops[hops.length - 1]
  }
  return 'unknown'
}
