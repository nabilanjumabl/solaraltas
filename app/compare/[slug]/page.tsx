import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import compareDetails from '@/public/data/compare-details.json'
import cityDetails from '@/public/data/city-details.json'
import { getAllCompareSlugs, FEATURED_COMPARE_PAIRS } from '@/lib/data'
import { pageMetadata } from '@/lib/seo'
import ComparePageClient from './ComparePageClient'

const SITE_URL = 'https://solaratlasusa.com'

// ─── Static generation for all 190 real comparisons ────────────────────────
export async function generateStaticParams() {
  return getAllCompareSlugs()
}

type ComparePageParams = Promise<{ slug: string }>

// Existing pairs come from compare-details.json. Featured homepage pairs
// (Austin vs Dallas, Miami vs Orlando, Los Angeles vs San Diego) are built
// from the same canonical city records, so their numbers match city pages.
function getPair(slug: string) {
  const existing = (compareDetails as Record<string, any>)[slug]
  if (existing) return existing
  const featured = FEATURED_COMPARE_PAIRS.find(f => f.slug === slug)
  if (!featured) return undefined
  const cityA = (cityDetails as Record<string, any>)[featured.aKey]
  const cityB = (cityDetails as Record<string, any>)[featured.bKey]
  if (!cityA || !cityB) return undefined
  return { cityA, cityB }
}

export async function generateMetadata(
  { params }: { params: ComparePageParams }
): Promise<Metadata> {
  const { slug } = await params
  const pair = getPair(slug)

  if (!pair) {
    return { title: 'Comparison Not Found' }
  }

  const { cityA, cityB } = pair
  return pageMetadata({
    title: `${cityA.name} vs ${cityB.name} Solar Comparison`,
    description: `${cityA.name} (${cityA.solarScore}/100) vs ${cityB.name} (${cityB.solarScore}/100). Full savings, payback and incentives comparison.`,
    path: `/compare/${slug}`,
  })
}

// Ties score for neither city, matching the client table. The overall
// result can itself be a tie.
function computeWinner(a: any, b: any) {
  let aScore = 0, bScore = 0
  const award = (points: number, aValue: number, bValue: number, lowerWins = false) => {
    if (aValue === bValue) return
    const aWins = lowerWins ? aValue < bValue : aValue > bValue
    if (aWins) aScore += points; else bScore += points
  }
  award(2, a.solarScore, b.solarScore)
  award(2, a.annualSavings, b.annualSavings)
  award(2, a.paybackYears, b.paybackYears, true)
  award(1, a.peakSunHours, b.peakSunHours)
  award(1, a.cloudyDaysPerYear, b.cloudyDaysPerYear, true)
  return aScore === bScore ? null : aScore > bScore ? a : b
}

function buildFaqItems(cityA: any, cityB: any) {
  const winner = computeWinner(cityA, cityB)
  const loser = winner ? (winner.name === cityA.name ? cityB : cityA) : null
  const savingsDiff = Math.abs(cityA.savings25Year - cityB.savings25Year)
  const savingsLeader = cityA.savings25Year === cityB.savings25Year ? null : cityA.savings25Year > cityB.savings25Year ? cityA : cityB
  return [
    {
      q: `Which city is better for solar, ${cityA.name} or ${cityB.name}?`,
      a: winner && loser
        ? `${winner.name} comes out ahead overall, scoring ${winner.solarScore}/100 against ${loser.solarScore}/100, saving an estimated $${winner.annualSavings.toLocaleString()}/year against $${loser.annualSavings.toLocaleString()}/year, with payback of ${winner.paybackYears} years against ${loser.paybackYears} years. Rows where the two cities are equal are shown as ties and score for neither city.`
        : `It is a tie overall. ${cityA.name} scores ${cityA.solarScore}/100 and ${cityB.name} scores ${cityB.solarScore}/100, with estimated savings of $${cityA.annualSavings.toLocaleString()}/year and $${cityB.annualSavings.toLocaleString()}/year and payback of ${cityA.paybackYears} and ${cityB.paybackYears} years. Your roof, shade and electricity rate decide it.`,
    },
    {
      q: `How do 25-year savings compare in ${cityA.name} and ${cityB.name}?`,
      a: savingsLeader
        ? `${savingsLeader.name} saves an estimated $${savingsLeader.savings25Year.toLocaleString()} over 25 years, $${savingsDiff.toLocaleString()} more than the other city in this comparison. These are estimates for a 4 kW system at current prices, before any change in electricity rates.`
        : `Both cities save the same estimated $${cityA.savings25Year.toLocaleString()} over 25 years for a 4 kW system at current prices.`,
    },
    {
      q: `Are both ${cityA.name} and ${cityB.name} worth considering for solar?`,
      a: `${cityA.name} scores ${cityA.solarScore}/100 with a ${cityA.paybackYears}-year payback, and ${cityB.name} scores ${cityB.solarScore}/100 with a ${cityB.paybackYears}-year payback. Either can work if you plan to stay long enough to pass payback and the written quote price is right.`,
    },
    {
      q: `What if I'm moving between these cities?`,
      a: `Solar panels don't move with you. Payback is ${cityA.paybackYears} years in ${cityA.name} and ${cityB.paybackYears} years in ${cityB.name}, so you need roughly that long of ownership for the system to pay for itself from bill savings alone.`,
    },
  ]
}

export default async function ComparePage(
  { params }: { params: ComparePageParams }
) {
  const { slug } = await params
  const pair = getPair(slug)

  // No silent fallback to Phoenix vs Austin — unknown pairs 404 properly
  if (!pair) {
    notFound()
  }

  const { cityA, cityB } = pair
  const faqItems = buildFaqItems(cityA, cityB)

  // Real related comparisons — any other pair sharing one of these two cities
  const relatedComparisons = Object.entries(compareDetails as Record<string, any>)
    .filter(([key, p]) =>
      key !== slug &&
      (p.cityA.slug === cityA.slug || p.cityB.slug === cityA.slug || p.cityA.slug === cityB.slug || p.cityB.slug === cityB.slug)
    )
    .slice(0, 4)
    .map(([key, p]) => ({ slug: key, nameA: p.cityA.name, nameB: p.cityB.name }))


  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'SolarAtlas', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: 'Compare', item: `${SITE_URL}/compare` },
      { '@type': 'ListItem', position: 3, name: `${cityA.name} vs ${cityB.name}`, item: `${SITE_URL}/compare/${slug}` },
    ],
  }

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <ComparePageClient cityA={cityA} cityB={cityB} faqItems={faqItems} relatedComparisons={relatedComparisons} />
    </>
  )
}
