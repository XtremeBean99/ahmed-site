import { getRedis } from '@/lib/redis'
import { RECIPES } from '@/lib/recipes/recipes'

export interface RecipeComment { id: string; name: string; message: string; at: number }
export interface LatestComment extends RecipeComment { recipe: string }

/** One sorted set per recipe, scored by time, holding the newest 200. */
const key = (recipe: string) => `recipes:comments:${recipe}`
const MAX_STORED = 200

/** How many the forum shows, and how long one server instance reuses them: a read is a command per recipe. */
const LATEST = 20
const LATEST_FOR_MS = 30_000
// On globalThis because Next bundles the page and the API route apart: a plain variable would be two caches,
// and posting would not clear the one the forum reads.
const cache = globalThis as { recipeCommentsLatest?: { at: number; comments: LatestComment[] } }

export async function addComment(recipe: string, input: { name: string; message: string }): Promise<RecipeComment> {
  const redis = getRedis()
  const comment: RecipeComment = { id: crypto.randomUUID(), name: input.name, message: input.message, at: Date.now() }
  await redis.zadd(key(recipe), { score: comment.at, member: JSON.stringify(comment) })
  const count = await redis.zcard(key(recipe))
  if (count > MAX_STORED) await redis.zremrangebyrank(key(recipe), 0, count - MAX_STORED - 1)
  delete cache.recipeCommentsLatest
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
  delete cache.recipeCommentsLatest
  return true
}

/** The newest comments across every recipe, for the forum. Another instance may be up to 30 seconds behind. */
export async function listLatestComments(): Promise<LatestComment[]> {
  const latest = cache.recipeCommentsLatest
  if (latest && Date.now() - latest.at < LATEST_FOR_MS) return latest.comments
  const read = getRedis().pipeline()
  for (const r of RECIPES) read.zrange(key(r.slug), 0, LATEST - 1, { rev: true })
  const lists = await read.exec<RecipeComment[][]>()
  const comments = lists
    .flatMap((list, i) => list.map((c) => ({ ...c, recipe: RECIPES[i].slug })))
    .sort((a, b) => b.at - a.at)
    .slice(0, LATEST)
  cache.recipeCommentsLatest = { at: Date.now(), comments }
  return comments
}
