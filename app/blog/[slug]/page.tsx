import type { Metadata } from 'next'
import fs from 'fs'
import path from 'path'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import sanitizeHtml from 'sanitize-html'
import { pageMetadata } from '@/lib/seo'
import { allCities, allStates } from '@/lib/data'

interface BlogPost {
  slug: string
  title: string
  excerpt: string
  content: string
  tags: string[]
  keyword: string
  date: string
  published: boolean
  modified?: string
  author?: string
  source?: string
  faqs?: { q: string; a: string }[]
}

const SITE_URL = 'https://solaratlasusa.com'

function getAllPosts(): BlogPost[] {
  const dir = path.join(process.cwd(), 'data', 'blog')
  if (!fs.existsSync(dir)) return []
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
  return files
    .map(f => {
      try {
        return JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as BlogPost
      } catch {
        return null
      }
    })
    .filter((p): p is BlogPost => p !== null)
}

function getPostBySlug(slug: string): BlogPost | undefined {
  return getAllPosts().find(p => p.slug === slug)
}

// Only allow a safe, known subset of tags/attributes — defense in depth
// against anything unexpected coming out of the AI generation pipeline.
function sanitizeContent(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: ['h2', 'h3', 'p', 'ul', 'ol', 'li', 'strong', 'em', 'br', 'a', 'table', 'thead', 'tbody', 'tr', 'th', 'td'],
    allowedAttributes: {
      a: ['href', 'rel', 'target'],
    },
    allowedSchemes: ['http', 'https', 'mailto'],
    transformTags: {
      a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }),
    },
  })
}


const STOP = new Set(['solar','panels','panel','guide','homeowners','american','2026','your','with','for','the','and','how','what','cost','energy'])
function tokens(p: BlogPost): Set<string> {
  return new Set(`${p.title} ${p.keyword || ''} ${(p.tags || []).join(' ')}`.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !STOP.has(w)))
}
function relatedPosts(post: BlogPost, all: BlogPost[]): BlogPost[] {
  const mine = tokens(post)
  return all.filter(p => p.slug !== post.slug)
    .map(p => {
      const theirs = tokens(p)
      let score = 0
      mine.forEach(w => { if (theirs.has(w)) score += 1 })
      ;(post.tags || []).forEach(t => { if ((p.tags || []).includes(t)) score += 2 })
      return { p, score }
    })
    .filter(x => x.score > 0)
    .sort((a, b) => b.score - a.score || b.p.date.localeCompare(a.p.date))
    .slice(0, 4).map(x => x.p)
}
function areaLinks(post: BlogPost): { label: string; href: string }[] {
  const hay = `${post.title} ${post.keyword || ''} ${post.slug.replace(/-/g, ' ')}`.toLowerCase()
  const links: { label: string; href: string }[] = []
  const city = allCities.find(c => hay.includes(c.name.toLowerCase()) && hay.includes(c.state.toLowerCase()))
    || allCities.find(c => c.name.length > 4 && hay.includes(c.name.toLowerCase()))
  const state = allStates.find(st => hay.includes(st.name.toLowerCase()))
  if (city) links.push({ label: `Solar in ${city.name}, ${city.abbr}`, href: `/solar/${city.stateSlug}/${city.slug}` })
  if (state) {
    links.push({ label: `Solar in ${state.name}`, href: `/solar/${state.slug}` })
    allCities.filter(c => c.stateSlug === state.slug && c.slug !== city?.slug)
      .sort((a, b) => b.solarScore - a.solarScore).slice(0, 2)
      .forEach(c => links.push({ label: `Solar in ${c.name}, ${c.abbr}`, href: `/solar/${c.stateSlug}/${c.slug}` }))
  }
  if (links.length === 0) {
    links.push({ label: 'Solar savings by city', href: '/cities' })
    links.push({ label: 'Solar savings by state', href: '/states' })
    links.push({ label: 'Solar in Phoenix, AZ', href: '/solar/arizona/phoenix' })
  }
  return links.slice(0, 4)
}

export async function generateStaticParams() {
  return getAllPosts().map(p => ({ slug: p.slug }))
}

type BlogPostParams = Promise<{ slug: string }>

export async function generateMetadata(
  { params }: { params: BlogPostParams }
): Promise<Metadata> {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) return { title: 'Post Not Found' }
  return pageMetadata({
    title: post.title,
    description: post.excerpt,
    path: `/blog/${slug}`,
    type: 'article',
    publishedTime: post.date,
    modifiedTime: post.modified || post.date,
  })
}

