import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import BreadcrumbSchema from '@/components/BreadcrumbSchema'
import fs from 'fs'
import path from 'path'
import Link from 'next/link'

export const metadata: Metadata = pageMetadata({
  title: 'Solar Energy Blog',
  description: 'Solar guides on cost, cleaning, recycling, incentives and installation across the US, from the SolarAtlas dataset.',
  path: '/blog',
})

interface BlogPost {
  slug: string
  title: string
  excerpt: string
  content: string
  tags: string[]
  keyword: string
  date: string
  published: boolean
}

function getAllPosts(): BlogPost[] {
  const dir = path.join(process.cwd(), 'data', 'blog')
  if (!fs.existsSync(dir)) return []

  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json'))
  const posts = files
    .map(f => {
      try {
        const raw = fs.readFileSync(path.join(dir, f), 'utf8')
        return JSON.parse(raw) as BlogPost
      } catch {
        return null
      }
    })
    .filter((p): p is BlogPost => p !== null && p.published !== false)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())

  return posts
}

export default function BlogIndexPage() {
  const posts = getAllPosts()

  return (
    <div className="min-h-screen bg-slate-900 text-white px-6 py-16">
      <BreadcrumbSchema items={[{ name: 'SolarAtlas', path: '/' }, { name: 'Blog', path: '/blog' }]} />
      <div className="max-w-5xl mx-auto">
        <div className="text-sm text-slate-400 mb-8">
          <Link href="/" className="hover:text-white transition">SolarAtlas</Link>
          <span className="mx-2">/</span>
          <span className="text-white">Blog</span>
        </div>

        <h1 className="text-4xl font-black mb-3">Solar Energy Blog</h1>
        <p className="text-slate-400 mb-12">
          {posts.length} guides on solar cost, cleaning, recycling, incentives and installation, checked against the SolarAtlas dataset.
        </p>

        <div className="grid md:grid-cols-2 gap-6 mb-10">
          <Link href="/blog/solar-panel-recycling" className="bg-emerald-900/40 border border-emerald-700 rounded-2xl p-6 hover:border-emerald-500 transition">
            <div className="text-xs text-emerald-300 mb-2">Featured guide</div>
            <h2 className="text-xl font-bold mb-2">Solar Panel Recycling: Can Panels Be Recycled?</h2>
            <p className="text-slate-300 text-sm">The recycling process, what materials are recovered, and where to start near you.</p>
          </Link>
          <Link href="/blog/solar-panel-cleaning-guide" className="bg-emerald-900/40 border border-emerald-700 rounded-2xl p-6 hover:border-emerald-500 transition">
            <div className="text-xs text-emerald-300 mb-2">Featured guide</div>
            <h2 className="text-xl font-bold mb-2">Solar Panel Cleaning: How to Clean Solar Panels</h2>
            <p className="text-slate-300 text-sm">Safe cleaning steps, how often to clean, and how much output dirt really costs.</p>
          </Link>
          <Link href="/blog/solar-battery-guide" className="bg-emerald-900/40 border border-emerald-700 rounded-2xl p-6 hover:border-emerald-500 transition">
            <div className="text-xs text-emerald-300 mb-2">Featured guide</div>
            <h2 className="text-xl font-bold mb-2">Solar Battery Guide: Backup, Types and Cost</h2>
            <p className="text-slate-300 text-sm">LFP vs NMC types, backup sizing math, lifespan and installed cost factors.</p>
          </Link>
          <Link href="/blog/plug-in-solar-panels" className="bg-emerald-900/40 border border-emerald-700 rounded-2xl p-6 hover:border-emerald-500 transition">
            <div className="text-xs text-emerald-300 mb-2">Featured guide</div>
            <h2 className="text-xl font-bold mb-2">Plug-In Solar Panels: Are They Legal in the US?</h2>
            <p className="text-slate-300 text-sm">Which states allow balcony solar kits, watt limits and UL safety rules.</p>
          </Link>
        </div>

        {posts.length === 0 ? (
          <p className="text-slate-400">No posts published yet. Check back soon.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-6">
            {posts.map(post => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-emerald-600 rounded-2xl p-6 transition group"
              >
                <div className="text-xs text-slate-400 mb-3">{post.date}</div>
                <h2 className="text-xl font-bold mb-2 group-hover:text-emerald-400 transition">
                  {post.title}
                </h2>
                <p className="text-slate-300 text-sm leading-relaxed mb-4">{post.excerpt}</p>
                <div className="flex flex-wrap gap-2">
                  {(post.tags || []).slice(0, 3).map(tag => (
                    <span key={tag} className="text-xs bg-slate-700 text-emerald-400 px-2 py-1 rounded-full">
                      {tag}
                    </span>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
