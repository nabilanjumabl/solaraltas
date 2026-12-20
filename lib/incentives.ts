// lib/incentives.ts
// Sourced state incentive table. Batch 1 data-truth fix, verified 2026-12-20.
//
// Rule: a dollar figure appears here only with a source. States not listed
// with a verified residential credit/rebate are modelled at $0 rather than
// with an invented flat amount. Exemptions that save tax over time (sales
// tax, property tax) are noted in words, not subtracted as cash, because
// their dollar value depends on the home and the local tax rate.

export interface StateIncentive {
  /** Fraction of gross system cost paid as a state credit, 0 if none verified. */
  rate: number
  /** Dollar cap on the credit, 0 if none verified. */
  cap: number
  /** Short visitor-facing description. */
  note: string
  /** Source URL for the figure or for the $0 position. */
  source: string
  /** ISO date the source was last checked. */
  lastVerified: string
}

export const INCENTIVES_LAST_VERIFIED = '2026-12-20'

export const STATE_INCENTIVES: Record<string, StateIncentive> = {
  arizona: {
    rate: 0.25,
    cap: 1000,
    note: 'Arizona credit for solar energy devices: 25% of cost, capped at $1,000 per residence.',
    source: 'https://azdor.gov/sites/default/files/document/SV_FORMS_CREDIT_310i.pdf',
    lastVerified: INCENTIVES_LAST_VERIFIED,
  },
  'new-mexico': {
    rate: 0.10,
    cap: 6000,
    note: 'New Mexico New Solar Market Development Tax Credit: 10% of purchase and installation cost, capped at $6,000 per taxpayer. Certification required, annual statewide cap applies.',
    source: 'https://clean.energy.nm.gov/new-solar-market-development-tax-credit-nsmdtc/',
    lastVerified: INCENTIVES_LAST_VERIFIED,
  },
  nevada: {
    rate: 0,
    cap: 0,
    note: 'Nevada has no state income tax credit or meaningful rebate for residential solar, so $0 is modelled.',
    source: 'SolarAtlas audit 2026-12-19 (Claude independent audit, Nevada incentive check)',
    lastVerified: INCENTIVES_LAST_VERIFIED,
  },
  nebraska: {
    rate: 0,
    cap: 0,
    note: 'Nebraska has no state solar tax credit for residential systems, so $0 is modelled.',
    source: 'SolarAtlas audit 2026-12-19 (Claude independent audit, Nebraska incentive check)',
    lastVerified: INCENTIVES_LAST_VERIFIED,
  },
  colorado: {
    rate: 0,
    cap: 0,
    note: 'Colorado has no state solar tax credit. State sales tax and property tax exemptions exist but are not subtracted as a flat cash amount.',
    source: 'SolarAtlas audit 2026-12-19 (Claude independent audit, Colorado incentive check)',
    lastVerified: INCENTIVES_LAST_VERIFIED,
  },
  'new-hampshire': {
    rate: 0,
    cap: 0,
    note: 'New Hampshire repealed its residential solar rebate in 2024 (Senate Bill 303) and has no state solar tax credit, so $0 is modelled.',
    source: 'https://www.energy.nh.gov/renewable-energy/renewable-energy-rebates',
    lastVerified: INCENTIVES_LAST_VERIFIED,
  },
  virginia: {
    rate: 0,
    cap: 0,
    note: 'Virginia has no state rebate or tax credit for home solar, so $0 is modelled. Home systems up to 25 kW are exempt from state and local property tax, which is not subtracted as a flat cash amount.',
    source: 'Virginia Code 58.1-3661 (property tax exemption); no state credit found, checked 2026-12-20',
    lastVerified: INCENTIVES_LAST_VERIFIED,
  },
}

const UNSOURCED: StateIncentive = {
  rate: 0,
  cap: 0,
  note: 'No verified statewide residential solar credit or rebate is modelled for this state. Local utility programs may exist and are not included.',
  source: 'Not yet sourced; modelled at $0 rather than estimated',
  lastVerified: INCENTIVES_LAST_VERIFIED,
}

export function getStateIncentive(stateSlug: string): StateIncentive {
  return STATE_INCENTIVES[stateSlug] ?? UNSOURCED
}

/** Dollar state incentive for a system of the given gross cost. */
export function calcStateIncentive(stateSlug: string, grossCost: number): number {
  const incentive = getStateIncentive(stateSlug)
  if (incentive.rate <= 0 || incentive.cap <= 0) return 0
  return Math.min(Math.round(grossCost * incentive.rate), incentive.cap)
}
