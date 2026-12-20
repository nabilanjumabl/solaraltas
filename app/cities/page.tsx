import type { Metadata } from 'next'
import { pageMetadata } from '@/lib/seo'
import BreadcrumbSchema from '@/components/BreadcrumbSchema'
import Link from 'next/link'
import { allCities, allStates, getExploreCities } from '@/lib/data'

export const metadata: Metadata = pageMetadata({
  title: 'Solar Potential by City: 318 US Cities',
  description: 'Browse solar potential data for 318 US cities across all 50 states: savings, payback period, sun hours, and more.',
  path: '/cities',
})

export default function CitiesIndexPage() {
  const stateOrder = [...allStates].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="min-h-screen bg-slate-900 text-white px-6 py-16">
      <BreadcrumbSchema items={[{ name: 'SolarAtlas', path: '/' }, { name: 'All Cities', path: '/cities' }]} />
      <div className="max-w-6xl mx-auto">
        <div className="text-sm text-slate-400 mb-8">
          <Link href="/" className="hover:text-white transition">SolarAtlas</Link>
          <span className="mx-2">/</span>
          <span className="text-white">All Cities</span>
        </div>

        <h1 className="text-4xl font-black mb-3">Solar Potential by City</h1>
        <p className="text-slate-400 mb-8">{allCities.length} cities analyzed across all 50 states.</p>

        <section className="mb-12 bg-slate-800 border border-slate-700 rounded-2xl p-6">
          <h2 className="text-xl font-bold mb-2">More Cities to Explore</h2>
          <p className="text-sm text-slate-400 mb-4">Start with one of these city guides, then browse every city by state below.</p>
          <div className="flex flex-wrap gap-2">
            {getExploreCities().map(c => (
              <Link key={`${c.stateSlug}-${c.slug}`} href={`/solar/${c.stateSlug}/${c.slug}`} className="text-sm bg-slate-700 hover:bg-slate-600 border border-slate-600 hover:border-emerald-500 rounded-lg px-3 py-1.5 transition hover:text-emerald-400">
                Solar in {c.name}, {c.abbr} <span className="text-slate-400 text-xs">{c.solarScore}/100 · ${c.annualSavings.toLocaleString()}/yr</span>
              </Link>
            ))}
          </div>
        </section>

        <div className="space-y-10">
          {stateOrder.map(state => {
            const cities = allCities
              .filter(c => c.stateSlug === state.slug)
              .sort((a, b) => b.solarScore - a.solarScore)

            if (cities.length === 0) return null

            return (
              <div key={state.slug}>
                <Link
                  href={`/solar/${state.slug}`}
                  className="text-lg font-bold mb-3 inline-flex items-center gap-2 hover:text-emerald-400 transition"
                >
                  {state.name}
                  <span className="text-xs text-slate-500 font-normal">({cities.length})</span>
                </Link>
                <div className="flex flex-wrap gap-2 mt-3">
                  {cities.map(c => (
                    <Link
                      key={c.slug}
                      href={`/solar/${c.stateSlug}/${c.slug}`}
                      className="text-sm bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-emerald-600 rounded-lg px-3 py-1.5 transition hover:text-emerald-400"
                    >
                      {c.name} <span className="text-slate-500 text-xs">{c.solarScore}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
