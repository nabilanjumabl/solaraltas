// Generates sitemap.xml at build time.
// lastmod strategy (honest dates only, nothing faked per page):
// - blog posts: each post's own publish date from its JSON record
// - data pages (home, hubs, city, state, compare): the date the underlying
//   dataset was last recomputed (Batch 1 data truth, 20 Dec 2026). Update
//   DATA_LAST_UPDATED whenever scripts/recompute-data.mjs changes figures.

import { MetadataRoute } from 'next'
import fs from 'fs'
import path from 'path'
import { allCities, allStates, getAllCompareSlugs } from '@/lib/data'

const BASE_URL = 'https://solaratlasusa.com'
const DATA_LAST_UPDATED = new Date('2026-12-20')

function getBlogEntries(): { slug: string; date: string }[] {
  const dir = path.join(process.cwd(), 'data', 'blog')
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir)
    .filter(f => f.endsWith('.json'))
    .map(f => {
      try {
        const post = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))
        return { slug: post.slug as string, date: (post.modified || post.date) as string }
      } catch {
        return null
      }
    })
    .filter((e): e is { slug: string; date: string } => !!e?.slug)
}

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages: MetadataRoute.Sitemap = [
    { url: BASE_URL, lastModified: DATA_LAST_UPDATED, priority: 1.0 },
    { url: `${BASE_URL}/about`, lastModified: DATA_LAST_UPDATED, priority: 0.5 },
    { url: `${BASE_URL}/privacy`, lastModified: DATA_LAST_UPDATED, priority: 0.3 },
    { url: `${BASE_URL}/terms`, lastModified: DATA_LAST_UPDATED, priority: 0.3 },
    { url: `${BASE_URL}/states`, lastModified: DATA_LAST_UPDATED, priority: 0.8 },
    { url: `${BASE_URL}/cities`, lastModified: DATA_LAST_UPDATED, priority: 0.8 },
    { url: `${BASE_URL}/compare`, lastModified: DATA_LAST_UPDATED, priority: 0.7 },
    { url: `${BASE_URL}/blog`, lastModified: DATA_LAST_UPDATED, priority: 0.6 },
  ]

  const statePages: MetadataRoute.Sitemap = allStates.map(state => ({
    url: `${BASE_URL}/solar/${state.slug}`,
    lastModified: DATA_LAST_UPDATED,
    priority: 0.8,
  }))

  const cityPages: MetadataRoute.Sitemap = allCities.map(city => ({
    url: `${BASE_URL}/solar/${city.stateSlug}/${city.slug}`,
    lastModified: DATA_LAST_UPDATED,
    priority: city.solarScore >= 85 ? 0.9 : 0.7,
  }))

  const comparePages: MetadataRoute.Sitemap = getAllCompareSlugs().map(p => ({
    url: `${BASE_URL}/compare/${p.slug}`,
    lastModified: DATA_LAST_UPDATED,
    priority: 0.6,
  }))

  const blogPages: MetadataRoute.Sitemap = getBlogEntries().map(entry => ({
    url: `${BASE_URL}/blog/${entry.slug}`,
    lastModified: entry.date ? new Date(entry.date) : DATA_LAST_UPDATED,
    priority: 0.5,
  }))

  return [...staticPages, ...statePages, ...cityPages, ...comparePages, ...blogPages]
}
