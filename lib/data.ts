// lib/data.ts
// Utility functions for loading and computing solar data

import citiesJson from '@/public/data/cities.json'
import statesJson from '@/public/data/states.json'
import usaStats from '@/public/data/usa-stats.json'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface CityRecord {
  id: number
  name: string
  slug: string
  state: string
  stateSlug: string
  abbr: string
  solarScore: number
  sunHours: number
  annualSavings: number
  paybackYears: number
  lat: number
  lng: number
}

export interface StateRecord {
  id: number
  name: string
  slug: string
  abbr: string
  solarScore: number
  sunHours: number
  annualSavings: number
  paybackYears: number
  cityCount: number
  climateType: string
  rank: number
}

// ─── Raw exports ──────────────────────────────────────────────────────────────

export const allCities: CityRecord[] = citiesJson as CityRecord[]
export const allStates: StateRecord[] = statesJson as StateRecord[]
export const nationalStats = usaStats

// ─── Lookups ──────────────────────────────────────────────────────────────────

export function getCityBySlug(citySlug: string): CityRecord | undefined {
  return allCities.find(c => c.slug === citySlug)
}

export function getStateBySlug(stateSlug: string): StateRecord | undefined {
  return allStates.find(s => s.slug === stateSlug)
}

export function getCitiesInState(stateSlug: string): CityRecord[] {
  return allCities.filter(c => c.stateSlug === stateSlug)
}

export function getTopCities(n = 10): CityRecord[] {
  return [...allCities].sort((a, b) => b.solarScore - a.solarScore).slice(0, n)
}

export function getTopStates(n = 10): StateRecord[] {
  return [...allStates].sort((a, b) => b.solarScore - a.solarScore).slice(0, n)
}

// ─── Solar calculations ───────────────────────────────────────────────────────

// The federal Residential Clean Energy Credit is not available for property
// placed in service after 31 Dec 2025 (IRS), so no federal credit is modelled.
export const FEDERAL_CREDIT_RATE = 0
export const SYSTEM_COST_PER_KW = 3000          // $/kW installed
export const PANEL_DEGRADATION_RATE = 0.005     // 0.5%/yr
export const ELECTRICITY_RATE_INCREASE = 0.032  // 3.2%/yr historical avg

export function calcSystemCost(kw: number) {
  return kw * SYSTEM_COST_PER_KW
}

export function calcFederalCredit(kw: number) {
  return Math.round(calcSystemCost(kw) * FEDERAL_CREDIT_RATE)
}

export function calcAnnualOutput(kw: number, sunHours: number) {
  return Math.round(kw * sunHours * 365)
}

export function calcAnnualSavings(kw: number, sunHours: number, ratePerKwh: number) {
  return Math.round(calcAnnualOutput(kw, sunHours) * ratePerKwh)
}

export function calcPaybackYears(netCost: number, annualSavings: number) {
  return annualSavings > 0 ? (netCost / annualSavings).toFixed(1) : '—'
}

export function calc25YearSavings(annualSavings: number, rateIncrease = ELECTRICITY_RATE_INCREASE) {
  // Rate increases grow savings each year; panel degradation reduces output.
  // Both are applied every year, matching scripts/recompute-data.mjs.
  let total = 0
  for (let yr = 0; yr < 25; yr++) {
    total += annualSavings * Math.pow(1 + rateIncrease, yr) * Math.pow(1 - PANEL_DEGRADATION_RATE, yr)
  }
  return Math.round(total)
}

// ─── generateStaticParams helpers ────────────────────────────────────────────

export function getAllStateSlugs(): { state: string }[] {
  return allStates.map(s => ({ state: s.slug }))
}

export function getAllCitySlugs(): { state: string; city: string }[] {
  return allCities.map(c => ({ state: c.stateSlug, city: c.slug }))
}

