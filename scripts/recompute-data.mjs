// scripts/recompute-data.mjs
// Batch 1 data-truth recompute (2026-12-20). One canonical model for every
// derived figure on the site, so the same city shows the same savings on the
// homepage, city page, compare page, state page and blog excerpts.
//
// Canonical model (default system everywhere):
//   system size        4 kW
//   gross cost         $3,000/kW installed = $12,000 (flat national assumption,
//                      no regional adjustment is claimed anywhere)
//   federal credit     $0. The Residential Clean Energy Credit is not
//                      available for property placed in service after
//                      31 Dec 2025 (IRS).
//   state incentive    lib/incentives.ts sourced table only; $0 if unsourced
//   net cost           gross - state incentive
//   annual savings     4 kW x annualKwhPerKw x avgElectricRate
//                      (published state-level average rate, not live pricing)
//   payback            net cost / annual savings
//   25-year savings    annual savings grown at 3.2%/yr rate increase and
//                      reduced by 0.5%/yr panel degradation, both applied
//                      every year, consistently.
//
// Inputs kept from the existing dataset: solarScore, peakSunHours,
// annualKwhPerKw, avgElectricRate, climate fields, lat/lng.
// Installer names, counts and ratings were removed in Batch 2 (unsourced,
// included defunct companies) and must not be reintroduced by this script.
// Everything derived is overwritten from the model above.
//
// Run: node scripts/recompute-data.mjs

import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dataDir = join(root, 'public', 'data')

const SYSTEM_KW = 4
const COST_PER_KW = 3000
const GROSS_COST = SYSTEM_KW * COST_PER_KW
const RATE_INCREASE = 0.032
const DEGRADATION = 0.005

// Mirror of lib/incentives.ts (kept in sync by hand; figures verified
// 2026-12-20 against the sources recorded there).
const STATE_CREDITS = {
  arizona: { rate: 0.25, cap: 1000 },
  'new-mexico': { rate: 0.10, cap: 6000 },
}

function stateIncentive(stateSlug, grossCost) {
  const credit = STATE_CREDITS[stateSlug]
  if (!credit) return 0
  return Math.min(Math.round(grossCost * credit.rate), credit.cap)
}

function savings25Year(annualSavings) {
  let total = 0
  for (let yr = 0; yr < 25; yr++) {
    total += annualSavings * Math.pow(1 + RATE_INCREASE, yr) * Math.pow(1 - DEGRADATION, yr)
  }
  return Math.round(total)
}

function derive(city) {
  const incentive = stateIncentive(city.stateSlug, GROSS_COST)
  const netCost = GROSS_COST - incentive
  const annualSavings = Math.round(SYSTEM_KW * city.annualKwhPerKw * city.avgElectricRate)
  const paybackYears = annualSavings > 0 ? Math.round((netCost / annualSavings) * 10) / 10 : 0
  return {
    annualSavings,
    paybackYears,
    savings25Year: savings25Year(annualSavings),
    systemCost4kw: GROSS_COST,
    federalTaxCredit: 0,
    stateIncentives: incentive,
    netCost,
  }
}

const read = name => JSON.parse(readFileSync(join(dataDir, name), 'utf8'))
const write = (name, value) =>
  writeFileSync(join(dataDir, name), JSON.stringify(value, null, 1) + '\n')

const cityDetails = read('city-details.json')
const cities = read('cities.json')
const states = read('states.json')
const stateDetails = read('state-details.json')
const compareDetails = read('compare-details.json')
const usaStats = read('usa-stats.json')

// 1. City details are the canonical city records.
const derivedBySlug = {}
for (const city of Object.values(cityDetails)) {
  delete city.installerCount
  delete city.topInstallers
  Object.assign(city, derive(city))
  city.metaDescription =
    `${city.name} solar score: ${city.solarScore}/100. Save $${city.annualSavings.toLocaleString()}/year ` +
    `with a 4 kW system. ${city.peakSunHours} peak sun hours. Free interactive savings calculator.`
  derivedBySlug[city.slug] = city
}
for (const city of Object.values(cityDetails)) {
  for (const near of city.nearByCities ?? []) {
    const target = derivedBySlug[near.slug]
    if (target) near.annualSavings = target.annualSavings
  }
}

// 2. cities.json mirrors the canonical records.
for (const city of cities) {
  const canonical = derivedBySlug[city.slug]
  if (!canonical) throw new Error(`cities.json slug missing from city-details: ${city.slug}`)
  city.annualSavings = canonical.annualSavings
  city.paybackYears = canonical.paybackYears
  city.sunHours = canonical.peakSunHours
}

// 3. State averages recomputed from the cities actually in each state.
const citiesByState = {}
for (const city of Object.values(cityDetails)) {
  ;(citiesByState[city.stateSlug] ??= []).push(city)
}
const avg = values => values.reduce((a, b) => a + b, 0) / values.length

for (const state of states) {
  const members = citiesByState[state.slug] ?? []
  if (!members.length) throw new Error(`no cities for state ${state.slug}`)
  state.cityCount = members.length
  state.annualSavings = Math.round(avg(members.map(c => c.annualSavings)))
  state.paybackYears = Math.round(avg(members.map(c => c.paybackYears)) * 10) / 10
  state.sunHours = Math.round(avg(members.map(c => c.peakSunHours)) * 10) / 10
  state.solarScore = Math.round(avg(members.map(c => c.solarScore)))
}
states.sort((a, b) => b.solarScore - a.solarScore || a.name.localeCompare(b.name))
states.forEach((state, i) => { state.rank = i + 1 })

