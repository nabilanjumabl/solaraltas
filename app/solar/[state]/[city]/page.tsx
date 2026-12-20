import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import cityDetails from '@/public/data/city-details.json'
import { getAllCitySlugs, allCities, getCityScoreStanding, EXPLORE_CITY_KEYS } from '@/lib/data'
import CityPageClient from './CityPageClient'
import { pageMetadata, stripBrandSuffix } from '@/lib/seo'

const SITE_URL = 'https://solaratlasusa.com'

// ─── Static generation for all 318 cities ─────────────────────────────
export async function generateStaticParams() {
  return getAllCitySlugs()
}

type CityPageParams = Promise<{ state: string; city: string }>

export async function generateMetadata(
  { params }: { params: CityPageParams }
): Promise<Metadata> {
  const { state, city: citySlug } = await params
  const key = `${state}/${citySlug}`
  const city = (cityDetails as Record<string, any>)[key]

  if (!city) {
    return { title: 'City Not Found' }
  }

  const fullTitle = `Solar Panels in ${city.name}, ${city.stateAbbr}: Cost, Savings & Payback`
  return pageMetadata({
    title: fullTitle.length <= 58 ? fullTitle : `Solar Panels in ${city.name}, ${city.stateAbbr}: Cost & Savings`,
    description: `Solar panels in ${city.name}, ${city.stateAbbr} save about $${city.annualSavings.toLocaleString()}/year on a 4 kW system, with a ${city.paybackYears}-year payback and ${city.peakSunHours} peak sun hours a day. See cost and savings.`,
    path: `/solar/${state}/${citySlug}`,
  })
}


// Data-driven intro for every city, built only from that city's dataset
// fields. No invented local claims: sun, savings, payback, net cost and the
// verified state incentive are the whole story, plus what the visitor
// should check on their own roof.
function buildIntro(city: any, standingLabel: string) {
  const incentive = city.stateIncentives > 0
    ? `after a verified $${city.stateIncentives.toLocaleString()} ${city.state} state incentive`
    : `with no verified statewide ${city.state} incentive included`
  const paybackNote = city.paybackYears <= 13
    ? 'That payback is among the faster quarter of the cities we track.'
    : city.paybackYears >= 19.3
      ? 'That payback is among the slower quarter of the cities we track, so the quote price matters a lot here.'
      : 'That payback sits near the middle of the cities we track.'
  return `Solar panels in ${city.name}, ${city.state} get about ${city.peakSunHours} peak sun hours a day, a ${city.solarScore}/100 score and ${standingLabel}. A typical 4 kW system here costs about $${city.netCost.toLocaleString()} ${incentive}, saves an estimated $${city.annualSavings.toLocaleString()} a year at local electricity prices, and pays back in about ${city.paybackYears} years. ${paybackNote} Your roof, shade and actual electricity rate decide whether these averages hold for your home.`
}

// Nearby cards are completed from the canonical city dataset, so no card
// ever renders a blank score or savings figure.
function enrichNearby(city: any) {
  const seen = new Set<string>()
  const nearby = (city.nearByCities || [])
    .map((n: any) => allCities.find(c => c.stateSlug === n.stateSlug && c.slug === n.slug))
    .filter((c: any) => c && !seen.has(`${c.stateSlug}/${c.slug}`) && seen.add(`${c.stateSlug}/${c.slug}`))
    .map((c: any) => ({ name: c.name, slug: c.slug, stateSlug: c.stateSlug, solarScore: c.solarScore, annualSavings: c.annualSavings }))
  if (nearby.length < 5) {
    for (const c of allCities.filter(c => c.stateSlug === city.stateSlug && c.slug !== city.slug)) {
      if (nearby.length >= 5) break
      if (!seen.has(`${c.stateSlug}/${c.slug}`)) {
        seen.add(`${c.stateSlug}/${c.slug}`)
        nearby.push({ name: c.name, slug: c.slug, stateSlug: c.stateSlug, solarScore: c.solarScore, annualSavings: c.annualSavings })
      }
    }
  }
  return nearby.slice(0, 5)
}

// Same FAQ logic the client component renders — computed once here so it can
// also power the FAQPage schema, instead of being duplicated in two places.
function buildFaqItems(city: any) {
  return [
    {
      q: `Is solar worth it in ${city.name}?`,
      a: `Yes — ${city.name} scores ${city.solarScore}/100 with ${city.peakSunHours} peak sun hours/day. At $0.${Math.round(city.avgElectricRate * 100)} per kWh and $${city.annualSavings}/year average savings, most homeowners break even in ${city.paybackYears} years.`,
    },
    {
      q: `How much does a solar system cost in ${city.name}?`,
      a: `A 4 kW system in ${city.name} costs ~$12,000 gross at our national assumption of $3,000 per kW. The federal Residential Clean Energy Credit ended for property placed in service after 31 December 2025, so no federal credit is included. After $${city.stateIncentives.toLocaleString()} in verified ${city.state} incentives, your net cost is ~$${city.netCost.toLocaleString()}.`,
    },
    {
      q: `What's the payback period in ${city.name}?`,
      a: `Based on current electricity rates ($0.${Math.round(city.avgElectricRate * 100)}/kWh) and ${city.peakSunHours} sun hours, a standard 4 kW system pays back in ${city.paybackYears} years.`,
    },
    {
      q: `How do I choose a solar installer in ${city.name}?`,
      a: `Get at least three written quotes for the same system size and compare total price, equipment, warranty terms and who handles permits and interconnection. Check that the installer is licensed and insured in ${city.state}, and confirm the company is still operating before you sign. SolarAtlas does not rank or recommend installers.`,
    },
    {
      q: `Does ${city.name} have good net metering?`,
      a: `${city.state} has a rated net metering policy. Excess energy you export earns retail-rate credits on your bill, directly reducing your payback period.`,
    },
    {
      q: `What system size do most ${city.name} homeowners install?`,
      a: `Most ${city.name} homeowners with average usage install 5–7 kW. At ${city.peakSunHours} sun hours, a 6 kW system produces ~${Math.round(city.peakSunHours * 6 * 365).toLocaleString()} kWh/year.`,
    },
  ]
}

export default async function CityPage(
  { params }: { params: CityPageParams }
) {
  const { state, city: citySlug } = await params
  const key = `${state}/${citySlug}`
  const city = (cityDetails as Record<string, any>)[key]

  if (!city) {
    notFound()
  }

  const faqItems = buildFaqItems(city)
  const standing = getCityScoreStanding(city.solarScore)
  const enrichedCity = {
    ...city,
    nearByCities: enrichNearby(city),
    intro: buildIntro(city, standing.label),
    standingLabel: standing.label,
    exploreCity: (() => {
      const key = EXPLORE_CITY_KEYS.find(k => k.startsWith(`${state}/`) && k !== `${state}/${citySlug}`)
      const found = key ? allCities.find(c => `${c.stateSlug}/${c.slug}` === key) : undefined
      return found ? { name: found.name, slug: found.slug, stateSlug: found.stateSlug, abbr: found.abbr, solarScore: found.solarScore, annualSavings: found.annualSavings } : null
    })(),
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'SolarAtlas', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: city.state, item: `${SITE_URL}/solar/${state}` },
      { '@type': 'ListItem', position: 3, name: city.name, item: `${SITE_URL}/solar/${state}/${citySlug}` },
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
      <CityPageClient city={enrichedCity} faqItems={faqItems} />
    </>
  )
}
