// Provider: The Odds API
// Endpoint: https://api.the-odds-api.com/v4/sports/{sport_key}/odds
// Docs:     https://the-odds-api.com/liveapi/guides/v4/
// Auth:     ?apiKey= query param
// Markets fetched: h2h (1x2), totals (over/under 2.5), btts

import type { NormalizedOdd } from './types'
import type { CompetitionConfig } from './config'
import { canonicalTeamName } from './team-aliases'

const BASE = 'https://api.the-odds-api.com/v4'

// Preferred bookmakers to try in order. First available one wins per event.
const PREFERRED_BOOKS = ['bet365', 'unibet', 'williamhill', 'betfair', 'pinnacle', 'draftkings']

interface OddsApiOutcome {
  name:  string
  price: number
  point?: number
}

interface OddsApiMarket {
  key:      string
  outcomes: OddsApiOutcome[]
}

interface OddsApiBookmaker {
  key:     string
  title:   string
  markets: OddsApiMarket[]
}

interface OddsApiEvent {
  id:            string
  home_team:     string
  away_team:     string
  commence_time: string
  bookmakers:    OddsApiBookmaker[]
}

function decimalToAmerican(decimal: number): number {
  if (decimal >= 2.0) return Math.round((decimal - 1) * 100)
  return Math.round(-100 / (decimal - 1))
}

function pickBookmaker(bookmakers: OddsApiBookmaker[]): OddsApiBookmaker | null {
  for (const key of PREFERRED_BOOKS) {
    const found = bookmakers.find(b => b.key === key)
    if (found) return found
  }
  return bookmakers[0] ?? null
}

function mapFootballMarket(
  market: OddsApiMarket,
  homeTeam: string,
  awayTeam: string,
  bookmakerTitle: string,
  eventId: string
): NormalizedOdd[] {
  const odds: NormalizedOdd[] = []

  if (market.key === 'h2h') {
    for (const o of market.outcomes) {
      const canonical = canonicalTeamName(o.name)
      let outcome: string
      if (canonical === canonicalTeamName(homeTeam))       outcome = 'home'
      else if (canonical === canonicalTeamName(awayTeam))  outcome = 'away'
      else                                                  outcome = 'draw'

      odds.push({
        fixtureExternalId: eventId,
        bookmaker:         bookmakerTitle,
        market:            '1x2',
        outcome,
        decimalOdds:       o.price,
        americanOdds:      decimalToAmerican(o.price),
        line:              null,
      })
    }
  }

  if (market.key === 'totals') {
    for (const o of market.outcomes) {
      // The Odds API returns the line in o.point for totals
      const line = o.point ?? 2.5
      odds.push({
        fixtureExternalId: eventId,
        bookmaker:         bookmakerTitle,
        market:            'over_under_2.5',
        outcome:           o.name.toLowerCase() as 'over' | 'under',
        decimalOdds:       o.price,
        americanOdds:      decimalToAmerican(o.price),
        line,
      })
    }
  }

  if (market.key === 'btts') {
    for (const o of market.outcomes) {
      odds.push({
        fixtureExternalId: eventId,
        bookmaker:         bookmakerTitle,
        market:            'btts',
        outcome:           o.name.toLowerCase() === 'yes' ? 'yes' : 'no',
        decimalOdds:       o.price,
        americanOdds:      decimalToAmerican(o.price),
        line:              null,
      })
    }
  }

  return odds
}

export async function fetchFootballOdds(
  competition: CompetitionConfig,
  apiKey: string
): Promise<NormalizedOdd[]> {
  const params = new URLSearchParams({
    apiKey,
    regions:     'eu,uk',
    markets:     'h2h,totals',
    oddsFormat:  'decimal',
    dateFormat:  'iso',
  })

  const res = await fetch(
    `${BASE}/sports/${competition.oddsApiKey}/odds?${params}`,
    { signal: AbortSignal.timeout(30_000) }
  )

  if (res.status === 404) {
    // Competition not currently in-season — not an error
    return []
  }

  if (!res.ok) {
    throw new Error(`Odds API ${competition.slug}: HTTP ${res.status}`)
  }

  const events = await res.json() as OddsApiEvent[]
  const results: NormalizedOdd[] = []

  for (const event of events) {
    const book = pickBookmaker(event.bookmakers)
    if (!book) continue

    for (const market of book.markets) {
      const mapped = mapFootballMarket(
        market,
        event.home_team,
        event.away_team,
        book.title,
        // We store odds keyed by The Odds API event id so we can match back to fixtures
        `odds-api-${event.id}`,
      )
      results.push(...mapped)
    }
  }

  return results
}

// Returns a map of odds-api event id → { home_team, away_team, commence_time }
// used by store-odds to match events to fixture rows
export async function fetchFootballOddsWithMeta(
  competition: CompetitionConfig,
  apiKey: string
): Promise<{ odds: NormalizedOdd[]; events: OddsApiEvent[] }> {
  const params = new URLSearchParams({
    apiKey,
    regions:    'eu,uk',
    markets:    'h2h,totals',
    oddsFormat: 'decimal',
    dateFormat: 'iso',
  })

  const res = await fetch(
    `${BASE}/sports/${competition.oddsApiKey}/odds?${params}`,
    { signal: AbortSignal.timeout(30_000) }
  )

  if (res.status === 404) return { odds: [], events: [] }
  if (!res.ok) throw new Error(`Odds API ${competition.slug}: HTTP ${res.status}`)

  const events = await res.json() as OddsApiEvent[]
  const odds: NormalizedOdd[] = []

  for (const event of events) {
    const book = pickBookmaker(event.bookmakers)
    if (!book) continue
    for (const market of book.markets) {
      odds.push(...mapFootballMarket(market, event.home_team, event.away_team, book.title, `odds-api-${event.id}`))
    }
  }

  return { odds, events }
}
