// lib/seo.ts
// One metadata builder for every page, so og:url, canonical, og:image and
// the single brand suffix stay consistent. Titles passed in must NOT carry
// a "| SolarAtlas" suffix: the layout template adds it once.

import type { Metadata } from 'next'

export const SITE_URL = 'https://solaratlasusa.com'
export const OG_IMAGE = '/og-default.png'

interface PageMetaInput {
  title: string
  description: string
  path: string
  type?: 'website' | 'article'
  publishedTime?: string
  modifiedTime?: string
}

export function pageMetadata({
  title,
  description,
  path,
  type = 'website',
  publishedTime,
  modifiedTime,
}: PageMetaInput): Metadata {
  const fullTitle = `${title} | SolarAtlas`
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type,
      siteName: 'SolarAtlas',
      title: fullTitle,
      description,
      url: path,
      images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'SolarAtlas' }],
      ...(publishedTime ? { publishedTime } : {}),
      ...(modifiedTime ? { modifiedTime } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: [OG_IMAGE],
    },
  }
}

export function stripBrandSuffix(title: string): string {
  return title.replace(/\s*\|\s*SolarAtlas( Blog)?\s*$/, '')
}
