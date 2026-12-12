import { getRedis } from '@/lib/redis'

export interface RecipeComment { id: string; name: string; message: string; at: number }

/** One sorted set per recipe, scored by time, holding the newest 200. */
const key = (recipe: string) => `recipes:comments:${recipe}`
const MAX_STORED = 200

export async function addComment(recipe: string, input: { name: string; message: string }): Promise<RecipeComment> {
  const redis = getRedis()
  const comment: RecipeComment = { id: crypto.randomUUID(), name: input.name, message: input.message, at: Date.now() }
  await redis.zadd(key(recipe), { score: comment.at, member: JSON.stringify(comment) })
  const count = await redis.zcard(key(recipe))
  if (count > MAX_STORED) await redis.zremrangebyrank(key(recipe), 0, count - MAX_STORED - 1)
  return comment
}

// @upstash/redis deserializes members itself: they come back as objects.
export async function listComments(recipe: string): Promise<RecipeComment[]> {
  return getRedis().zrange<RecipeComment[]>(key(recipe), 0, MAX_STORED - 1, { rev: true })
}

export async function deleteComment(recipe: string, id: string): Promise<boolean> {
  const comment = (await listComments(recipe)).find((c) => c.id === id)
  if (!comment) return false
  await getRedis().zrem(key(recipe), JSON.stringify(comment))
  return true
}