for (const [slug, detail] of Object.entries(stateDetails)) {
  const members = citiesByState[slug] ?? []
  const summary = states.find(s => s.slug === slug)
  delete detail.installerCount
  delete detail.rating
  detail.cityCount = members.length
  detail.avgAnnualSavings = summary.annualSavings
  detail.avgPaybackYears = summary.paybackYears
  detail.avgSunHours = summary.sunHours
  detail.avgSolarScore = summary.solarScore
  // Sourced credit only; unsourced flat exemption dollars removed.
  detail.stateIncentives = {
    energyTaxCredit: stateIncentive(slug, GROSS_COST),
    propertyTaxExemption: 0,
    netMetering: detail.stateIncentives?.netMetering ?? 'Varies',
  }
  // Regenerate baked text from canonical values so no stale credit or
  // savings figure survives in pros/cons/meta.
  const incentive = stateIncentive(slug, GROSS_COST)
  detail.pros = [
    `${detail.avgSolarScore}/100 average solar score across ${members.length} analyzed cities`,
    `${detail.avgSunHours} peak sun hours/day on average`,
    `$${detail.avgAnnualSavings.toLocaleString()}/year average homeowner savings with a 4 kW system`,
    incentive > 0
      ? `$${incentive.toLocaleString()} verified ${detail.name} state incentive on a $12,000 system`
      : `No federal residential credit in 2026 estimates, and no verified statewide ${detail.name} credit modelled`,
  ]
  detail.cons = [
    `${detail.avgPaybackYears}-year average payback period requires a long-term outlook`,
    'Seasonal sun-hour swings mean winter output is lower than summer',
    'Net metering varies by utility provider, so confirm terms before signing',
    "Panel degradation (~0.5%/year) gradually reduces output over the system's lifetime",
  ]
  detail.metaTitle = `${detail.name} Solar Potential | ${members.length} Cities Analyzed`
  detail.metaDescription =
    `${detail.name} solar: avg score ${detail.avgSolarScore}/100. $${detail.avgAnnualSavings}/yr average savings ` +
    `with a 4 kW system and no federal credit. Full breakdown for all ${members.length} analyzed cities.`
  if (Array.isArray(detail.monthlyData) && detail.monthlyData.length) {
    const totalKwh = detail.monthlyData.reduce((a, m) => a + (m.avgKwh ?? 0), 0)
    if (totalKwh > 0) {
      for (const month of detail.monthlyData) {
        month.savings = Math.round((month.avgKwh / totalKwh) * detail.avgAnnualSavings)
      }
    }
  }
  detail.topCities = [...members]
    .sort((a, b) => b.solarScore - a.solarScore)
    .slice(0, 10)
    .map(c => ({ name: c.name, slug: c.slug, solarScore: c.solarScore, annualSavings: c.annualSavings }))
}

// 4. Compare pages embed full city records; refresh them from canonical.
for (const pair of Object.values(compareDetails)) {
  for (const side of ['cityA', 'cityB']) {
    const canonical = derivedBySlug[pair[side].slug]
    if (!canonical) throw new Error(`compare slug missing: ${pair[side].slug}`)
    pair[side] = canonical
  }
}

// 5. National stats from the canonical city set.
const all = Object.values(cityDetails)
usaStats.totalCitiesAnalyzed = all.length
usaStats.totalStatesAnalyzed = states.length
usaStats.avgNationalSolarScore = Math.round(avg(all.map(c => c.solarScore)))
usaStats.avgNationalSunHours = Math.round(avg(all.map(c => c.peakSunHours)) * 10) / 10
usaStats.avgNationalAnnualSavings = Math.round(avg(all.map(c => c.annualSavings)))
usaStats.avgNationalPaybackYears = Math.round(avg(all.map(c => c.paybackYears)) * 10) / 10
usaStats.avgNationalSavings25Year = savings25Year(usaStats.avgNationalAnnualSavings)
usaStats.federalTaxCredit = 0
usaStats.avgInstallationCost4kw = GROSS_COST
usaStats.avgInstallationCost6kw = 6 * COST_PER_KW
usaStats.avgInstallationCost8kw = 8 * COST_PER_KW
usaStats.lastUpdated = '2026-12'

write('city-details.json', cityDetails)
write('cities.json', cities)
write('states.json', states)
write('state-details.json', stateDetails)
write('compare-details.json', compareDetails)
write('usa-stats.json', usaStats)

console.log(`Recomputed ${all.length} cities, ${states.length} states, ${Object.keys(compareDetails).length} compare pairs.`)
console.log(`National: avg savings $${usaStats.avgNationalAnnualSavings}/yr, payback ${usaStats.avgNationalPaybackYears} yrs, 25yr $${usaStats.avgNationalSavings25Year}`)
for (const slug of ['phoenix', 'lake-havasu-city', 'las-vegas', 'denver', 'nashua', 'hampton', 'grand-island']) {
  const c = derivedBySlug[slug]
  console.log(`${c.name}: savings $${c.annualSavings}/yr, incentive $${c.stateIncentives}, net $${c.netCost}, payback ${c.paybackYears} yrs, 25yr $${c.savings25Year}`)
}
