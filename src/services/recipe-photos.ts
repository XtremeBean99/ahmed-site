import { getRedis } from '@/lib/redis'

/**
 * Visitors' photos of their cooking. Each is one Redis string of base64 webp, so nothing but the existing
 * database is needed. A sorted set by time keeps the newest MAX_PHOTOS, which bounds the space they take.
 */
export interface CommentPhoto { id: string; width: number; height: number }

const key = (id: string) => `recipes:photo:${id}`
const INDEX = 'recipes:photos'
/** 300 at no more than 270 KB each (about 200 KB of picture as base64) is 80 MB at the very worst. */
const MAX_PHOTOS = 300
const MAX_BYTES = 200_000
/** Tried in order until one fits: most photos fit at the first. */
const SIZES = [[1200, 74], [1000, 64], [800, 54], [640, 40]] as const

export const PHOTO_ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/

/**
 * The visitor's bytes are never stored or served. They are decoded and drawn again as webp, which drops the
 * location and everything else a phone writes into a photo, and anything hidden in the file. Null if it is not
 * a picture we take.
 */
export async function cleanPhoto(bytes: Buffer): Promise<{ data: Buffer; width: number; height: number } | null> {
  const sharp = (await import('sharp')).default
  try {
    const open = () => sharp(bytes, { limitInputPixels: 40_000_000 })
    if (!['jpeg', 'png', 'webp'].includes((await open().metadata()).format ?? '')) return null
    for (const [side, quality] of SIZES) {
      // rotate() turns the picture the way the phone was held before that note is dropped.
      const { data, info } = await open().rotate().resize(side, side, { fit: 'inside', withoutEnlargement: true }).webp({ quality }).toBuffer({ resolveWithObject: true })
      if (data.length <= MAX_BYTES) return { data, width: info.width, height: info.height }
    }
    return null
  } catch {
    return null
  }
}

export async function savePhoto(photo: { data: Buffer; width: number; height: number }): Promise<CommentPhoto> {
  const redis = getRedis()
  const id = crypto.randomUUID()
  await redis.set(key(id), photo.data.toString('base64'))
  await redis.zadd(INDEX, { score: Date.now(), member: id })
  const extra = (await redis.zcard(INDEX)) - MAX_PHOTOS
  if (extra > 0) await deletePhotos(await redis.zrange<string[]>(INDEX, 0, extra - 1))
  return { id, width: photo.width, height: photo.height }
}

export async function readPhoto(id: string): Promise<Buffer | null> {
  const data = await getRedis().get<string>(key(id))
  return data ? Buffer.from(data, 'base64') : null
}

export async function deletePhotos(ids: string[]): Promise<void> {
  if (ids.length === 0) return
  const redis = getRedis()
  await redis.del(...ids.map(key))
  await redis.zrem(INDEX, ...ids)
}
