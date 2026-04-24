// Internal normalized shapes passed between fetchers and storage.
// These are NOT the DB row types — they are what each fetcher returns
// after normalizing the raw provider response.

export interface NormalizedFixture {
  externalId: string          // provider's unique event ID — used for upsert dedup
  competitionDbId: number
  homeTeam: string
  awayTeam: string
  kickoffAt: string           // ISO 8601 UTC
  status: 'scheduled' | 'live' | 'finished' | 'postponed'
  homeScore: number | null
  awayScore: number | null
}

export interface NormalizedOdd {
  fixtureExternalId: string   // links back to NormalizedFixture.externalId
  bookmaker: string
  market: string              // '1x2' | 'over_under_2.5' | 'btts' | 'moneyline' | 'spread' | 'total_points'
  outcome: string             // 'home' | 'away' | 'draw' | 'over' | 'under' | 'yes' | 'no'
  decimalOdds: number
  americanOdds: number | null
  line: number | null         // for spread / total picks
}

export interface IngestResult {
  competition: string
  inserted: number
  skipped: number
  error: string | null
}