export default async function BlogPostPage(
  { params }: { params: BlogPostParams }
) {
  const { slug } = await params
  const post = getPostBySlug(slug)

  if (!post) {
    notFound()
  }

  const safeContent = sanitizeContent(post.content)

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'SolarAtlas', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${SITE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE_URL}/blog/${slug}` },
    ],
  }

  const blogPostingSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    datePublished: post.date,
    dateModified: post.modified || post.date,
    author: { '@type': 'Organization', name: post.author || 'SolarAtlas' },
    publisher: { '@type': 'Organization', name: 'SolarAtlas' },
    mainEntityOfPage: { '@type': 'WebPage', '@id': `${SITE_URL}/blog/${slug}` },
  }


  const faqSchema = post.faqs && post.faqs.length > 0 ? {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: post.faqs.map(f => ({
      '@type': 'Question', name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  } : null
  const related = relatedPosts(post, getAllPosts())
  const areas = areaLinks(post)

  return (
    <div className="min-h-screen bg-slate-900 text-white px-6 py-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPostingSchema) }} />
      {faqSchema && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />}

      <article className="max-w-3xl mx-auto">
        <div className="text-sm text-slate-400 mb-8">
          <Link href="/" className="hover:text-white transition">SolarAtlas</Link>
          <span className="mx-2">/</span>
          <Link href="/blog" className="hover:text-white transition">Blog</Link>
          <span className="mx-2">/</span>
          <span className="text-white">{post.title}</span>
        </div>

        <div className="text-sm text-slate-400 mb-4">By {post.author || 'SolarAtlas'} · Published {post.date} · Updated {post.modified || post.date}{post.source ? ` · Sources: ${post.source}` : ''}</div>
        <h1 className="text-4xl font-black mb-6 leading-tight">{post.title}</h1>

        <div className="flex flex-wrap gap-2 mb-10">
          {(post.tags || []).map(tag => (
            <span key={tag} className="text-xs bg-slate-800 border border-slate-700 text-emerald-400 px-3 py-1 rounded-full">
              {tag}
            </span>
          ))}
        </div>

        <div
          className="prose prose-invert prose-emerald max-w-none text-slate-300 leading-relaxed [&_h2]:text-2xl [&_h2]:font-bold [&_h2]:text-white [&_h2]:mt-8 [&_h2]:mb-4 [&_p]:mb-4 [&_a]:text-emerald-400 [&_a]:font-semibold [&_table]:w-full [&_table]:text-sm [&_table]:border-collapse [&_table]:my-6 [&_th]:text-left [&_th]:text-white [&_th]:border [&_th]:border-slate-700 [&_th]:bg-slate-800 [&_th]:px-3 [&_th]:py-2 [&_td]:border [&_td]:border-slate-700 [&_td]:px-3 [&_td]:py-2 [&_td]:align-top"
          dangerouslySetInnerHTML={{ __html: safeContent }}
        />


        {post.faqs && post.faqs.length > 0 && (
          <section className="mt-14">
            <h2 className="text-2xl font-bold text-white mb-5">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {post.faqs.map((f, i) => (
                <details key={i} className="border border-slate-700 rounded-xl overflow-hidden">
                  <summary className="px-5 py-4 font-semibold cursor-pointer hover:bg-slate-800 transition list-none">{f.q}</summary>
                  <div className="px-5 pb-5 text-slate-300 text-sm leading-relaxed">{f.a}</div>
                </details>
              ))}
            </div>
          </section>
        )}

        <section className="mt-14 bg-slate-800 border border-slate-700 rounded-2xl p-6">
          <h2 className="text-xl font-bold text-white mb-3">Solar Where You Live</h2>
          <div className="flex flex-wrap gap-2">
            {areas.map(a => (
              <Link key={a.href} href={a.href} className="text-sm bg-slate-700 hover:bg-slate-600 text-emerald-300 px-3 py-1.5 rounded-full transition">{a.label}</Link>
            ))}
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="text-2xl font-bold text-white mb-5">Related Guides</h2>
            <div className="grid md:grid-cols-2 gap-4">
              {related.map(r => (
                <Link key={r.slug} href={`/blog/${r.slug}`} className="bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-emerald-600 rounded-2xl p-5 transition">
                  <div className="font-bold mb-1">{r.title}</div>
                  <div className="text-sm text-slate-400">{r.excerpt}</div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <div className="mt-16 pt-8 border-t border-slate-800 flex items-center justify-between">
          <Link href="/blog" className="text-emerald-400 hover:text-emerald-300 transition text-sm font-semibold">
            ← Back to all posts
          </Link>
          <Link
            href="/cities"
            className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-sm font-bold transition"
          >
            Check Your City&apos;s Solar Score
          </Link>
        </div>
      </article>
    </div>
  )
}
