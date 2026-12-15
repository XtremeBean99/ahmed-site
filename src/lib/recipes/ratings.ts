/** The average of the comments that gave stars, to one decimal, or null when none did. */
export function ratingSummary(comments: { rating?: number }[]): { average: number; count: number } | null {
  const given = comments.flatMap((c) => c.rating ?? [])
  if (given.length === 0) return null
  return { average: Math.round((given.reduce((a, b) => a + b, 0) / given.length) * 10) / 10, count: given.length }
}

/** Where a comment's photo is served. */
export const commentPhotoSrc = (id: string) => `/api/recipe-comments/photo?id=${id}`