// Featured pairs linked from the homepage. Their city records exist in
// city-details.json; the compare page builds them from those records.
export const FEATURED_COMPARE_PAIRS = [
  { slug: 'austin-vs-dallas', aKey: 'texas/austin', bKey: 'texas/dallas' },
  { slug: 'miami-vs-orlando', aKey: 'florida/miami', bKey: 'florida/orlando' },
  { slug: 'los-angeles-vs-san-diego', aKey: 'california/los-angeles', bKey: 'california/san-diego' },
]

export function getAllCompareSlugs(): { slug: string }[] {
  // Generate top-city pairings for static compare pages
  const top20 = getTopCities(20)
  const pairs: { slug: string }[] = []
  for (let i = 0; i < top20.length; i++) {
    for (let j = i + 1; j < top20.length; j++) {
      pairs.push({ slug: `${top20[i].slug}-vs-${top20[j].slug}` })
    }
  }
  for (const featured of FEATURED_COMPARE_PAIRS) {
    if (!pairs.some(p => p.slug === featured.slug)) pairs.push({ slug: featured.slug })
  }
  return pairs
}

// Cities featured in "More cities to explore" sections. Visitor copy stays
// natural; the selection is simply a spread of city guides worth surfacing.
export const EXPLORE_CITY_KEYS = [
  'new-hampshire/nashua',
  'nebraska/grand-island',
  'arkansas/fort-smith',
  'mississippi/jackson',
  'montana/great-falls',
  'maine/lewiston',
  'south-dakota/rapid-city',
]

export function getExploreCities(): CityRecord[] {
  return EXPLORE_CITY_KEYS
    .map(key => allCities.find(c => `${c.stateSlug}/${c.slug}` === key))
    .filter((c): c is CityRecord => Boolean(c))
}

// Honest score standing from the actual 318-city dataset. A city is only
// labelled "top X%" when the share of tracked cities scoring at or above it
// is really within that band, so tied scores at a boundary never split into
// a false top-20% claim. Below the top quintile the label is a score band.
export function getCityScoreStanding(score: number): { topPercent: number | null; label: string } {
  const atOrAbove = allCities.filter(c => c.solarScore >= score).length
  const share = (atOrAbove / allCities.length) * 100
  if (share <= 20) {
    const topPercent = Math.ceil(share)
    return { topPercent, label: `in the top ${topPercent}% of the ${allCities.length} cities we track` }
  }
  if (score >= 75) return { topPercent: null, label: `a good score among the ${allCities.length} cities we track` }
  if (score >= 60) return { topPercent: null, label: `a moderate score among the ${allCities.length} cities we track` }
  return { topPercent: null, label: `a lower score among the ${allCities.length} cities we track, so local electricity prices matter more here` }
}

// ─── SEO helpers ─────────────────────────────────────────────────────────────

export function getCityMeta(city: CityRecord) {
  const full = `Solar Panels in ${city.name}, ${city.abbr}: Cost, Savings & Payback`
  return {
    title: full.length <= 58 ? full : `Solar Panels in ${city.name}, ${city.abbr}: Cost & Savings`,
    description: `Solar panels in ${city.name}, ${city.abbr} save about $${city.annualSavings.toLocaleString()}/year on a 4 kW system, with a ${city.paybackYears}-year payback and ${city.sunHours} peak sun hours a day. See cost and savings.`,
  }
}

export function getStateMeta(state: StateRecord) {
  return {
    title: `${state.name} Solar Potential | ${state.cityCount} Cities Analyzed`,
    description: `${state.name} solar: avg score ${state.solarScore}/100. $${state.annualSavings}/yr savings. Ranked #${state.rank} in the US. Full breakdown for all ${state.cityCount} cities.`,
  }
}

export function getCompareMeta(cityA: CityRecord, cityB: CityRecord) {
  return {
    title: `${cityA.name} vs ${cityB.name} Solar Comparison`,
    description: `${cityA.name} (${cityA.solarScore}/100) vs ${cityB.name} (${cityB.solarScore}/100). Which city is better for solar? Full savings, payback & incentives comparison.`,
  }
}
