// Provider: The Odds API
// Endpoint: https://api.the-odds-api.com/v4/sports/basketball_nba/odds
// Markets:  h2h (moneyline), spreads, totals

import type { NormalizedOdd } from './types'
import type { CompetitionConfig } from './config'
import { canonicalTeamName } from './team-aliases'

const BASE = 'https://api.the-odds-api.com/v4'
const PREFERRED_BOOKS = ['draftkings', 'fanduel', 'betmgm', 'pointsbetus', 'pinnacle', 'bet365']

interface OddsApiOutcome { name: string; price: number; point?: number }
interface OddsApiMarket  { key: string; outcomes: OddsApiOutcome[] }
interface OddsApiBookmaker { key: string; title: string; markets: OddsApiMarket[] }

export interface NBAOddsEvent {
  id:            string
  home_team:     string
  away_team:     string
  commence_time: string
  bookmakers:    OddsApiBookmaker[]
}

function decimalToAmerican(d: number): number {
  return d >= 2.0 ? Math.round((d - 1) * 100) : Math.round(-100 / (d - 1))
}

function pickBookmaker(books: OddsApiBookmaker[]): OddsApiBookmaker | null {
  for (const k of PREFERRED_BOOKS) {
    const b = books.find(x => x.key === k)
    if (b) return b
  }
  return books[0] ?? null
}

function mapNBAMarket(
  market: OddsApiMarket,
  homeTeam: string,
  awayTeam: string,
  bookTitle: string,
  eventId: string
): NormalizedOdd[] {
  const odds: NormalizedOdd[] = []

  if (market.key === 'h2h') {
    for (const o of market.outcomes) {
      const canonical = canonicalTeamName(o.name)
      const outcome = canonical === canonicalTeamName(homeTeam) ? 'home' : 'away'
      odds.push({
        fixtureExternalId: eventId,
        bookmaker:         bookTitle,
        market:            'moneyline',
        outcome,
        decimalOdds:       o.price,
        americanOdds:      decimalToAmerican(o.price),
        line:              null,
      })
    }
  }

  if (market.key === 'spreads') {
    for (const o of market.outcomes) {
      const canonical = canonicalTeamName(o.name)
      const outcome = canonical === canonicalTeamName(homeTeam) ? 'home' : 'away'
      odds.push({
        fixtureExternalId: eventId,
        bookmaker:         bookTitle,
        market:            'spread',
        outcome,
        decimalOdds:       o.price,
        americanOdds:      decimalToAmerican(o.price),
        line:              o.point ?? null,
      })
    }
  }

  if (market.key === 'totals') {
    for (const o of market.outcomes) {
      odds.push({
        fixtureExternalId: eventId,
        bookmaker:         bookTitle,
        market:            'total_points',
        outcome:           o.name.toLowerCase() as 'over' | 'under',
        decimalOdds:       o.price,
        americanOdds:      decimalToAmerican(o.price),
        line:              o.point ?? null,
      })
    }
  }

  return odds
}

export async function fetchNBAOddsWithMeta(
  competition: CompetitionConfig,
  apiKey: string
): Promise<{ odds: NormalizedOdd[]; events: NBAOddsEvent[] }> {
  const params = new URLSearchParams({
    apiKey,
    regions:    'us',
    markets:    'h2h,spreads,totals',
    oddsFormat: 'decimal',
    dateFormat: 'iso',
  })

  const res = await fetch(
    `${BASE}/sports/${competition.oddsApiKey}/odds?${params}`,
    { signal: AbortSignal.timeout(30_000) }
  )

  if (res.status === 404) return { odds: [], events: [] }
  if (!res.ok) throw new Error(`Odds API NBA: HTTP ${res.status}`)

  const events = await res.json() as NBAOddsEvent[]
  const odds: NormalizedOdd[] = []

  for (const event of events) {
    const book = pickBookmaker(event.bookmakers)
    if (!book) continue
    for (const market of book.markets) {
      odds.push(...mapNBAMarket(market, event.home_team, event.away_team, book.title, `odds-api-${event.id}`))
    }
  }

  return { odds, events }
}
