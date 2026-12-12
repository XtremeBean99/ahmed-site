import type { MetadataRoute } from 'next'
import { RECIPES, isWritten } from '@/lib/recipes/recipes'

const base = 'https://ahmedyhussain.com'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: base, lastModified: new Date(), changeFrequency: 'monthly', priority: 1 },
    { url: `${base}/catan`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    { url: `${base}/recipes`, lastModified: new Date(), changeFrequency: 'monthly', priority: 0.8 },
    ...RECIPES.filter(isWritten).map((r) => ({ url: `${base}/recipes/${r.slug}`, changeFrequency: 'yearly' as const, priority: 0.6 })),
  ]
}
